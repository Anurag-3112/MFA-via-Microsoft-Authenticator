import mongoose from 'mongoose';

let dbError = null;
let connectionPromise = null;

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

export function getDbError() {
  return dbError;
}

export async function connectDB() {
  if (isDbConnected()) {
    return true;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  const uri = process.env.MONGODB_URI;

  if (!uri || uri.includes('<username>') || uri.includes('<cluster-url>')) {
    dbError = 'MONGODB_URI is not configured.';
    console.warn(`[db] ${dbError}`);
    return false;
  }

  connectionPromise = (async () => {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
        maxPoolSize: 10,
      });

      dbError = null;
      console.log('[db] Connected to MongoDB');

      return true;
    } catch (err) {
      dbError = `Failed to connect to MongoDB: ${err.message}`;
      console.error(`[db] ${dbError}`);

      return false;
    } finally {
      connectionPromise = null;
    }
  })();

  return connectionPromise;
}