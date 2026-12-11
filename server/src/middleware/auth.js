import jwt from 'jsonwebtoken';
import { getDbError, isDbConnected } from '../config/db.js';

const DEFAULT_DEV_SECRET = 'dev-local-jwt-secret-change-in-production-9f8e7d6c';

function getJwtSecret() {
  return process.env.JWT_SECRET || DEFAULT_DEV_SECRET;
}

export function signAuthToken(userId) {
  return jwt.sign({ sub: userId, purpose: 'auth' }, getJwtSecret(), {
    expiresIn: '1d',
  });
}

export function signMfaToken(userId) {
  return jwt.sign({ sub: userId, purpose: 'mfa_verify' }, getJwtSecret(), {
    expiresIn: '5m',
  });
}

export function verifyMfaToken(token) {
  const payload = jwt.verify(token, getJwtSecret());
  if (payload.purpose !== 'mfa_verify' || !payload.sub) {
    throw new Error('Invalid MFA verification token');
  }
  return payload.sub;
}

export function requireDbConnection(_req, res, next) {
  if (!isDbConnected()) {
    return res.status(503).json({
      error:
        getDbError() ||
        'Database connection is unavailable. Configure MONGODB_URI in server/.env.',
    });
  }
  return next();
}

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  const token = authHeader.slice(7).trim();
  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (payload.purpose !== 'auth' || !payload.sub) {
      return res.status(401).json({ error: 'Invalid session token.' });
    }
    req.userId = payload.sub;
    return next();
  } catch {
    return res.status(401).json({ error: 'Session expired or invalid.' });
  }
}
