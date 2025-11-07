import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import pool from './db';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m';
const REFRESH_TOKEN_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN || '7d';
const BCRYPT_ROUNDS = 12;

export class AuthService {
  async register(data: {
    email: string;
    password: string;
    name: string;
    organizationName: string;
    jobTitle?: string;
  }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Check if user already exists
      const existingUser = await client.query(
        'SELECT id FROM users WHERE email = $1',
        [data.email]
      );

      if (existingUser.rows.length > 0) {
        throw new Error('Email already registered');
      }

      // Hash password
      const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);

      // Create or get organization
      let organizationId;
      const orgSlug = data.organizationName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      const existingOrg = await client.query(
        'SELECT id FROM organizations WHERE slug = $1',
        [orgSlug]
      );

      if (existingOrg.rows.length > 0) {
        organizationId = existingOrg.rows[0].id;
      } else {
        const newOrg = await client.query(
          `INSERT INTO organizations (name, slug, size) 
           VALUES ($1, $2, 'small') 
           RETURNING id`,
          [data.organizationName, orgSlug]
        );
        organizationId = newOrg.rows[0].id;
      }

      // Create user
      const emailVerificationToken = crypto.randomBytes(32).toString('hex');
      const user = await client.query(
        `INSERT INTO users (email, password_hash, name, organization_id, role, email_verified, verification_token)
         VALUES ($1, $2, $3, $4, 'user', $5, $6)
         RETURNING id, email, name, organization_id, role, email_verified, created_at`,
        [
          data.email,
          passwordHash,
          data.name,
          organizationId,
          process.env.EMAIL_VERIFICATION_REQUIRED === 'true' ? false : true,
          emailVerificationToken,
        ]
      );

      // Create user profile
      if (data.jobTitle) {
        await client.query(
          'INSERT INTO user_profiles (user_id, job_title) VALUES ($1, $2)',
          [user.rows[0].id, data.jobTitle]
        );
      }

      // Log audit event
      await client.query(
        `INSERT INTO audit_logs (user_id, event_type, event_data)
         VALUES ($1, 'user_registered', $2)`,
        [user.rows[0].id, JSON.stringify({ email: data.email })]
      );

      await client.query('COMMIT');

      return {
        user: user.rows[0],
        emailVerificationToken,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async login(email: string, password: string, ipAddress?: string, userAgent?: string) {
    const client = await pool.connect();
    try {
      // Get user
      const result = await client.query(
        `SELECT id, email, password_hash, name, organization_id, role, is_active, email_verified, 
                failed_login_attempts, locked_until
         FROM users 
         WHERE email = $1`,
        [email]
      );

      if (result.rows.length === 0) {
        throw new Error('Invalid credentials');
      }

      const user = result.rows[0];

      // Check if account is locked
      if (user.locked_until && new Date(user.locked_until) > new Date()) {
        throw new Error('Account is locked. Please try again later.');
      }

      // Check if account is active
      if (!user.is_active) {
        throw new Error('Account is deactivated');
      }

      // Check email verification if required
      if (
        process.env.EMAIL_VERIFICATION_REQUIRED === 'true' &&
        !user.email_verified
      ) {
        throw new Error('Please verify your email before logging in');
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password_hash);

      if (!isPasswordValid) {
        // Increment failed login attempts
        const newAttempts = user.failed_login_attempts + 1;
        const lockUntil = newAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;

        await client.query(
          `UPDATE users 
           SET failed_login_attempts = $1, locked_until = $2, updated_at = NOW()
           WHERE id = $3`,
          [newAttempts, lockUntil, user.id]
        );

        throw new Error('Invalid credentials');
      }

      // Reset failed login attempts and update last login
      await client.query(
        `UPDATE users 
         SET failed_login_attempts = 0, locked_until = NULL, last_login_at = NOW(), updated_at = NOW()
         WHERE id = $1`,
        [user.id]
      );

      // Generate tokens
      const accessToken = this.generateAccessToken({
        userId: user.id,
        email: user.email,
        role: user.role,
        organizationId: user.organization_id,
      });

      const refreshToken = await this.generateRefreshToken(user.id);

      // Log audit event
      await client.query(
        `INSERT INTO audit_logs (user_id, event_type, event_data, ip_address, user_agent)
         VALUES ($1, 'user_login', $2, $3, $4)`,
        [
          user.id,
          JSON.stringify({ email: user.email }),
          ipAddress,
          userAgent,
        ]
      );

      return {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          organizationId: user.organization_id,
          role: user.role,
        },
        accessToken,
        refreshToken,
      };
    } finally {
      client.release();
    }
  }

  async logout(userId: string, refreshToken: string) {
    await pool.query(
      'UPDATE refresh_tokens SET is_revoked = true, revoked_at = NOW() WHERE user_id = $1 AND token = $2',
      [userId, refreshToken]
    );

    // Log audit event
    await pool.query(
      `INSERT INTO audit_logs (user_id, event_type)
       VALUES ($1, 'user_logout')`,
      [userId]
    );
  }

