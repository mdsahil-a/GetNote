import { getClient, query } from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import {
  formatFileSize,
  inferSemesterFromStudyYear,
  inferStudyYearFromSemester,
  normalizeBranch,
  semesterRangeForStudyYear,
  VALID_BRANCHES,
} from '../utils/normalize.js';

const BASE_DOCUMENT_SELECT = `
  SELECT
    d.id,
    d.title,
    d.description,
    d.subject,
    d.subject_code,
    d.branch,
    d.semester,
    d.academic_year,
    d.resource_type,
    d.document_type,
    d.regulation,
    d.exam_month,
    d.pages,
    d.tags,
    d.pdf_id,
    d.uploaded_by,
    d.is_published,
    d.status,
    d.rejection_reason,
    d.view_count,
    d.download_count,
    d.created_at,
    d.updated_at,
    p.file_name,
    p.original_name,
    p.file_size,
    COALESCE(p.file_type, p.mime_type) AS file_type,
    p.mime_type,
    u.full_name AS uploader_name,
    u.register_number AS uploader_register_number,
    u.role AS uploader_role
  FROM documents d
  JOIN pdfs p ON p.id = d.pdf_id
  JOIN users u ON u.id = d.uploaded_by
`;

export function mapDocumentRow(row) {
  const yearNum = Number.parseInt(String(row.academic_year || '').match(/\d{4}/)?.[0] || '2025', 10);
  const semester = row.semester || 5;
  const isPaper = row.resource_type === 'paper';

  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    subject: row.subject,
    subjectCode: row.subject_code || '',
    branch: row.branch,
    semester,
    year: inferStudyYearFromSemester(semester),
    academicYear: row.academic_year || String(yearNum),
    examYear: yearNum,
    examMonth: row.exam_month || row.academic_year || String(yearNum),
    regulation: row.regulation || 'R22',
    resourceType: row.resource_type,
    kind: isPaper ? 'question_paper' : 'subject_notes',
    documentType: row.document_type || (isPaper ? 'Semester' : 'Lecture Notes'),
    examType: isPaper ? row.document_type || 'Semester' : undefined,
    noteCategory: !isPaper ? row.document_type || 'Lecture Notes' : undefined,
    pages: row.pages || 1,
    tags: Array.isArray(row.tags) ? row.tags : [],
    pdfId: row.pdf_id,
    pdfUrl: `/api/documents/${row.id}/preview`,
    downloadUrl: `/api/documents/${row.id}/download`,
    fileName: row.file_name,
    originalName: row.original_name,
    fileSizeBytes: row.file_size ? Number(row.file_size) : 0,
    fileSize: formatFileSize(row.file_size),
    mimeType: row.mime_type,
    uploadedBy: row.uploaded_by,
    uploaderName: row.uploader_name,
    uploaderRegisterNumber: row.uploader_register_number,
    uploaderRole: row.uploader_role === 'admin' ? 'Faculty' : 'Student',
    verifiedByFaculty: row.is_published && row.uploader_role === 'admin',
    isPublished: row.is_published,
    status: row.status,
    rejectionReason: row.rejection_reason || null,
    views: row.view_count ?? 0,
    downloads: row.download_count ?? 0,
    uploadedAt: row.created_at ? new Date(row.created_at).toISOString().slice(0, 10) : '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const SEARCH_STOP_WORDS = new Set([
  'for',
  'the',
  'and',
  'of',
  'in',
  'to',
  'a',
  'an',
  'with',
  'from',
  'subject',
  'exam',
  'previous',
  'pyq',
  'pyqs',
  'year',
  'sem',
]);

