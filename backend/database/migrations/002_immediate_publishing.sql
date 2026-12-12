-- =============================================================================
-- GetNote Migration 002: Immediate PDF Publishing (Remove Admin Approval)
-- =============================================================================
-- Purpose:
--   Transitions GetNote to an open educational resource workflow where newly
--   uploaded PDFs are immediately published (`is_published = TRUE`,
--   `status = 'approved'`) without requiring administrator approval.
--
-- Safety:
--   - Preserves all existing tables, records, foreign keys, constraints, and indexes.
--   - Does NOT drop or recreate any tables or columns.
--   - Safe to execute on an existing `getnote` database in pgAdmin or psql.
--
-- Execution (pgAdmin Query Tool):
--   1. Connect to the `getnote` database in pgAdmin.
--   2. Open Tools -> Query Tool on `getnote`.
--   3. Open and execute this file (`002_immediate_publishing.sql`).
--
-- Execution (psql terminal):
--   psql -U postgres -d getnote -f backend/database/migrations/002_immediate_publishing.sql
-- =============================================================================

BEGIN;

-- 1. Set defaults on `documents` so any new insert without explicit flags is published
ALTER TABLE documents
    ALTER COLUMN is_published SET DEFAULT TRUE;

ALTER TABLE documents
    ALTER COLUMN status SET DEFAULT 'approved';

-- 2. Publish any existing pending documents so they become immediately searchable
UPDATE documents
SET is_published = TRUE,
    status = 'approved',
    rejection_reason = NULL
WHERE status = 'pending'
  AND is_published = FALSE;

COMMIT;
