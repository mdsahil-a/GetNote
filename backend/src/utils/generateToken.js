import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';

// In-memory revocation list keyed by JWT ID (jti) -> expiration timestamp (ms)
const revokedTokenMap = new Map();

function pruneExpiredRevocations() {
  const now = Date.now();
  for (const [jti, expiresAt] of revokedTokenMap.entries()) {
    if (expiresAt <= now) {
      revokedTokenMap.delete(jti);
    }
  }
}

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }
  return secret;
}

export function generateToken(user) {
  const jti = uuidv4();
  const payload = {
    sub: user.id,
    registerNumber: user.register_number,
    branch: user.branch,
    role: user.role,
    jti,
  };

  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

export function verifyToken(token) {
  const decoded = jwt.verify(token, getJwtSecret());
  if (decoded.jti && revokedTokenMap.has(decoded.jti)) {
    const error = new Error('Token has been revoked. Please log in again.');
    error.name = 'TokenRevokedError';
    throw error;
  }
  return decoded;
}

export function revokeToken(decoded) {
  if (!decoded || !decoded.jti) return;
  pruneExpiredRevocations();
  const expMs = decoded.exp ? decoded.exp * 1000 : Date.now() + 24 * 60 * 60 * 1000;
  revokedTokenMap.set(decoded.jti, expMs);
}

export function clearRevokedTokensForTest() {
  revokedTokenMap.clear();
}

