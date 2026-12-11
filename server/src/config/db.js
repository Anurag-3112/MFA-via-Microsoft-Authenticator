import mongoose from 'mongoose';

let dbError = null;

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

export function getDbError() {
  return dbError;
}

export async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri || uri.includes('<username>') || uri.includes('<cluster-url>')) {
    dbError =
      'MONGODB_URI is not configured yet. Update server/.env with your MongoDB Atlas connection string.';
    console.warn(`[db] ${dbError}`);
    return false;
  }

  try {
    await mongoose.connect(uri);
    dbError = null;
    console.log('[db] Connected to MongoDB');
    return true;
  } catch (err) {
    dbError = `Failed to connect to MongoDB: ${err.message}`;
    console.error(`[db] ${dbError}`);
    return false;
  }
}
