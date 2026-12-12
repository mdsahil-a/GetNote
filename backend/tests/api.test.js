import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_getnote_suite_123456';
process.env.JWT_EXPIRES_IN = '1h';
process.env.FRONTEND_URL = 'http://localhost:5173';
process.env.MAX_PDF_SIZE_MB = '1';

import { setPool } from '../src/config/db.js';
import { clearRevokedTokensForTest } from '../src/utils/generateToken.js';

const { default: createApp } = await import('../src/app.js');

/**
 * In-memory PostgreSQL Pool simulator with real transaction rollback support
 * matching the parameterized queries in GetNote services.
 */
function createInMemoryDb() {
  let state = {
    users: [],
    pdfs: [],
    documents: [],
  };

  let txSnapshot = null;
  let failNextDocumentInsert = false;

  const normalizeSql = (sql) => sql.replace(/\s+/g, ' ').trim();

  function cloneState(s) {
    return {
      users: structuredClone(s.users),
      pdfs: s.pdfs.map((p) => ({
        ...p,
        pdf_data: p.pdf_data ? Buffer.from(p.pdf_data) : null,
      })),
      documents: structuredClone(s.documents),
    };
  }

  async function executeQuery(rawSql, params = []) {
    const sql = normalizeSql(rawSql);

    // Enforce PostgreSQL bind-parameter count parity ($1..$N must match params.length)
    const placeholders = [...sql.matchAll(/\$(\d+)/g)].map((m) => Number(m[1]));
    const maxPlaceholder = placeholders.length > 0 ? Math.max(...placeholders) : 0;
    if (maxPlaceholder !== params.length) {
      throw new Error(
        `bind message supplies ${params.length} parameters, but prepared statement "" requires ${maxPlaceholder}`,
      );
    }

    if (sql === 'BEGIN') {
      txSnapshot = cloneState(state);
      return { rows: [], rowCount: 0 };
    }
    if (sql === 'COMMIT') {
      txSnapshot = null;
      return { rows: [], rowCount: 0 };
    }
    if (sql === 'ROLLBACK') {
      if (txSnapshot) {
        state = txSnapshot;
        txSnapshot = null;
      }
      return { rows: [], rowCount: 0 };
    }

    if (sql.startsWith('SELECT NOW()')) {
      return { rows: [{ connected_at: new Date().toISOString() }], rowCount: 1 };
    }

    // Auth / Users queries
    if (
      sql.startsWith(
        'SELECT id, register_number, branch, full_name, email, role, saved_document_ids, created_at, updated_at FROM users WHERE id = $1',
      )
    ) {
      const user = state.users.find((u) => u.id === params[0]);
      return { rows: user ? [structuredClone(user)] : [], rowCount: user ? 1 : 0 };
    }

    if (sql.startsWith('SELECT id, register_number, email FROM users WHERE register_number = $1')) {
      const matches = state.users.filter(
        (u) => u.register_number === params[0] || (params[1] && u.email === params[1]),
      );
      return {
        rows: matches.map((u) => ({
          id: u.id,
          register_number: u.register_number,
          email: u.email,
        })),
        rowCount: matches.length,
      };
    }

    if (sql.startsWith('INSERT INTO users')) {
      const [register_number, date_of_birth_hash, branch, full_name, email] = params;
      if (state.users.some((u) => u.register_number === register_number)) {
        const err = new Error('Duplicate key');
        err.code = '23505';
        throw err;
      }
      const now = new Date().toISOString();
      const user = {
        id: uuidv4(),
        register_number,
        date_of_birth_hash,
        branch,
        full_name,
        email,
        role: 'student',
        saved_document_ids: [],
        created_at: now,
        updated_at: now,
      };
      state.users.push(user);
      return { rows: [structuredClone(user)], rowCount: 1 };
    }

    if (
      sql.startsWith(
        'SELECT id, register_number, date_of_birth_hash, branch, full_name, email, role, saved_document_ids, created_at, updated_at FROM users WHERE register_number = $1 AND branch = $2',
      )
    ) {
      const user = state.users.find(
        (u) => u.register_number === params[0] && u.branch === params[1],
      );
      return { rows: user ? [structuredClone(user)] : [], rowCount: user ? 1 : 0 };
    }

    if (sql.startsWith('SELECT id FROM users WHERE email = $1 AND id <> $2')) {
      const dup = state.users.find((u) => u.email === params[0] && u.id !== params[1]);
      return { rows: dup ? [{ id: dup.id }] : [], rowCount: dup ? 1 : 0 };
    }

    if (sql.startsWith('UPDATE users SET full_name') || sql.startsWith('UPDATE users SET email')) {
      const userId = params[params.length - 1];
      const user = state.users.find((u) => u.id === userId);
      if (!user) return { rows: [], rowCount: 0 };
      if (sql.includes('full_name = $1') && sql.includes('email = $2')) {
        user.full_name = params[0];
        user.email = params[1];
      } else if (sql.includes('full_name = $1')) {
        user.full_name = params[0];
      } else if (sql.includes('email = $1')) {
        user.email = params[0];
      }
      user.updated_at = new Date().toISOString();
      return { rows: [structuredClone(user)], rowCount: 1 };
    }

    if (sql.startsWith('SELECT saved_document_ids FROM users WHERE id = $1')) {
      const user = state.users.find((u) => u.id === params[0]);
      return {
        rows: user ? [{ saved_document_ids: [...user.saved_document_ids] }] : [],
        rowCount: user ? 1 : 0,
      };
    }

    // Saved documents operations
    if (sql.startsWith('SELECT id, is_published FROM documents WHERE id = $1')) {
      const doc = state.documents.find((d) => d.id === params[0]);
      return {
        rows: doc ? [{ id: doc.id, is_published: doc.is_published }] : [],
        rowCount: doc ? 1 : 0,
      };
    }

    if (sql.includes('array_append(saved_document_ids')) {
      const [docId, userId] = params;
      const user = state.users.find((u) => u.id === userId);
      if (!user) return { rows: [], rowCount: 0 };
      if (!user.saved_document_ids.includes(docId)) {
        user.saved_document_ids.push(docId);
      }
      return { rows: [{ saved_document_ids: [...user.saved_document_ids] }], rowCount: 1 };
    }

    if (
      sql.includes(
        'SET saved_document_ids = array_remove(saved_document_ids, $1::uuid) WHERE id = $2',
      )
    ) {
      const [docId, userId] = params;
      const user = state.users.find((u) => u.id === userId);
      if (!user) return { rows: [], rowCount: 0 };
      user.saved_document_ids = user.saved_document_ids.filter((id) => id !== docId);
      return { rows: [{ saved_document_ids: [...user.saved_document_ids] }], rowCount: 1 };
    }

    if (sql.includes('WHERE $1::uuid = ANY(saved_document_ids)')) {
      const docId = params[0];
      for (const user of state.users) {
        user.saved_document_ids = user.saved_document_ids.filter((id) => id !== docId);
      }
      return { rows: [], rowCount: 1 };
    }

    // PDFs BYTEA insert
    if (sql.startsWith('INSERT INTO pdfs')) {
      const [file_name, original_name, file_size, file_type, pdf_data, uploaded_by] = params;
      const now = new Date().toISOString();
      const pdf = {
        id: uuidv4(),
        file_name,
        original_name,
        file_size,
        file_type,
        mime_type: 'application/pdf',
        pdf_data: Buffer.from(pdf_data),
        uploaded_by,
        created_at: now,
        updated_at: now,
      };
      state.pdfs.push(pdf);
      return { rows: [{ id: pdf.id }], rowCount: 1 };
    }

    if (sql.startsWith('INSERT INTO documents')) {
      if (failNextDocumentInsert) {
        failNextDocumentInsert = false;
        throw new Error('Simulated DB insert failure');
      }
      const [
        title,
        description,
        subject,
        subject_code,
        branch,
        semester,
        academic_year,
        resource_type,
        document_type,
        regulation,
        exam_month,
        pages,
        tags,
        pdf_id,
        uploaded_by,
      ] = params;
      const now = new Date().toISOString();
      const doc = {
        id: uuidv4(),
        title,
        description,
        subject,
        subject_code,
        branch,
        semester,
        academic_year,
        resource_type,
        document_type,
        regulation,
        exam_month,
        pages,
        tags,
        pdf_id,
        uploaded_by,
        is_published: true,
        status: 'approved',
        rejection_reason: null,
        view_count: 0,
        download_count: 0,
        created_at: now,
        updated_at: now,
      };
      state.documents.push(doc);
      return { rows: [{ id: doc.id }], rowCount: 1 };
    }

    // Counts query
    if (
      sql.startsWith(
        'SELECT resource_type, COUNT(*)::int AS count FROM documents WHERE is_published = TRUE',
      )
    ) {
      const papers = state.documents.filter(
        (d) => d.is_published && d.resource_type === 'paper',
      ).length;
      const notes = state.documents.filter(
        (d) => d.is_published && d.resource_type === 'notes',
      ).length;
      const rows = [];
      if (papers > 0) rows.push({ resource_type: 'paper', count: papers });
      if (notes > 0) rows.push({ resource_type: 'notes', count: notes });
      return { rows, rowCount: rows.length };
    }

    // Binary PDF lookup
    if (sql.includes('p.pdf_data FROM documents d JOIN pdfs p ON p.id = d.pdf_id WHERE d.id = $1')) {
      const doc = state.documents.find((d) => d.id === params[0]);
      if (!doc) return { rows: [], rowCount: 0 };
      const pdf = state.pdfs.find((p) => p.id === doc.pdf_id);
      return {
        rows: [
          {
            id: doc.id,
            is_published: doc.is_published,
            uploaded_by: doc.uploaded_by,
            pdf_id: pdf?.id,
            file_name: pdf?.file_name || 'doc.pdf',
            original_name: pdf?.original_name || 'doc.pdf',
            file_size: pdf?.file_size ?? 0,
            file_type: pdf?.file_type || pdf?.mime_type || 'application/pdf',
            pdf_data: pdf?.pdf_data ?? null,
          },
        ],
        rowCount: 1,
      };
    }

    // Joined document metadata select helper (explicitly excludes pdf_data)
    const joinDoc = (doc) => {
      const pdf = state.pdfs.find((p) => p.id === doc.pdf_id);
      const user = state.users.find((u) => u.id === doc.uploaded_by);
      return {
        ...doc,
        file_name: pdf?.file_name || 'doc.pdf',
        original_name: pdf?.original_name || 'doc.pdf',
        file_size: pdf?.file_size || 0,
        file_type: pdf?.file_type || pdf?.mime_type || 'application/pdf',
        mime_type: pdf?.mime_type || 'application/pdf',
        uploader_name: user?.full_name || 'Unknown',
        uploader_register_number: user?.register_number || '',
        uploader_role: user?.role || 'student',
      };
    };

    if (
      sql.includes(
        'FROM documents d JOIN pdfs p ON p.id = d.pdf_id JOIN users u ON u.id = d.uploaded_by WHERE d.id = $1',
      )
    ) {
      const doc = state.documents.find((d) => d.id === params[0]);
      return { rows: doc ? [joinDoc(doc)] : [], rowCount: doc ? 1 : 0 };
    }

    if (
      sql.includes(
        'FROM documents d JOIN pdfs p ON p.id = d.pdf_id JOIN users u ON u.id = d.uploaded_by WHERE d.uploaded_by = $1',
      )
    ) {
      const docs = state.documents.filter((d) => d.uploaded_by === params[0]).map(joinDoc);
      return { rows: docs, rowCount: docs.length };
    }

    if (sql.includes('WHERE d.id = ANY($1::uuid[]) AND d.is_published = TRUE')) {
      const ids = params[0] || [];
      const docs = state.documents
        .filter((d) => d.is_published && ids.includes(d.id))
        .map(joinDoc);
      return { rows: docs, rowCount: docs.length };
    }

    if (sql.startsWith('SELECT COUNT(*)::int AS total FROM documents d')) {
      const filtered = filterDocsInMemory(state.documents, sql, params);
      return { rows: [{ total: filtered.length }], rowCount: 1 };
    }

    if (
      sql.includes(
        'FROM documents d JOIN pdfs p ON p.id = d.pdf_id JOIN users u ON u.id = d.uploaded_by',
      )
    ) {
      const filtered = filterDocsInMemory(state.documents, sql, params).map(joinDoc);
      return { rows: filtered, rowCount: filtered.length };
    }

    // View / Download counters
    if (sql.startsWith('UPDATE documents SET view_count = view_count + 1 WHERE id = $1')) {
      const doc = state.documents.find((d) => d.id === params[0] && d.is_published);
      if (doc) doc.view_count += 1;
      return { rows: [], rowCount: doc ? 1 : 0 };
    }

    if (sql.startsWith('UPDATE documents SET download_count = download_count + 1 WHERE id = $1')) {
      const doc = state.documents.find((d) => d.id === params[0] && d.is_published);
      if (!doc) return { rows: [], rowCount: 0 };
      doc.download_count += 1;
      return { rows: [{ download_count: doc.download_count }], rowCount: 1 };
    }

    // Admin approve / reject / delete
    if (sql.startsWith("UPDATE documents SET is_published = TRUE, status = 'approved'")) {
      const doc = state.documents.find((d) => d.id === params[0]);
      if (!doc) return { rows: [], rowCount: 0 };
      doc.is_published = true;
      doc.status = 'approved';
      doc.rejection_reason = null;
      return { rows: [{ id: doc.id }], rowCount: 1 };
    }

    if (sql.startsWith("UPDATE documents SET is_published = FALSE, status = 'rejected'")) {
      const doc = state.documents.find((d) => d.id === params[0]);
      if (!doc) return { rows: [], rowCount: 0 };
      doc.is_published = false;
      doc.status = 'rejected';
      doc.rejection_reason = params[1];
      return { rows: [{ id: doc.id }], rowCount: 1 };
    }

    if (sql.startsWith('SELECT d.id, d.pdf_id FROM documents d WHERE d.id = $1')) {
      const doc = state.documents.find((d) => d.id === params[0]);
      if (!doc) return { rows: [], rowCount: 0 };
      return { rows: [{ id: doc.id, pdf_id: doc.pdf_id }], rowCount: 1 };
    }

    if (sql.startsWith('DELETE FROM documents WHERE id = $1')) {
      state.documents = state.documents.filter((d) => d.id !== params[0]);
      return { rows: [], rowCount: 1 };
    }

    if (sql.startsWith('DELETE FROM pdfs WHERE id = $1')) {
      state.pdfs = state.pdfs.filter((p) => p.id !== params[0]);
      return { rows: [], rowCount: 1 };
    }

    throw new Error(`Unhandled mock SQL query: ${sql}`);
  }

  function filterDocsInMemory(docs, sql, params) {
    let result = [...docs];
    if (sql.includes('d.is_published = TRUE')) {
      result = result.filter((d) => d.is_published);
    }

    const wherePart = sql.split('WHERE ')[1] || '';
    const clauses = wherePart.split(' ORDER BY ')[0].split(' LIMIT ')[0];

    const getParam = (token) => {
      const match = token.match(/\$(\d+)/);
      return match ? params[Number(match[1]) - 1] : undefined;
    };

    const resTypeMatch = clauses.match(/d\.resource_type = (\$\d+)/);
    if (resTypeMatch) {
      const val = getParam(resTypeMatch[1]);
      result = result.filter((d) => d.resource_type === val);
    }

    const statusMatch = clauses.match(/d\.status = (\$\d+)/);
    if (statusMatch) {
      const val = getParam(statusMatch[1]);
      result = result.filter((d) => d.status === val);
    }

    const branchMatch = clauses.match(/d\.branch = (\$\d+)/);
    if (branchMatch) {
      const val = getParam(branchMatch[1]);
      result = result.filter((d) => d.branch === val);
    }

    const semBetweenMatch = clauses.match(/d\.semester BETWEEN (\$\d+) AND (\$\d+)/);
    if (semBetweenMatch) {
      const minS = getParam(semBetweenMatch[1]);
      const maxS = getParam(semBetweenMatch[2]);
      result = result.filter((d) => d.semester >= minS && d.semester <= maxS);
    }

    const docTypeMatch = clauses.match(/LOWER\(d\.document_type\) = LOWER\((\$\d+)\)/);
    if (docTypeMatch) {
      const val = String(getParam(docTypeMatch[1])).toLowerCase();
      result = result.filter((d) => String(d.document_type || '').toLowerCase() === val);
    }

    const kwMatches = [...clauses.matchAll(/d\.title ILIKE (\$\d+)/g)];
    for (const m of kwMatches) {
      const kw = String(getParam(m[1])).replace(/%/g, '').toLowerCase();
      result = result.filter((d) => {
        const blob = `${d.title} ${d.subject} ${d.subject_code} ${d.description} ${d.branch} ${d.academic_year} ${d.document_type} ${d.regulation} ${(d.tags || []).join(' ')}`.toLowerCase();
        return blob.includes(kw);
      });
    }

    return result;
  }

  return {
    get state() {
      return state;
    },
    setFailNextDocumentInsert(val) {
      failNextDocumentInsert = val;
    },
    pool: {
      query: executeQuery,
      connect: async () => ({
        query: executeQuery,
        release: () => {},
      }),
    },
  };
}

