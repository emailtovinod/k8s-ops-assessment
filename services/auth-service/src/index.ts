import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('combined'));

// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    service: 'auth-service',
    timestamp: new Date().toISOString()
  });
});

// Readiness probe endpoint
app.get('/ready', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ready',
    service: 'auth-service',
    timestamp: new Date().toISOString()
  });
});

// API routes
app.post('/api/auth/login', (_req: Request, res: Response) => {
  res.status(501).json({
    success: false,
    error: 'Not implemented yet',
    message: 'Login endpoint under development'
  });
});

app.post('/api/auth/register', (_req: Request, res: Response) => {
  res.status(501).json({
    success: false,
    error: 'Not implemented yet',
    message: 'Registration endpoint under development'
  });
});

app.post('/api/auth/verify', (_req: Request, res: Response) => {
  res.status(501).json({
    success: false,
    error: 'Not implemented yet',
    message: 'Token verification endpoint under development'
  });
});

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'Route not found'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🔐 Auth Service listening on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});