function parseNaturalSearchQuery(rawQuery) {
  let working = String(rawQuery ?? '').trim().toLowerCase();
  const parsed = {
    studyYear: null,
    branch: null,
    documentType: null,
    regulation: null,
    academicYear: null,
    resourceType: null,
    keywords: [],
  };

  if (!working) return parsed;

  const yearPatterns = [
    { regex: /\b(1st\s*year|first\s*year|year\s*1|1st)\b/gi, value: '1st Year' },
    { regex: /\b(2nd\s*year|second\s*year|year\s*2|2nd)\b/gi, value: '2nd Year' },
    { regex: /\b(3rd\s*year|third\s*year|year\s*3|3rd)\b/gi, value: '3rd Year' },
    { regex: /\b(4th\s*year|fourth\s*year|final\s*year|year\s*4|4th)\b/gi, value: '4th Year' },
  ];
  for (const p of yearPatterns) {
    if (p.regex.test(working)) {
      parsed.studyYear = p.value;
      working = working.replace(p.regex, ' ');
      break;
    }
  }

  const examPatterns = [
    { regex: /\b(mid[\s-]*1|midterm[\s-]*1|mid[\s-]*i)\b/gi, value: 'Mid 1' },
    { regex: /\b(mid[\s-]*2|midterm[\s-]*2|mid[\s-]*ii)\b/gi, value: 'Mid 2' },
    { regex: /\b(supplementary|supple|supply)\b/gi, value: 'Supplementary' },
    { regex: /\b(end\s*sem(?:ester)?|semester|endsem)\b/gi, value: 'Semester' },
  ];
  for (const p of examPatterns) {
    if (p.regex.test(working)) {
      parsed.documentType = p.value;
      working = working.replace(p.regex, ' ');
      break;
    }
  }

  const branchPatterns = [
    { regex: /\b(ai\s*&\s*ds|aids|ai\s+and\s+ds)\b/gi, value: 'AI & DS' },
    { regex: /\b(information\s+technology|it)\b/gi, value: 'IT' },
    { regex: /\b(computer\s+science(?:\s+and\s+engineering)?|cse)\b/gi, value: 'CSE' },
    { regex: /\b(electronics(?:\s+and\s+communication)?|ece)\b/gi, value: 'ECE' },
    { regex: /\b(electrical(?:\s+and\s+electronics)?|eee)\b/gi, value: 'EEE' },
    { regex: /\b(mechanical|mech)\b/gi, value: 'MECH' },
    { regex: /\b(civil)\b/gi, value: 'CIVIL' },
  ];
  for (const p of branchPatterns) {
    if (p.regex.test(working)) {
      parsed.branch = p.value;
      working = working.replace(p.regex, ' ');
      break;
    }
  }

  const regMatch = working.match(/\b(r22|r20|r19|r18)\b/i);
  if (regMatch) {
    parsed.regulation = regMatch[1].toUpperCase();
    working = working.replace(regMatch[0], ' ');
  }

  const yearMatch = working.match(/\b(202[0-9])\b/);
  if (yearMatch) {
    parsed.academicYear = yearMatch[1];
    working = working.replace(yearMatch[0], ' ');
  }

  if (/\b(question\s*papers?|qps?|papers?)\b/i.test(working)) {
    parsed.resourceType = 'paper';
    working = working.replace(/\b(question\s*papers?|qps?|papers?)\b/gi, ' ');
  } else if (/\b(notes?|pdfs?|handouts?|manuals?|question\s*banks?)\b/i.test(working)) {
    parsed.resourceType = 'notes';
    working = working.replace(/\b(notes?|pdfs?|handouts?|manuals?|question\s*banks?)\b/gi, ' ');
  }

  parsed.keywords = Array.from(
    new Set(
      working
        .replace(/[^a-z0-9+&]+/g, ' ')
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t.length > 0 && !SEARCH_STOP_WORDS.has(t)),
    ),
  );

  return parsed;
}

