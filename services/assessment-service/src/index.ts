import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

const app = express();
const PORT = process.env.PORT || 3003;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('combined'));

// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    service: 'assessment-service',
    timestamp: new Date().toISOString()
  });
});

// API routes
app.get('/api/questions', (_req: Request, res: Response) => {
  res.status(501).json({
    success: false,
    error: 'Not implemented yet',
    message: 'Question listing endpoint under development'
  });
});

app.post('/api/questions', (_req: Request, res: Response) => {
  res.status(501).json({
    success: false,
    error: 'Not implemented yet',
    message: 'Question creation endpoint under development'
  });
});

app.get('/api/assessments', (_req: Request, res: Response) => {
  res.status(501).json({
    success: false,
    error: 'Not implemented yet',
    message: 'Assessment listing endpoint under development'
  });
});

app.post('/api/assessments', (_req: Request, res: Response) => {
  res.status(501).json({
    success: false,
    error: 'Not implemented yet',
    message: 'Assessment creation endpoint under development'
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
  console.log(`📋 Assessment Service listening on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});
