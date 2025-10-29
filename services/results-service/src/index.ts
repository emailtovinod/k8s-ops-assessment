import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

const app = express();
const PORT = process.env.PORT || 3004;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('combined'));

// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    service: 'results-service',
    timestamp: new Date().toISOString()
  });
});

// API routes
app.get('/api/results', (_req: Request, res: Response) => {
  res.status(501).json({
    success: false,
    error: 'Not implemented yet',
    message: 'Results listing endpoint under development'
  });
});

app.get('/api/results/:id', (_req: Request, res: Response) => {
  res.status(501).json({
    success: false,
    error: 'Not implemented yet',
    message: 'Result details endpoint under development'
  });
});

app.get('/api/results/:id/pdf', (_req: Request, res: Response) => {
  res.status(501).json({
    success: false,
    error: 'Not implemented yet',
    message: 'PDF generation endpoint under development'
  });
});

app.post('/api/results/calculate', (_req: Request, res: Response) => {
  res.status(501).json({
    success: false,
    error: 'Not implemented yet',
    message: 'Results calculation endpoint under development'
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
  console.log(`📊 Results Service listening on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});