function buildFilterClauses(filters = {}) {
  const conditions = [];
  const params = [];

  const addParam = (val) => {
    params.push(val);
    return `$${params.length}`;
  };

  if (filters.publishedOnly !== false) {
    conditions.push('d.is_published = TRUE');
  }

  if (filters.resourceType && filters.resourceType !== 'all') {
    const p = addParam(filters.resourceType);
    conditions.push(`d.resource_type = ${p}`);
  }

  if (filters.branch && filters.branch !== 'all') {
    const p = addParam(normalizeBranch(filters.branch));
    conditions.push(`d.branch = ${p}`);
  }

  if (filters.semester && filters.semester !== 'all') {
    const p = addParam(Number(filters.semester));
    conditions.push(`d.semester = ${p}`);
  } else if (filters.year && filters.year !== 'all') {
    const range = semesterRangeForStudyYear(filters.year);
    if (range) {
      const p1 = addParam(range[0]);
      const p2 = addParam(range[1]);
      conditions.push(`d.semester BETWEEN ${p1} AND ${p2}`);
    }
  }

  if (filters.regulation && filters.regulation !== 'all') {
    const p = addParam(String(filters.regulation).trim().toUpperCase());
    conditions.push(`UPPER(d.regulation) = ${p}`);
  }

  if (filters.academicYear && filters.academicYear !== 'all') {
    const p = addParam(`%${String(filters.academicYear).trim()}%`);
    conditions.push(`d.academic_year ILIKE ${p}`);
  }

  if (filters.documentType && filters.documentType !== 'all') {
    const p = addParam(String(filters.documentType).trim());
    conditions.push(`LOWER(d.document_type) = LOWER(${p})`);
  }

  if (filters.subject && filters.subject !== 'all') {
    const p = addParam(`%${String(filters.subject).trim()}%`);
    conditions.push(`(d.subject ILIKE ${p} OR d.subject_code ILIKE ${p})`);
  }

  return { conditions, params, addParam };
}

export async function getPublishedCounts() {
  const { rows } = await query(
    `SELECT resource_type, COUNT(*)::int AS count
     FROM documents
     WHERE is_published = TRUE
     GROUP BY resource_type`,
  );

  let papers = 0;
  let notes = 0;
  for (const r of rows) {
    if (r.resource_type === 'paper') papers = Number(r.count);
    if (r.resource_type === 'notes') notes = Number(r.count);
  }

  return { papers, notes, total: papers + notes };
}

