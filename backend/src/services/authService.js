import bcrypt from 'bcrypt';
import { query } from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import { generateToken } from '../utils/generateToken.js';
import {
  normalizeBranch,
  normalizeDateOfBirth,
  normalizeRegisterNumber,
  sanitizeUser,
  VALID_BRANCHES,
} from '../utils/normalize.js';

const BCRYPT_ROUNDS = 10;
// Constant-time dummy hash used when a user is not found during login to prevent timing enumeration
const DUMMY_BCRYPT_HASH = '$2b$10$CwTycUXWue0Thq9StjUM0uJ8uY4I8V8h1xA0Q7b6jO4x0z1p9yZ6K';

function verifyCollegeEligibility(registerNumber) {
  const allowlistRaw = process.env.VERIFIED_REGISTER_NUMBERS;
  if (allowlistRaw && allowlistRaw.trim().length > 0) {
    const allowed = new Set(
      allowlistRaw
        .split(',')
        .map((item) => normalizeRegisterNumber(item))
        .filter(Boolean),
    );
    if (!allowed.has(registerNumber)) {
      throw new ApiError(
        403,
        'Registration number is not in the verified college student roster. Contact your department administrator.',
      );
    }
  }

  // Enforce standard alphanumeric college roll/register number format (5 to 30 chars)
  if (!/^[A-Z0-9-]{5,30}$/.test(registerNumber)) {
    throw new ApiError(
      400,
      'Invalid registration number format. Use 5-30 alphanumeric characters (e.g., 22B81A1201).',
    );
  }
}

export async function registerStudent({ fullName, registerNumber, dateOfBirth, branch, email }) {
  const cleanName = String(fullName ?? '').trim();
  const normReg = normalizeRegisterNumber(registerNumber);
  const normBranch = normalizeBranch(branch);
  const normDob = normalizeDateOfBirth(dateOfBirth);
  const cleanEmail = email ? String(email).trim().toLowerCase() : null;

  if (cleanName.length < 2) {
    throw new ApiError(400, 'Full name must be at least 2 characters.');
  }
  if (!normDob) {
    throw new ApiError(400, 'Date of birth must be a valid date in YYYY-MM-DD format.');
  }
  if (!VALID_BRANCHES.includes(normBranch)) {
    throw new ApiError(400, `Branch must be one of: ${VALID_BRANCHES.join(', ')}.`);
  }

  verifyCollegeEligibility(normReg);

  const existing = await query(
    `SELECT id, register_number, email
     FROM users
     WHERE register_number = $1 OR ($2::text IS NOT NULL AND email = $2)`,
    [normReg, cleanEmail],
  );

  if (existing.rows.length > 0) {
    const match = existing.rows[0];
    if (match.register_number === normReg) {
      throw new ApiError(409, 'A student with this registration number is already registered.');
    }
    throw new ApiError(409, 'An account with this email address already exists.');
  }

  const dobHash = await bcrypt.hash(normDob, BCRYPT_ROUNDS);

  // Role is explicitly locked to 'student'; admin accounts cannot be created via public registration
  const { rows } = await query(
    `INSERT INTO users (register_number, date_of_birth_hash, branch, full_name, email, role)
     VALUES ($1, $2, $3, $4, $5, 'student')
     RETURNING id, register_number, branch, full_name, email, role, saved_document_ids, created_at, updated_at`,
    [normReg, dobHash, normBranch, cleanName, cleanEmail],
  );

  const user = rows[0];
  const token = generateToken(user);

  return {
    user: sanitizeUser(user),
    token,
  };
}

export async function loginStudent({ registerNumber, dateOfBirth, branch }) {
  const normReg = normalizeRegisterNumber(registerNumber);
  const normBranch = normalizeBranch(branch);
  const normDob = normalizeDateOfBirth(dateOfBirth);

  if (!normReg || !normDob || !normBranch) {
    throw new ApiError(400, 'Registration number, date of birth (YYYY-MM-DD), and branch are required.');
  }

  const { rows } = await query(
    `SELECT id, register_number, date_of_birth_hash, branch, full_name, email, role, saved_document_ids, created_at, updated_at
     FROM users
     WHERE register_number = $1 AND branch = $2`,
    [normReg, normBranch],
  );

  const userRow = rows[0] || null;
  const hashToCheck = userRow ? userRow.date_of_birth_hash : DUMMY_BCRYPT_HASH;
  const isDobValid = await bcrypt.compare(normDob, hashToCheck);

  // Generic error message prevents account enumeration across registration number / branch / DOB
  if (!userRow || !isDobValid) {
    throw new ApiError(401, 'Invalid registration number, date of birth, or branch.');
  }

  const token = generateToken(userRow);

  return {
    user: sanitizeUser(userRow),
    token,
  };
}

export async function getUserProfile(userId) {
  const { rows } = await query(
    `SELECT id, register_number, branch, full_name, email, role, saved_document_ids, created_at, updated_at
     FROM users
     WHERE id = $1`,
    [userId],
  );

  if (rows.length === 0) {
    throw new ApiError(404, 'Student profile not found.');
  }

  return sanitizeUser(rows[0]);
}

export async function updateUserProfile(userId, { fullName, email }) {
  const updates = [];
  const params = [];
  let idx = 1;

  if (fullName !== undefined) {
    const cleanName = String(fullName).trim();
    if (cleanName.length < 2 || cleanName.length > 150) {
      throw new ApiError(400, 'Full name must be between 2 and 150 characters.');
    }
    updates.push(`full_name = $${idx++}`);
    params.push(cleanName);
  }

  if (email !== undefined) {
    const cleanEmail = email ? String(email).trim().toLowerCase() : null;
    if (cleanEmail) {
      const dup = await query('SELECT id FROM users WHERE email = $1 AND id <> $2', [
        cleanEmail,
        userId,
      ]);
      if (dup.rows.length > 0) {
        throw new ApiError(409, 'Email address is already in use by another account.');
      }
    }
    updates.push(`email = $${idx++}`);
    params.push(cleanEmail);
  }

  if (updates.length === 0) {
    throw new ApiError(400, 'Provide at least fullName or email to update.');
  }

  params.push(userId);

  const { rows } = await query(
    `UPDATE users
     SET ${updates.join(', ')}
     WHERE id = $${idx}
     RETURNING id, register_number, branch, full_name, email, role, saved_document_ids, created_at, updated_at`,
    params,
  );

  if (rows.length === 0) {
    throw new ApiError(404, 'Student profile not found.');
  }

  return sanitizeUser(rows[0]);
}

