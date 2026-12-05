import express from 'express';
import cors from 'cors';
import quotationsRouter from './routes/quotations.js';
import companiesRouter from './routes/companies.js';
import productsRouter from './routes/products.js';

export function createApp() {
  const app = express();

  const allowedOrigins = [
    process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : null,
  ].filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, true);
      },
    })
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'mini-quotation-management-api' });
  });

  app.use('/api/quotations', quotationsRouter);
  app.use('/api/companies', companiesRouter);
  app.use('/api/products', productsRouter);

  app.use((_req, res) => {
    res.status(404).json({ message: 'Route not found.' });
  });

  // Centralized error handler
  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: err.message || 'Internal server error.' });
  });

  return app;
}