  async requestPasswordReset(email: string) {
    const client = await pool.connect();
    try {
      // Check if user exists
      const result = await client.query(
        'SELECT id FROM users WHERE email = $1',
        [email]
      );

      if (result.rows.length === 0) {
        // Don't reveal that user doesn't exist
        return { success: true };
      }

      const userId = result.rows[0].id;

      // Generate reset token
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      // Store token
      await client.query(
        `INSERT INTO password_reset_tokens (user_id, token, expires_at)
         VALUES ($1, $2, $3)`,
        [userId, token, expiresAt]
      );

      // Log audit event
      await client.query(
        `INSERT INTO audit_logs (user_id, event_type, event_data)
         VALUES ($1, 'password_reset_requested', $2)`,
        [userId, JSON.stringify({ email })]
      );

      return { success: true, token }; // In production, send token via email
    } finally {
      client.release();
    }
  }

  async confirmPasswordReset(token: string, newPassword: string) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Verify token
      const result = await client.query(
        `SELECT user_id, expires_at, used_at 
         FROM password_reset_tokens 
         WHERE token = $1`,
        [token]
      );

      if (result.rows.length === 0) {
        throw new Error('Invalid or expired token');
      }

      const resetToken = result.rows[0];

      if (resetToken.used_at) {
        throw new Error('Token has already been used');
      }

      if (new Date(resetToken.expires_at) < new Date()) {
        throw new Error('Token has expired');
      }

      // Hash new password
      const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

      // Update password
      await client.query(
        `UPDATE users 
         SET password_hash = $1, updated_at = NOW()
         WHERE id = $2`,
        [passwordHash, resetToken.user_id]
      );

      // Mark token as used
      await client.query(
        `UPDATE password_reset_tokens 
         SET used_at = NOW()
         WHERE token = $1`,
        [token]
      );

      // Log audit event
      await client.query(
        `INSERT INTO audit_logs (user_id, event_type)
         VALUES ($1, 'password_reset_completed')`,
        [resetToken.user_id]
      );

      await client.query('COMMIT');

      return { success: true };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async verifyEmail(token: string) {
    const client = await pool.connect();
    try {
      const result = await client.query(
        `UPDATE users 
         SET email_verified = true, verification_token = NULL, updated_at = NOW()
         WHERE verification_token = $1 AND email_verified = false
         RETURNING id, email`,
        [token]
      );

      if (result.rows.length === 0) {
        throw new Error('Invalid or already used verification token');
      }

      // Log audit event
      await client.query(
        `INSERT INTO audit_logs (user_id, event_type)
         VALUES ($1, 'email_verified')`,
        [result.rows[0].id]
      );

      return { success: true, user: result.rows[0] };
    } finally {
      client.release();
    }
  }

  async refreshAccessToken(refreshToken: string) {
    // Verify refresh token
    const result = await pool.query(
      `SELECT rt.user_id, rt.expires_at, rt.is_revoked, u.email, u.role, u.organization_id
       FROM refresh_tokens rt
       JOIN users u ON rt.user_id = u.id
       WHERE rt.token = $1`,
      [refreshToken]
    );

    if (result.rows.length === 0) {
      throw new Error('Invalid refresh token');
    }

    const token = result.rows[0];

    if (token.is_revoked) {
      throw new Error('Refresh token has been revoked');
    }

    if (new Date(token.expires_at) < new Date()) {
      throw new Error('Refresh token has expired');
    }

    // Generate new access token
    const accessToken = this.generateAccessToken({
      userId: token.user_id,
      email: token.email,
      role: token.role,
      organizationId: token.organization_id,
    });

    return { accessToken };
  }

  private generateAccessToken(payload: {
    userId: string;
    email: string;
    role: string;
    organizationId: string;
  }) {
    return jwt.sign(payload, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    } as jwt.SignOptions);
  }

  private async generateRefreshToken(userId: string): Promise<string> {
    const token = crypto.randomBytes(64).toString('hex');
    const expiresAt = new Date();
    
    // Parse expiration time (supports format like '7d', defaults to 7 days)
    const expiresInStr = REFRESH_TOKEN_EXPIRES_IN;
    const match = expiresInStr.match(/^(\d+)d$/);
    const days = match ? parseInt(match[1], 10) : 7;
    
    if (isNaN(days) || days <= 0) {
      throw new Error('Invalid REFRESH_TOKEN_EXPIRES_IN configuration');
    }
    
    expiresAt.setDate(expiresAt.getDate() + days);

    await pool.query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at)
       VALUES ($1, $2, $3)`,
      [userId, token, expiresAt]
    );

    return token;
  }
}

export const authService = new AuthService();