export async function listPublishedDocuments(options = {}) {
  const {
    q = '',
    resourceType,
    branch,
    semester,
    year,
    regulation,
    academicYear,
    documentType,
    subject,
    sortBy = 'relevance',
    page = 1,
    limit = 50,
  } = options;

  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 50));
  const offset = (safePage - 1) * safeLimit;

  const { conditions, params, addParam } = buildFilterClauses({
    publishedOnly: true,
    resourceType,
    branch,
    semester,
    year,
    regulation,
    academicYear,
    documentType,
    subject,
  });

  const cleanQ = String(q ?? '').trim();
  let orderClause = 'd.academic_year DESC NULLS LAST, d.download_count DESC, d.created_at DESC';

  if (cleanQ) {
    const intent = parseNaturalSearchQuery(cleanQ);

    if (intent.branch && (!branch || branch === 'all')) {
      const p = addParam(intent.branch);
      conditions.push(`d.branch = ${p}`);
    }
    if (intent.studyYear && (!year || year === 'all') && (!semester || semester === 'all')) {
      const range = semesterRangeForStudyYear(intent.studyYear);
      if (range) {
        const p1 = addParam(range[0]);
        const p2 = addParam(range[1]);
        conditions.push(`d.semester BETWEEN ${p1} AND ${p2}`);
      }
    }
    if (intent.documentType && (!documentType || documentType === 'all')) {
      const p = addParam(intent.documentType);
      conditions.push(`LOWER(d.document_type) = LOWER(${p})`);
    }
    if (intent.regulation && (!regulation || regulation === 'all')) {
      const p = addParam(intent.regulation);
      conditions.push(`UPPER(d.regulation) = ${p}`);
    }
    if (intent.academicYear && (!academicYear || academicYear === 'all')) {
      const p = addParam(`%${intent.academicYear}%`);
      conditions.push(`d.academic_year ILIKE ${p}`);
    }
    if (intent.resourceType && (!resourceType || resourceType === 'all')) {
      const p = addParam(intent.resourceType);
      conditions.push(`d.resource_type = ${p}`);
    }

    for (const kw of intent.keywords) {
      const p = addParam(`%${kw}%`);
      conditions.push(`(
        d.title ILIKE ${p} OR
        d.subject ILIKE ${p} OR
        d.subject_code ILIKE ${p} OR
        d.description ILIKE ${p} OR
        d.branch ILIKE ${p} OR
        d.academic_year ILIKE ${p} OR
        d.document_type ILIKE ${p} OR
        d.regulation ILIKE ${p} OR
        array_to_string(d.tags, ' ') ILIKE ${p}
      )`);
    }
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await query(
    `SELECT COUNT(*)::int AS total FROM documents d ${whereSql}`,
    params,
  );
  const total = countResult.rows[0]?.total ?? 0;

  if (sortBy === 'downloads') {
    orderClause = 'd.download_count DESC, d.created_at DESC';
  } else if (sortBy === 'newest') {
    orderClause = 'd.created_at DESC';
  } else if (cleanQ) {
    const rawLikeParam = addParam(`%${cleanQ}%`);
    orderClause = `
      (CASE
        WHEN d.subject ILIKE ${rawLikeParam} THEN 4
        WHEN d.title ILIKE ${rawLikeParam} OR d.subject_code ILIKE ${rawLikeParam} THEN 3
        ELSE 1
      END) DESC,
      d.download_count DESC,
      d.created_at DESC
    `;
  }

  const limitParam = addParam(safeLimit);
  const offsetParam = addParam(offset);

  const { rows } = await query(
    `${BASE_DOCUMENT_SELECT}
     ${whereSql}
     ORDER BY ${orderClause}
     LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params,
  );

  const counts = await getPublishedCounts();

  return {
    documents: rows.map(mapDocumentRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
    counts,
  };
}

export async function getDocumentById(id, { includeUnpublished = false, requesterId = null } = {}) {
  const { rows } = await query(
    `${BASE_DOCUMENT_SELECT}
     WHERE d.id = $1`,
    [id],
  );

  if (rows.length === 0) {
    throw new ApiError(404, 'Document not found.');
  }

  const row = rows[0];
  if (!row.is_published && !includeUnpublished && row.uploaded_by !== requesterId) {
    throw new ApiError(403, 'This document is pending administrator approval and is not yet published.');
  }

  return {
    document: mapDocumentRow(row),
    rawFileName: row.file_name,
    rawMimeType: row.file_type || row.mime_type,
  };
}

export async function getPdfBinaryByDocumentId(
  id,
  { includeUnpublished = false, requesterId = null } = {},
) {
  const { rows } = await query(
    `SELECT
       d.id,
       d.is_published,
       d.uploaded_by,
       p.id AS pdf_id,
       p.file_name,
       p.original_name,
       p.file_size,
       COALESCE(p.file_type, p.mime_type) AS file_type,
       p.pdf_data
     FROM documents d
     JOIN pdfs p ON p.id = d.pdf_id
     WHERE d.id = $1`,
    [id],
  );

  if (rows.length === 0) {
    throw new ApiError(404, 'Document not found.');
  }

  const row = rows[0];
  if (!row.is_published && !includeUnpublished && row.uploaded_by !== requesterId) {
    throw new ApiError(
      403,
      'This document is pending administrator approval and is not yet published.',
    );
  }

  if (!row.pdf_data) {
    throw new ApiError(
      404,
      'PDF binary data is unavailable in PostgreSQL storage for this document.',
    );
  }

  const pdfBuffer = Buffer.isBuffer(row.pdf_data) ? row.pdf_data : Buffer.from(row.pdf_data);

  return {
    documentId: row.id,
    isPublished: row.is_published,
    fileName: row.original_name || row.file_name,
    fileType: row.file_type || 'application/pdf',
    fileSize: row.file_size ?? pdfBuffer.length,
    pdfBuffer,
  };
}

export async function incrementViewCount(id) {
  await query(
    `UPDATE documents
     SET view_count = view_count + 1
     WHERE id = $1 AND is_published = TRUE`,
    [id],
  );
}

export async function incrementDownloadCount(id) {
  const { rows } = await query(
    `UPDATE documents
     SET download_count = download_count + 1
     WHERE id = $1 AND is_published = TRUE
     RETURNING download_count`,
    [id],
  );
  return rows[0]?.download_count ?? null;
}

export async function createDocumentWithPdf({
  title,
  description,
  subject,
  subjectCode,
  branch,
  semester,
  year,
  academicYear,
  resourceType,
  documentType,
  regulation,
  examMonth,
  pages,
  tags,
  uploadedBy,
  fileData,
}) {
  const normBranch = normalizeBranch(branch);
  if (!VALID_BRANCHES.includes(normBranch)) {
    throw new ApiError(400, `Branch must be one of: ${VALID_BRANCHES.join(', ')}.`);
  }

  const normalizedResourceType =
    resourceType === 'question_paper' || resourceType === 'paper'
      ? 'paper'
      : resourceType === 'subject_notes' || resourceType === 'notes'
        ? 'notes'
        : null;

  if (!normalizedResourceType) {
    throw new ApiError(400, 'Resource type must be either "paper" or "notes".');
  }

  const resolvedSemester =
    semester !== undefined && semester !== null && semester !== ''
      ? Number(semester)
      : inferSemesterFromStudyYear(year) || 5;

  if (!Number.isInteger(resolvedSemester) || resolvedSemester < 1 || resolvedSemester > 8) {
    throw new ApiError(400, 'Semester must be an integer between 1 and 8.');
  }

  const cleanSubject = String(subject ?? '').trim();
  if (!cleanSubject) {
    throw new ApiError(400, 'Subject name is required.');
  }

  const cleanDocType =
    String(documentType ?? '').trim() ||
    (normalizedResourceType === 'paper' ? 'Semester' : 'Lecture Notes');
  const cleanAcademicYear = String(academicYear ?? new Date().getFullYear()).trim();
  const cleanTitle =
    String(title ?? '').trim() || `${cleanSubject} — ${cleanDocType} (${cleanAcademicYear})`;
  const cleanRegulation = String(regulation ?? 'R22').trim().toUpperCase();
  const cleanSubjectCode = subjectCode ? String(subjectCode).trim().toUpperCase() : null;
  const cleanPages = Math.max(1, Number.parseInt(pages, 10) || (normalizedResourceType === 'paper' ? 2 : 20));
  const normalizedTags = Array.isArray(tags)
    ? tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean)
    : String(tags ?? '')
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

  if (!fileData?.pdfBuffer || !Buffer.isBuffer(fileData.pdfBuffer) || fileData.pdfBuffer.length === 0) {
    throw new ApiError(400, 'PDF binary content is missing or invalid.');
  }

  const client = await getClient();
  try {
    await client.query('BEGIN');

    const pdfInsert = await client.query(
      `INSERT INTO pdfs (file_name, original_name, file_size, file_type, mime_type, pdf_data, uploaded_by)
       VALUES ($1, $2, $3, $4, 'application/pdf', $5, $6)
       RETURNING id`,
      [
        fileData.fileName,
        fileData.originalName,
        fileData.fileSize,
        fileData.fileType || 'application/pdf',
        fileData.pdfBuffer,
        uploadedBy,
      ],
    );

    const pdfId = pdfInsert.rows[0].id;

    const docInsert = await client.query(
      `INSERT INTO documents (
        title, description, subject, subject_code, branch, semester, academic_year,
        resource_type, document_type, regulation, exam_month, pages, tags,
        pdf_id, uploaded_by, is_published, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, TRUE, 'approved')
      RETURNING id`,
      [
        cleanTitle,
        description ? String(description).trim() : '',
        cleanSubject,
        cleanSubjectCode,
        normBranch,
        resolvedSemester,
        cleanAcademicYear,
        normalizedResourceType,
        cleanDocType,
        cleanRegulation,
        examMonth ? String(examMonth).trim() : cleanAcademicYear,
        cleanPages,
        Array.from(new Set(normalizedTags)),
        pdfId,
        uploadedBy,
      ],
    );

    await client.query('COMMIT');

    const createdId = docInsert.rows[0].id;
    const { document } = await getDocumentById(createdId, {
      includeUnpublished: true,
      requesterId: uploadedBy,
    });
    return document;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function getUserUploads(userId) {
  const { rows } = await query(
    `${BASE_DOCUMENT_SELECT}
     WHERE d.uploaded_by = $1
     ORDER BY d.created_at DESC`,
    [userId],
  );
  return rows.map(mapDocumentRow);
}

export async function getSavedDocumentsForUser(userId) {
  const userRes = await query('SELECT saved_document_ids FROM users WHERE id = $1', [userId]);
  if (userRes.rows.length === 0) {
    throw new ApiError(404, 'User not found.');
  }

  const savedIds = userRes.rows[0].saved_document_ids || [];
  if (savedIds.length === 0) {
    return [];
  }

  const { rows } = await query(
    `${BASE_DOCUMENT_SELECT}
     WHERE d.id = ANY($1::uuid[]) AND d.is_published = TRUE
     ORDER BY array_position($1::uuid[], d.id)`,
    [savedIds],
  );

  return rows.map(mapDocumentRow);
}

export async function saveDocumentForUser(userId, documentId) {
  const docCheck = await query(
    'SELECT id, is_published FROM documents WHERE id = $1',
    [documentId],
  );

  if (docCheck.rows.length === 0) {
    throw new ApiError(404, 'Document not found.');
  }
  if (!docCheck.rows[0].is_published) {
    throw new ApiError(400, 'Only published documents can be saved.');
  }

  const { rows } = await query(
    `UPDATE users
     SET saved_document_ids = CASE
       WHEN $1::uuid = ANY(saved_document_ids) THEN saved_document_ids
       ELSE array_append(saved_document_ids, $1::uuid)
     END
     WHERE id = $2
     RETURNING saved_document_ids`,
    [documentId, userId],
  );

  if (rows.length === 0) {
    throw new ApiError(404, 'User not found.');
  }

  return rows[0].saved_document_ids;
}

export async function removeSavedDocumentForUser(userId, documentId) {
  const { rows } = await query(
    `UPDATE users
     SET saved_document_ids = array_remove(saved_document_ids, $1::uuid)
     WHERE id = $2
     RETURNING saved_document_ids`,
    [documentId, userId],
  );

  if (rows.length === 0) {
    throw new ApiError(404, 'User not found.');
  }

  return rows[0].saved_document_ids;
}

export async function listAdminDocuments({ status, resourceType, page = 1, limit = 50 } = {}) {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 50));
  const offset = (safePage - 1) * safeLimit;

  const conditions = [];
  const params = [];

  if (status && status !== 'all') {
    params.push(status);
    conditions.push(`d.status = $${params.length}`);
  }
  if (resourceType && resourceType !== 'all') {
    params.push(resourceType);
    conditions.push(`d.resource_type = $${params.length}`);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRes = await query(`SELECT COUNT(*)::int AS total FROM documents d ${whereSql}`, params);
  const total = countRes.rows[0]?.total ?? 0;

  params.push(safeLimit);
  const limitParam = `$${params.length}`;
  params.push(offset);
  const offsetParam = `$${params.length}`;

  const { rows } = await query(
    `${BASE_DOCUMENT_SELECT}
     ${whereSql}
     ORDER BY d.created_at DESC
     LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params,
  );

  return {
    documents: rows.map(mapDocumentRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

export async function deleteAdminDocument(documentId) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const docRes = await client.query(
      `SELECT d.id, d.pdf_id
       FROM documents d
       WHERE d.id = $1`,
      [documentId],
    );

    if (docRes.rows.length === 0) {
      throw new ApiError(404, 'Document not found.');
    }

    const { pdf_id: pdfId } = docRes.rows[0];

    await client.query(
      `UPDATE users
       SET saved_document_ids = array_remove(saved_document_ids, $1::uuid)
       WHERE $1::uuid = ANY(saved_document_ids)`,
      [documentId],
    );

    await client.query('DELETE FROM documents WHERE id = $1', [documentId]);
    await client.query('DELETE FROM pdfs WHERE id = $1', [pdfId]);

    await client.query('COMMIT');
    return { deletedId: documentId };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

