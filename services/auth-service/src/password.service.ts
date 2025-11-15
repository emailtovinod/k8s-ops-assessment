import bcrypt from 'bcrypt';
import crypto from 'crypto';
import pool from './db';
import { emailService } from './email.service';

const BCRYPT_ROUNDS = 12;

class PasswordService {
  public async requestPasswordReset(email: string) {
    const client = await pool.connect();
    try {
      // Check if user exists
      const result = await client.query(
        'SELECT id FROM users WHERE email = $1',
        [email]
      );

      if (result.rows.length === 0) {
        // Don't reveal that user doesn't exist
        console.warn(`Password reset requested for non-existent user: ${email}`);
        return { success: true };
      }

      const userId = result.rows[0].id;
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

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

      // Send email
      await emailService.sendPasswordResetEmail(email, token);

      return { success: true };
    } finally {
      client.release();
    }
  }

  public async confirmPasswordReset(token: string, newPassword: string) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const result = await client.query(
        `SELECT user_id, expires_at, used_at 
         FROM password_reset_tokens 
         WHERE token = $1`,
        [token]
      );

      if (result.rows.length === 0) throw new Error('Invalid or expired token');
      const resetToken = result.rows[0];
      if (resetToken.used_at) throw new Error('Token has already been used');
      if (new Date(resetToken.expires_at) < new Date()) throw new Error('Token has expired');

      const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

      await client.query(
        `UPDATE users 
         SET password_hash = $1, updated_at = NOW()
         WHERE id = $2`,
        [passwordHash, resetToken.user_id]
      );

      await client.query(
        `UPDATE password_reset_tokens 
         SET used_at = NOW()
         WHERE token = $1`,
        [token]
      );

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
}

export const passwordService = new PasswordService();