describe('GetNote Backend REST API Suite (PostgreSQL BYTEA Storage)', () => {
  let server;
  let baseUrl;
  let db;
  let studentToken;
  let secondStudentToken;
  let adminToken;
  let publishedPaperId;
  let legacyMissingBinaryId;
  let uploadedPaperId;
  let uploadedNotesId;
  const samplePdfBytes = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');

  before(async () => {
    db = createInMemoryDb();
    setPool(db.pool);
    clearRevokedTokensForTest();

    const adminId = '11111111-1111-4111-8111-111111111199';
    const adminHash = await bcrypt.hash('1985-01-10', 10);
    db.state.users.push({
      id: adminId,
      register_number: 'ADMIN001',
      date_of_birth_hash: adminHash,
      branch: 'IT',
      full_name: 'Dr. Kavitha Rao',
      email: 'kavitha.rao@college.edu',
      role: 'admin',
      saved_document_ids: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    const pdf1 = {
      id: '22222222-2222-4222-8222-222222222201',
      file_name: 'R22_3rdYear_IT_Automata_Mid1_Oct2025.pdf',
      original_name: 'R22_3rdYear_IT_Automata_Mid1_Oct2025.pdf',
      file_size: samplePdfBytes.length,
      file_type: 'application/pdf',
      mime_type: 'application/pdf',
      pdf_data: samplePdfBytes,
      uploaded_by: adminId,
    };
    // Simulate a legacy unmigrated row whose pdf_data is NULL
    const pdf2 = {
      id: '22222222-2222-4222-8222-222222222202',
      file_name: 'R22_2ndYear_CSE_DSA_Notes.pdf',
      original_name: 'R22_2ndYear_CSE_DSA_Notes.pdf',
      file_size: 2048000,
      file_type: 'application/pdf',
      mime_type: 'application/pdf',
      pdf_data: null,
      uploaded_by: adminId,
    };
    db.state.pdfs.push(pdf1, pdf2);

    publishedPaperId = '33333333-3333-4333-8333-333333333301';
    legacyMissingBinaryId = '33333333-3333-4333-8333-333333333302';
    db.state.documents.push(
      {
        id: publishedPaperId,
        title: 'Automata & Compiler Design — Mid 1 (Set A)',
        description: 'Finite automata and CFG mid 1 paper',
        subject: 'Automata & Compiler Design',
        subject_code: 'IT501PC',
        branch: 'IT',
        semester: 5,
        academic_year: '2025',
        resource_type: 'paper',
        document_type: 'Mid 1',
        regulation: 'R22',
        exam_month: 'Oct 2025',
        pages: 2,
        tags: ['automata', 'mid 1', 'it'],
        pdf_id: pdf1.id,
        uploaded_by: adminId,
        is_published: true,
        status: 'approved',
        rejection_reason: null,
        view_count: 10,
        download_count: 5,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: legacyMissingBinaryId,
        title: 'Data Structures & Algorithms — Unit Summary',
        description: 'Trees, graphs, and dynamic programming',
        subject: 'Data Structures & Algorithms',
        subject_code: 'CS301PC',
        branch: 'CSE',
        semester: 3,
        academic_year: '2025',
        resource_type: 'notes',
        document_type: 'Unit Summary',
        regulation: 'R22',
        exam_month: 'Aug 2025',
        pages: 48,
        tags: ['dsa', 'notes', 'cse'],
        pdf_id: pdf2.id,
        uploaded_by: adminId,
        is_published: true,
        status: 'approved',
        rejection_reason: null,
        view_count: 20,
        download_count: 12,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    );

    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('registers a student, hashes DOB, forces student role, and prevents duplicates', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Aarav Sharma',
        registerNumber: '22b81a1201',
        dateOfBirth: '2004-05-15',
        branch: 'it',
        email: 'aarav@college.edu',
        role: 'admin',
      }),
    });

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.user.registerNumber, '22B81A1201');
    assert.equal(body.data.user.branch, 'IT');
    assert.equal(body.data.user.role, 'student');
    assert.equal(body.data.user.date_of_birth_hash, undefined);
    assert.ok(body.data.token);

    const dupRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Aarav Duplicate',
        registerNumber: '22B81A1201',
        dateOfBirth: '2004-05-15',
        branch: 'IT',
      }),
    });
    assert.equal(dupRes.status, 409);
  });

  it('authenticates student using Registration Number + DOB + Branch and rejects invalid credentials', async () => {
    const badRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        registerNumber: '22B81A1201',
        dateOfBirth: '2004-05-16',
        branch: 'IT',
      }),
    });
    assert.equal(badRes.status, 401);

    const goodRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        registerNumber: '22B81A1201',
        dateOfBirth: '2004-05-15',
        branch: 'IT',
      }),
    });
    assert.equal(goodRes.status, 200);
    const body = await goodRes.json();
    studentToken = body.data.token;
    assert.ok(studentToken);
  });

  it('enforces JWT authentication and supports token revocation on logout', async () => {
    const unauth = await fetch(`${baseUrl}/api/documents`);
    assert.equal(unauth.status, 401);

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        registerNumber: '22B81A1201',
        dateOfBirth: '2004-05-15',
        branch: 'IT',
      }),
    });
    const { data } = await loginRes.json();
    const tempToken = data.token;

    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tempToken}` },
    });
    assert.equal(logoutRes.status, 200);

    const afterLogout = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${tempToken}` },
    });
    assert.equal(afterLogout.status, 401);
  });

  it('searches published documents without exposing BYTEA binary data', async () => {
    const searchRes = await fetch(
      `${baseUrl}/api/documents/search?q=${encodeURIComponent('3rd year IT mid 1 automata')}`,
      { headers: { Authorization: `Bearer ${studentToken}` } },
    );
    assert.equal(searchRes.status, 200);
    const searchBody = await searchRes.json();
    assert.equal(searchBody.data.documents.length, 1);
    assert.equal(searchBody.data.documents[0].id, publishedPaperId);
    assert.equal(searchBody.data.documents[0].pdfData, undefined);
    assert.equal(searchBody.data.documents[0].pdf_data, undefined);
    assert.equal(searchBody.data.counts.papers, 1);
    assert.equal(searchBody.data.counts.notes, 1);

    const papersRes = await fetch(`${baseUrl}/api/documents/papers`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const papersBody = await papersRes.json();
    assert.equal(papersBody.data.documents.length, 1);
    assert.equal(papersBody.data.documents[0].resourceType, 'paper');

    const notesRes = await fetch(`${baseUrl}/api/documents/notes`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const notesBody = await notesRes.json();
    assert.equal(notesBody.data.documents.length, 1);
    assert.equal(notesBody.data.documents[0].resourceType, 'notes');
  });

  it('rejects spoofed/oversized PDFs, rolls back failed transactions, and immediately publishes valid uploads in PostgreSQL BYTEA', async () => {
    // 1. Spoofed PDF signature
    const spoofForm = new FormData();
    spoofForm.append(
      'file',
      new Blob(['NOT A REAL PDF FILE'], { type: 'application/pdf' }),
      'fake.pdf',
    );
    spoofForm.append('subject', 'Operating Systems');
    spoofForm.append('branch', 'CSE');
    spoofForm.append('resourceType', 'paper');

    const spoofRes = await fetch(`${baseUrl}/api/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: spoofForm,
    });
    assert.equal(spoofRes.status, 400);

    // 2. Oversized PDF (> 1 MB configured for test)
    const oversizedBuf = Buffer.concat([
      Buffer.from('%PDF-1.4\n'),
      Buffer.alloc(1024 * 1024 + 512, 65),
    ]);
    const bigForm = new FormData();
    bigForm.append('file', new Blob([oversizedBuf], { type: 'application/pdf' }), 'huge.pdf');
    bigForm.append('subject', 'Operating Systems');
    bigForm.append('branch', 'CSE');
    bigForm.append('resourceType', 'paper');
    const bigRes = await fetch(`${baseUrl}/api/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: bigForm,
    });
    assert.equal(bigRes.status, 400);

    // 3. Simulated DB failure rolls back pdfs insert (no orphan pdf rows)
    const pdfCountBefore = db.state.pdfs.length;
    db.setFailNextDocumentInsert(true);
    const failForm = new FormData();
    failForm.append(
      'file',
      new Blob([samplePdfBytes], { type: 'application/pdf' }),
      'rollback_test.pdf',
    );
    failForm.append('subject', 'Operating Systems');
    failForm.append('branch', 'CSE');
    failForm.append('resourceType', 'paper');
    const failRes = await fetch(`${baseUrl}/api/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: failForm,
    });
    assert.equal(failRes.status, 500);
    assert.equal(db.state.pdfs.length, pdfCountBefore);

    // 4. Valid Paper upload stores BYTEA directly in PostgreSQL and publishes immediately
    const paperForm = new FormData();
    paperForm.append(
      'file',
      new Blob([samplePdfBytes], { type: 'application/pdf' }),
      'os_mid2.pdf',
    );
    paperForm.append('subject', 'Operating Systems');
    paperForm.append('subjectCode', 'CS501PC');
    paperForm.append('branch', 'CSE');
    paperForm.append('semester', '5');
    paperForm.append('resourceType', 'paper');
    paperForm.append('documentType', 'Mid 2');
    paperForm.append('academicYear', '2025');

    const paperRes = await fetch(`${baseUrl}/api/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: paperForm,
    });
    assert.equal(paperRes.status, 201);
    const paperBody = await paperRes.json();
    uploadedPaperId = paperBody.data.document.id;
    assert.equal(paperBody.data.document.isPublished, true);
    assert.equal(paperBody.data.document.status, 'approved');

    const storedPdf = db.state.pdfs.find((p) => p.id === paperBody.data.document.pdfId);
    assert.ok(Buffer.isBuffer(storedPdf.pdf_data));
    assert.equal(Buffer.compare(storedPdf.pdf_data, samplePdfBytes), 0);
    assert.equal(storedPdf.file_type, 'application/pdf');

    // 5. Valid Notes upload publishes immediately too
    const notesForm = new FormData();
    notesForm.append(
      'file',
      new Blob([samplePdfBytes], { type: 'application/pdf' }),
      'os_unit_notes.pdf',
    );
    notesForm.append('subject', 'Operating Systems');
    notesForm.append('subjectCode', 'CS501PC');
    notesForm.append('branch', 'CSE');
    notesForm.append('semester', '5');
    notesForm.append('resourceType', 'notes');
    notesForm.append('documentType', 'Lecture Notes');
    notesForm.append('academicYear', '2025');

    const notesRes = await fetch(`${baseUrl}/api/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: notesForm,
    });
    assert.equal(notesRes.status, 201);
    const notesBody = await notesRes.json();
    uploadedNotesId = notesBody.data.document.id;
    assert.equal(notesBody.data.document.isPublished, true);
    assert.equal(notesBody.data.document.status, 'approved');

    // 6. Register a second student and verify immediate availability across Search, Papers, Notes, Preview & Download
    const reg2Res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Priya Nair',
        registerNumber: '22B81A0502',
        dateOfBirth: '2004-08-22',
        branch: 'CSE',
      }),
    });
    assert.equal(reg2Res.status, 201);
    secondStudentToken = (await reg2Res.json()).data.token;

    const searchBySecondUser = await fetch(
      `${baseUrl}/api/documents/search?q=${encodeURIComponent('Operating Systems CSE')}`,
      { headers: { Authorization: `Bearer ${secondStudentToken}` } },
    );
    assert.equal(searchBySecondUser.status, 200);
    const searchSecondBody = await searchBySecondUser.json();
    const foundIds = searchSecondBody.data.documents.map((d) => d.id);
    assert.ok(foundIds.includes(uploadedPaperId));
    assert.ok(foundIds.includes(uploadedNotesId));

    const papersRes = await fetch(`${baseUrl}/api/documents/papers?branch=CSE`, {
      headers: { Authorization: `Bearer ${secondStudentToken}` },
    });
    const papersIds = (await papersRes.json()).data.documents.map((d) => d.id);
    assert.ok(papersIds.includes(uploadedPaperId));
    assert.ok(!papersIds.includes(uploadedNotesId));

    const notesListRes = await fetch(`${baseUrl}/api/documents/notes?branch=CSE`, {
      headers: { Authorization: `Bearer ${secondStudentToken}` },
    });
    const notesIds = (await notesListRes.json()).data.documents.map((d) => d.id);
    assert.ok(notesIds.includes(uploadedNotesId));
    assert.ok(!notesIds.includes(uploadedPaperId));

    // Verify My Uploads shows student 1's uploads
    const myUploadsRes = await fetch(`${baseUrl}/api/upload/my-uploads`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(myUploadsRes.status, 200);
    assert.equal((await myUploadsRes.json()).data.documents.length, 2);

    // Admin endpoints remain restricted to admin role
    const adminAttempt = await fetch(`${baseUrl}/api/admin/documents`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(adminAttempt.status, 403);
  });

  it('handles saving/removing documents including newly uploaded PDFs', async () => {
    const saveUploaded = await fetch(`${baseUrl}/api/saved/${uploadedPaperId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${secondStudentToken}` },
    });
    assert.equal(saveUploaded.status, 200);
    const savedBody = await saveUploaded.json();
    assert.deepEqual(savedBody.data.savedDocumentIds, [uploadedPaperId]);

    const removeRes = await fetch(`${baseUrl}/api/saved/${uploadedPaperId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${secondStudentToken}` },
    });
    assert.equal(removeRes.status, 200);
    const removeBody = await removeRes.json();
    assert.deepEqual(removeBody.data.savedDocumentIds, []);
  });

  it('serves BYTEA PDFs for inline preview, HTTP Range requests, and attachment downloads', async () => {
    const previewRes = await fetch(`${baseUrl}/api/documents/${publishedPaperId}/preview`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(previewRes.status, 200);
    assert.equal(previewRes.headers.get('content-type'), 'application/pdf');
    assert.equal(previewRes.headers.get('accept-ranges'), 'bytes');
    assert.match(previewRes.headers.get('content-disposition'), /^inline;/);
    const previewBuf = Buffer.from(await previewRes.arrayBuffer());
    assert.equal(Buffer.compare(previewBuf, samplePdfBytes), 0);

    // HTTP Range request (206 Partial Content)
    const rangeRes = await fetch(`${baseUrl}/api/documents/${publishedPaperId}/preview`, {
      headers: {
        Authorization: `Bearer ${studentToken}`,
        Range: 'bytes=0-8',
      },
    });
    assert.equal(rangeRes.status, 206);
    assert.equal(
      rangeRes.headers.get('content-range'),
      `bytes 0-8/${samplePdfBytes.length}`,
    );
    const rangeBuf = Buffer.from(await rangeRes.arrayBuffer());
    assert.equal(rangeBuf.toString('ascii'), '%PDF-1.4\n');

    // Invalid Range returns 416
    const badRangeRes = await fetch(`${baseUrl}/api/documents/${publishedPaperId}/preview`, {
      headers: {
        Authorization: `Bearer ${studentToken}`,
        Range: 'bytes=999999-',
      },
    });
    assert.equal(badRangeRes.status, 416);

    // Attachment download increments download_count
    const downloadRes = await fetch(`${baseUrl}/api/documents/${publishedPaperId}/download`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(downloadRes.status, 200);
    assert.equal(downloadRes.headers.get('content-type'), 'application/pdf');
    assert.match(downloadRes.headers.get('content-disposition'), /^attachment;/);

    const docRecord = db.state.documents.find((d) => d.id === publishedPaperId);
    assert.equal(docRecord.download_count, 6);

    // Unmigrated row with NULL pdf_data returns 404 cleanly
    const missingRes = await fetch(`${baseUrl}/api/documents/${legacyMissingBinaryId}/download`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(missingRes.status, 404);
  });

  it('allows profile updates on permitted fields and admin listing/deletion', async () => {
    const updateRes = await fetch(`${baseUrl}/api/users/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        fullName: 'Aarav S.',
        email: 'aarav.updated@college.edu',
        role: 'admin',
        branch: 'CSE',
      }),
    });
    assert.equal(updateRes.status, 200);
    const updateBody = await updateRes.json();
    assert.equal(updateBody.data.user.fullName, 'Aarav S.');
    assert.equal(updateBody.data.user.role, 'student');
    assert.equal(updateBody.data.user.branch, 'IT');

    const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        registerNumber: 'ADMIN001',
        dateOfBirth: '1985-01-10',
        branch: 'IT',
      }),
    });
    const adminBody = await adminLogin.json();
    adminToken = adminBody.data.token;

    const allDocsRes = await fetch(`${baseUrl}/api/admin/documents`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(allDocsRes.status, 200);
    const allDocsBody = await allDocsRes.json();
    assert.ok(allDocsBody.data.documents.length >= 4);

    const pdfCountBeforeDelete = db.state.pdfs.length;
    const deleteRes = await fetch(`${baseUrl}/api/admin/documents/${uploadedPaperId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(deleteRes.status, 200);
    assert.equal(db.state.pdfs.length, pdfCountBeforeDelete - 1);
  });
});
