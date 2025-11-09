import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import ms from 'ms';
import pool from './db';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m';
const REFRESH_TOKEN_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN || '7d';

class TokenService {
  public generateAccessToken(payload: {
    userId: string;
    email: string;
    role: string;
    organizationId: string;
  }) {
    return jwt.sign(payload, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    } as jwt.SignOptions);
  }

  public async generateRefreshToken(userId: string): Promise<string> {
    const token = crypto.randomBytes(64).toString('hex');
    const expiresAt = new Date();
    
    const expiresInMs = ms(REFRESH_TOKEN_EXPIRES_IN as any);
    
    if (typeof expiresInMs !== 'number' || expiresInMs <= 0) {
      throw new Error('Invalid REFRESH_TOKEN_EXPIRES_IN configuration');
    }
    
    expiresAt.setTime(expiresAt.getTime() + expiresInMs);

    await pool.query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at)
       VALUES ($1, $2, $3)`,
      [userId, token, expiresAt]
    );

    return token;
  }

  public async refreshAccessToken(refreshToken: string) {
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
}

export const tokenService = new TokenService();
