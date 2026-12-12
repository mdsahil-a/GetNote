import { query } from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import { verifyToken } from '../utils/generateToken.js';
import { sanitizeUser } from '../utils/normalize.js';

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication required. Please provide a Bearer token.');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new ApiError(401, 'Authentication token is missing.');
    }

    const decoded = verifyToken(token);

    const { rows } = await query(
      `SELECT id, register_number, branch, full_name, email, role, saved_document_ids, created_at, updated_at
       FROM users
       WHERE id = $1`,
      [decoded.sub],
    );

    if (rows.length === 0) {
      throw new ApiError(401, 'Account associated with this token no longer exists.');
    }

    req.user = sanitizeUser(rows[0]);
    req.tokenPayload = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Session expired. Please log in again.'));
    }
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenRevokedError') {
      return next(new ApiError(401, 'Invalid or revoked authentication token.'));
    }
    next(err);
  }
}

export default authenticate;

