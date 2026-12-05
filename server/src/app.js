import express from 'express';
import cors from 'cors';
import quotationsRouter from './routes/quotations.js';

export function createApp() {
  const app = express();

  const allowedOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  app.use(
    cors({
      origin: allowedOrigin,
    })
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'mini-quotation-management-api' });
  });

  app.use('/api/quotations', quotationsRouter);

  app.use((_req, res) => {
    res.status(404).json({ message: 'Route not found.' });
  });

  // Centralized error handler
  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Internal server error.' });
  });

  return app;
}
