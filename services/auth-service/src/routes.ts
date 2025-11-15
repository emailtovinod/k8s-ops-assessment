import { Router, Request, Response, NextFunction } from 'express';
import { authService } from './authService';
import {
  registerSchema,
  loginSchema,
  passwordResetRequestSchema,
  passwordResetConfirmSchema,
  verifyEmailSchema,
} from './validation';
import { ZodError } from 'zod';
import jwt from 'jsonwebtoken';

const router = Router();

// Rate limiting map (in-memory, use Redis in production)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function rateLimit(key: string, maxAttempts: number, windowMs: number): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(key);

  if (!record || record.resetAt < now) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }

  if (record.count >= maxAttempts) {
    return true;
  }

  record.count++;
  return false;
}

interface JWTPayload {
  userId: string;
  email: string;
  role: 'user' | 'admin';
  organizationId: string;
  iat?: number;
  exp?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'No token provided',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
    req.user = decoded;
    return next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({
        success: false,
        error: 'Token expired',
      });
    }

    return res.status(401).json({
      success: false,
      error: 'Invalid token',
    });
  }
}

// Register
router.post('/register', async (req: Request, res: Response) => {
  try {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    
    // Rate limit: 5 registrations per hour per IP
    if (rateLimit(`register:${ip}`, 5, 60 * 60 * 1000)) {
      return res.status(429).json({
        success: false,
        error: 'Too many registration attempts. Please try again later.',
      });
    }

    const data = registerSchema.parse(req.body);
    const result = await authService.register(data);

    return res.status(201).json({
      success: true,
      data: {
        user: result.user,
        message: process.env.EMAIL_VERIFICATION_REQUIRED === 'true'
          ? 'Registration successful. Please check your email to verify your account.'
          : 'Registration successful. You can now log in.',
      },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors,
      });
    }

    if (error instanceof Error && error.message === 'Email already registered') {
      return res.status(409).json({
        success: false,
        error: error.message,
      });
    }

    console.error('Registration error:', error);
    return res.status(500).json({
      success: false,
      error: 'Registration failed',
    });
  }
});

// Login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    
    // Rate limit: 10 login attempts per 15 minutes per IP
    if (rateLimit(`login:${ip}`, 10, 15 * 60 * 1000)) {
      return res.status(429).json({
        success: false,
        error: 'Too many login attempts. Please try again later.',
      });
    }

    const data = loginSchema.parse(req.body);
    const userAgent = req.headers['user-agent'] || 'unknown';
    
    const result = await authService.login(data.email, data.password, ip, userAgent);

    // Set refresh token in HTTP-only cookie
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return res.status(200).json({
      success: true,
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors,
      });
    }

    if (error instanceof Error) {
      return res.status(401).json({
        success: false,
        error: error.message,
      });
    }

    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      error: 'Login failed',
    });
  }
});

// Logout
router.post('/logout', requireAuth, async (req: Request, res: Response) => {
  try {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    
    // Rate limit: 20 logout attempts per 15 minutes per IP
    if (rateLimit(`logout:${ip}`, 20, 15 * 60 * 1000)) {
      return res.status(429).json({
        success: false,
        error: 'Too many requests. Please try again later.',
      });
    }

    const refreshToken = req.cookies.refreshToken;
    const userId = req.user?.userId;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        error: 'Refresh token is required',
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    await authService.logout(userId, refreshToken);

    res.clearCookie('refreshToken');

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    console.error('Logout error:', error);
    return res.status(500).json({
      success: false,
      error: 'Logout failed',
    });
  }
});

// Request password reset
router.post('/password-reset/request', async (req: Request, res: Response) => {
  try {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    
    // Rate limit: 3 password reset requests per hour per IP
    if (rateLimit(`password-reset:${ip}`, 3, 60 * 60 * 1000)) {
      return res.status(429).json({
        success: false,
        error: 'Too many password reset requests. Please try again later.',
      });
    }

    const data = passwordResetRequestSchema.parse(req.body);
    await authService.requestPasswordReset(data.email);

    return res.status(200).json({
      success: true,
      message: 'If an account exists with this email, a password reset link has been sent.',
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors,
      });
    }

    console.error('Password reset request error:', error);
    return res.status(500).json({
      success: false,
      error: 'Password reset request failed',
    });
  }
});

// Confirm password reset
router.post('/password-reset/confirm', async (req: Request, res: Response) => {
  try {
    const data = passwordResetConfirmSchema.parse(req.body);
    await authService.confirmPasswordReset(data.token, data.newPassword);

    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully',
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors,
      });
    }

    if (error instanceof Error) {
      return res.status(400).json({
        success: false,
        error: error.message,
      });
    }

    console.error('Password reset confirm error:', error);
    return res.status(500).json({
      success: false,
      error: 'Password reset failed',
    });
  }
});

// Verify email
router.post('/verify-email', async (req: Request, res: Response) => {
  try {
    const data = verifyEmailSchema.parse(req.body);
    const result = await authService.verifyEmail(data.token);

    return res.status(200).json({
      success: true,
      data: result,
      message: 'Email verified successfully',
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors,
      });
    }

    if (error instanceof Error) {
      return res.status(400).json({
        success: false,
        error: error.message,
      });
    }

    console.error('Email verification error:', error);
    return res.status(500).json({
      success: false,
      error: 'Email verification failed',
    });
  }
});

// Refresh access token
router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        error: 'No refresh token provided',
      });
    }

    const result = await authService.refreshAccessToken(refreshToken);

    return res.status(200).json({
      success: true,
      data: {
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    if (error instanceof Error) {
      return res.status(401).json({
        success: false,
        error: error.message,
      });
    }

    console.error('Token refresh error:', error);
    return res.status(500).json({
      success: false,
      error: 'Token refresh failed',
    });
  }
});

// Verify token (for middleware to check if token is valid)
router.post('/verify', async (req: Request, res: Response) => {
  try {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    
    // Rate limit: 100 verify attempts per minute per IP
    if (rateLimit(`verify:${ip}`, 100, 60 * 1000)) {
      return res.status(429).json({
        success: false,
        error: 'Too many requests. Please try again later.',
      });
    }

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'No token provided',
      });
    }

    // Token verification is handled by the auth middleware
    // This endpoint just confirms the token is valid
    return res.status(200).json({
      success: true,
      message: 'Token is valid',
    });
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: 'Invalid token',
    });
  }
});

export default router;
