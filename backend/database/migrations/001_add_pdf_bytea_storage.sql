-- =============================================================================
-- GetNote Migration 001: Direct PostgreSQL BYTEA PDF Storage
-- =============================================================================
-- Purpose:
--   Replaces external Cloudinary object storage with direct PostgreSQL BYTEA
--   binary storage on the existing `pdfs` table while preserving all existing
--   records, foreign keys, constraints, and indexes.
--
-- Safety:
--   - Does NOT drop or recreate any tables or columns.
--   - Uses idempotent IF NOT EXISTS / conditional DO blocks.
--   - Safe to run on an existing `getnote` database in pgAdmin or psql.
--
-- Execution (pgAdmin Query Tool):
--   1. Connect to the `getnote` database in pgAdmin.
--   2. Open Query Tool on `getnote`.
--   3. Open and execute this file (`001_add_pdf_bytea_storage.sql`).
--
-- Execution (psql terminal):
--   psql -U postgres -d getnote -f backend/database/migrations/001_add_pdf_bytea_storage.sql
-- =============================================================================

BEGIN;

-- 1. Add `file_type` column to store the validated MIME type (e.g., application/pdf)
ALTER TABLE pdfs
    ADD COLUMN IF NOT EXISTS file_type VARCHAR(100) NOT NULL DEFAULT 'application/pdf';

-- Backfill `file_type` from existing `mime_type` values if present
UPDATE pdfs
SET file_type = mime_type
WHERE mime_type IS NOT NULL
  AND file_type <> mime_type;

-- 2. Add `pdf_data` BYTEA column to hold actual PDF binary bytes directly in PostgreSQL
ALTER TABLE pdfs
    ADD COLUMN IF NOT EXISTS pdf_data BYTEA;

-- 3. Add `updated_at` timestamp column to track metadata/file updates
ALTER TABLE pdfs
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- 4. Allow `file_url` to be NULL for newly uploaded PostgreSQL-stored PDFs
--    (Existing legacy `file_url` values remain intact and untouched.)
ALTER TABLE pdfs
    ALTER COLUMN file_url DROP NOT NULL;

-- 5. Add check constraint ensuring `file_type` is strictly 'application/pdf'
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'chk_pdfs_file_type'
          AND conrelid = 'pdfs'::regclass
    ) THEN
        ALTER TABLE pdfs
            ADD CONSTRAINT chk_pdfs_file_type CHECK (file_type = 'application/pdf');
    END IF;
END
$$;

-- 6. Attach updated_at trigger using existing `set_updated_at()` function
DROP TRIGGER IF EXISTS trg_pdfs_updated_at ON pdfs;
CREATE TRIGGER trg_pdfs_updated_at
    BEFORE UPDATE ON pdfs
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

-- 7. Partial index to quickly identify PDFs with stored BYTEA binary data
CREATE INDEX IF NOT EXISTS idx_pdfs_has_binary
    ON pdfs (id)
    WHERE pdf_data IS NOT NULL;

COMMIT;
