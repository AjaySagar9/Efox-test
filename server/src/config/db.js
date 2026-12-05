import mongoose from 'mongoose';

let cachedConnection = null;
let cachedPromise = null;

/**
 * Connect to MongoDB using the configured URI (reuses connection in serverless environments).
 * @param {string} mongoUri
 */
export async function connectDB(mongoUri) {
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not configured. Please set it in your environment variables.');
  }

  if (cachedConnection && mongoose.connection.readyState === 1) {
    return cachedConnection;
  }

  if (!cachedPromise) {
    mongoose.set('strictQuery', true);
    cachedPromise = mongoose.connect(mongoUri).then((m) => {
      cachedConnection = m.connection;
      return cachedConnection;
    });
  }

  try {
    return await cachedPromise;
  } catch (err) {
    cachedPromise = null;
    throw err;
  }
}
