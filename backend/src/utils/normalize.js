export const VALID_BRANCHES = ['IT', 'CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'AI & DS'];

export function normalizeRegisterNumber(value) {
  return String(value ?? '').trim().toUpperCase();
}

export function normalizeBranch(value) {
  const upper = String(value ?? '').trim().toUpperCase().replace(/\s+/g, ' ');
  if (upper === 'AI&DS' || upper === 'AIDS' || upper === 'AI AND DS') {
    return 'AI & DS';
  }
  return upper;
}

export function normalizeDateOfBirth(value) {
  const raw = String(value ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return null;
  }
  const parsed = new Date(`${raw}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) {
    return null;
  }
  return raw;
}

export function inferStudyYearFromSemester(semester) {
  const sem = Number(semester);
  if (sem <= 2) return '1st Year';
  if (sem <= 4) return '2nd Year';
  if (sem <= 6) return '3rd Year';
  return '4th Year';
}

export function inferSemesterFromStudyYear(studyYear) {
  switch (String(studyYear ?? '').trim()) {
    case '1st Year':
      return 1;
    case '2nd Year':
      return 3;
    case '3rd Year':
      return 5;
    case '4th Year':
      return 7;
    default:
      return null;
  }
}

export function semesterRangeForStudyYear(studyYear) {
  switch (String(studyYear ?? '').trim()) {
    case '1st Year':
      return [1, 2];
    case '2nd Year':
      return [3, 4];
    case '3rd Year':
      return [5, 6];
    case '4th Year':
      return [7, 8];
    default:
      return null;
  }
}

export function formatFileSize(bytes) {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num <= 0) return '1.0 MB';
  if (num < 1024 * 1024) {
    return `${Math.max(1, Math.round(num / 1024))} KB`;
  }
  return `${(num / (1024 * 1024)).toFixed(1)} MB`;
}

export function sanitizeUser(userRow) {
  if (!userRow) return null;
  return {
    id: userRow.id,
    registerNumber: userRow.register_number,
    branch: userRow.branch,
    fullName: userRow.full_name,
    email: userRow.email ?? null,
    role: userRow.role,
    savedDocumentIds: Array.isArray(userRow.saved_document_ids) ? userRow.saved_document_ids : [],
    savedCount: Array.isArray(userRow.saved_document_ids) ? userRow.saved_document_ids.length : 0,
    createdAt: userRow.created_at,
    updatedAt: userRow.updated_at,
  };
}

