import bcrypt from 'bcrypt';
import crypto from 'crypto';
import pool from './db';
import { tokenService } from './token.service';
import { passwordService } from './password.service';
import { emailService } from './email.service';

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

      const existingUser = await client.query(
        'SELECT id FROM users WHERE email = $1',
        [data.email]
      );
      if (existingUser.rows.length > 0) {
        throw new Error('Email already registered');
      }

      const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);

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

      const emailVerificationToken = crypto.randomBytes(32).toString('hex');
      const emailVerificationRequired = process.env.EMAIL_VERIFICATION_REQUIRED === 'true';
      
      const user = await client.query(
        `INSERT INTO users (email, password_hash, name, organization_id, role, email_verified, verification_token)
         VALUES ($1, $2, $3, $4, 'user', $5, $6)
         RETURNING id, email, name, organization_id, role, email_verified, created_at`,
        [
          data.email,
          passwordHash,
          data.name,
          organizationId,
          !emailVerificationRequired,
          emailVerificationRequired ? emailVerificationToken : null,
        ]
      );

      if (data.jobTitle) {
        await client.query(
          'INSERT INTO user_profiles (user_id, job_title) VALUES ($1, $2)',
          [user.rows[0].id, data.jobTitle]
        );
      }

      await client.query(
        `INSERT INTO audit_logs (user_id, event_type, event_data)
         VALUES ($1, 'user_registered', $2)`,
        [user.rows[0].id, JSON.stringify({ email: data.email })]
      );

      // Send verification email if required
      if (emailVerificationRequired) {
        await emailService.sendVerificationEmail(data.email, emailVerificationToken);
      }
      
      await client.query('COMMIT');

      return {
        user: user.rows[0],
        emailVerificationToken: emailVerificationRequired ? emailVerificationToken : null,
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

      if (user.locked_until && new Date(user.locked_until) > new Date()) {
        throw new Error('Account is locked. Please try again later.');
      }
      if (!user.is_active) {
        throw new Error('Account is deactivated');
      }
      if (
        process.env.EMAIL_VERIFICATION_REQUIRED === 'true' &&
        !user.email_verified
      ) {
        throw new Error('Please verify your email before logging in');
      }

      const isPasswordValid = await bcrypt.compare(password, user.password_hash);

      if (!isPasswordValid) {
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

      await client.query(
        `UPDATE users 
         SET failed_login_attempts = 0, locked_until = NULL, last_login_at = NOW(), updated_at = NOW()
         WHERE id = $1`,
        [user.id]
      );

      // Delegate to token service
      const accessToken = tokenService.generateAccessToken({
        userId: user.id,
        email: user.email,
        role: user.role,
        organizationId: user.organization_id,
      });

      const refreshToken = await tokenService.generateRefreshToken(user.id);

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

    await pool.query(
      `INSERT INTO audit_logs (user_id, event_type)
       VALUES ($1, 'user_logout')`,
      [userId]
    );
  }

  // Delegate to password service
  async requestPasswordReset(email: string) {
    return passwordService.requestPasswordReset(email);
  }

  // Delegate to password service
  async confirmPasswordReset(token: string, newPassword: string) {
    return passwordService.confirmPasswordReset(token, newPassword);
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

  // Delegate to token service
  async refreshAccessToken(refreshToken: string) {
    return tokenService.refreshAccessToken(refreshToken);
  }
}

export const authService = new AuthService();
