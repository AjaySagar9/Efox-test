import { connectDB } from '../server/src/config/db.js';
import { createApp } from '../server/src/app.js';

const app = createApp();

export default async function handler(req, res) {
  const url = req.url || '';
  if (url === '/api/health' || url.startsWith('/api/health?')) {
    return res.status(200).json({
      status: 'ok',
      service: 'mini-quotation-management-api',
      dbConfigured: Boolean(process.env.MONGODB_URI),
    });
  }

  try {
    await connectDB(process.env.MONGODB_URI);
    return app(req, res);
  } catch (err) {
    console.error('[Vercel API Handler Error]', err);
    return res.status(500).json({
      message:
        err.message ||
        'Database connection failed. Ensure MONGODB_URI is configured in Vercel Environment Variables.',
    });
  }
}
