-- =============================================================================
-- GetNote - PostgreSQL Schema Definition (Step 2)
-- =============================================================================
-- Run this file AFTER connecting to the `getnote` database:
--   psql -U postgres -d getnote -f backend/database/schema.sql
-- =============================================================================

-- Required Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Shared trigger function to automatically keep updated_at current
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- Table 1: users
-- =============================================================================
CREATE TABLE IF NOT EXISTS users (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    register_number    VARCHAR(50) NOT NULL UNIQUE,
    date_of_birth_hash VARCHAR(255) NOT NULL,
    branch             VARCHAR(100) NOT NULL,
    full_name          VARCHAR(150) NOT NULL,
    email              VARCHAR(150) UNIQUE,
    role               VARCHAR(20) NOT NULL DEFAULT 'student',
    saved_document_ids UUID[] NOT NULL DEFAULT '{}'::UUID[],
    created_at         TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_users_role CHECK (role IN ('student', 'admin')),
    CONSTRAINT chk_users_register_normalized CHECK (register_number = UPPER(TRIM(register_number)) AND char_length(register_number) >= 3),
    CONSTRAINT chk_users_branch_normalized CHECK (branch = UPPER(TRIM(branch)) AND char_length(branch) >= 2),
    CONSTRAINT chk_users_full_name_nonempty CHECK (char_length(TRIM(full_name)) >= 2)
);

CREATE INDEX IF NOT EXISTS idx_users_register_branch
    ON users (register_number, branch);

CREATE INDEX IF NOT EXISTS idx_users_role
    ON users (role);

CREATE INDEX IF NOT EXISTS idx_users_saved_document_ids
    ON users USING GIN (saved_document_ids);

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

-- =============================================================================
-- Table 2: pdfs
-- =============================================================================
CREATE TABLE IF NOT EXISTS pdfs (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_name     VARCHAR(255) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    file_url      TEXT,
    public_id     VARCHAR(255),
    file_size     BIGINT CHECK (file_size IS NULL OR file_size >= 0),
    file_type     VARCHAR(100) NOT NULL DEFAULT 'application/pdf',
    mime_type     VARCHAR(100) NOT NULL DEFAULT 'application/pdf',
    pdf_data      BYTEA,
    uploaded_by   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_pdfs_mime_type CHECK (mime_type = 'application/pdf'),
    CONSTRAINT chk_pdfs_file_type CHECK (file_type = 'application/pdf')
);

CREATE INDEX IF NOT EXISTS idx_pdfs_uploaded_by
    ON pdfs (uploaded_by);

CREATE INDEX IF NOT EXISTS idx_pdfs_public_id
    ON pdfs (public_id);

CREATE INDEX IF NOT EXISTS idx_pdfs_has_binary
    ON pdfs (id)
    WHERE pdf_data IS NOT NULL;

DROP TRIGGER IF EXISTS trg_pdfs_updated_at ON pdfs;
CREATE TRIGGER trg_pdfs_updated_at
    BEFORE UPDATE ON pdfs
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

-- =============================================================================
-- Table 3: documents
-- =============================================================================
CREATE TABLE IF NOT EXISTS documents (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title            VARCHAR(255) NOT NULL,
    description      TEXT,
    subject          VARCHAR(150) NOT NULL,
    subject_code     VARCHAR(50),
    branch           VARCHAR(100) NOT NULL,
    semester         INTEGER,
    academic_year    VARCHAR(50),
    resource_type    VARCHAR(20) NOT NULL,
    document_type    VARCHAR(100),
    regulation       VARCHAR(20) NOT NULL DEFAULT 'R22',
    exam_month       VARCHAR(50),
    pages            INTEGER NOT NULL DEFAULT 1,
    tags             TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
    pdf_id           UUID NOT NULL UNIQUE REFERENCES pdfs(id) ON DELETE CASCADE,
    uploaded_by      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    is_published     BOOLEAN NOT NULL DEFAULT TRUE,
    status           VARCHAR(20) NOT NULL DEFAULT 'approved',
    rejection_reason TEXT,
    view_count       INTEGER NOT NULL DEFAULT 0,
    download_count   INTEGER NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_documents_resource_type CHECK (resource_type IN ('paper', 'notes')),
    CONSTRAINT chk_documents_semester CHECK (semester IS NULL OR (semester BETWEEN 1 AND 8)),
    CONSTRAINT chk_documents_status CHECK (status IN ('pending', 'approved', 'rejected')),
    CONSTRAINT chk_documents_pages CHECK (pages >= 1),
    CONSTRAINT chk_documents_counts CHECK (view_count >= 0 AND download_count >= 0),
    CONSTRAINT chk_documents_branch_normalized CHECK (branch = UPPER(TRIM(branch)) AND char_length(branch) >= 2),
    CONSTRAINT chk_documents_published_status CHECK (
        (is_published = TRUE AND status = 'approved') OR is_published = FALSE
    )
);

CREATE INDEX IF NOT EXISTS idx_documents_published_type_created
    ON documents (is_published, resource_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_documents_branch
    ON documents (branch);

CREATE INDEX IF NOT EXISTS idx_documents_semester
    ON documents (semester);

CREATE INDEX IF NOT EXISTS idx_documents_academic_year
    ON documents (academic_year);

CREATE INDEX IF NOT EXISTS idx_documents_regulation
    ON documents (regulation);

CREATE INDEX IF NOT EXISTS idx_documents_document_type
    ON documents (document_type);

CREATE INDEX IF NOT EXISTS idx_documents_subject_code
    ON documents (subject_code);

CREATE INDEX IF NOT EXISTS idx_documents_uploaded_by
    ON documents (uploaded_by);

CREATE INDEX IF NOT EXISTS idx_documents_status
    ON documents (status);

CREATE INDEX IF NOT EXISTS idx_documents_tags_gin
    ON documents USING GIN (tags);

-- Trigram indexes for fast case-insensitive partial matching (ILIKE '%...%')
CREATE INDEX IF NOT EXISTS idx_documents_title_trgm
    ON documents USING GIN (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_documents_subject_trgm
    ON documents USING GIN (subject gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_documents_subject_code_trgm
    ON documents USING GIN (subject_code gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_documents_description_trgm
    ON documents USING GIN (description gin_trgm_ops);

-- Full-text search index across searchable document columns
CREATE INDEX IF NOT EXISTS idx_documents_fulltext_gin
    ON documents USING GIN (
        to_tsvector(
            'english',
            coalesce(title, '') || ' ' ||
            coalesce(subject, '') || ' ' ||
            coalesce(subject_code, '') || ' ' ||
            coalesce(branch, '') || ' ' ||
            coalesce(academic_year, '') || ' ' ||
            coalesce(document_type, '') || ' ' ||
            coalesce(regulation, '') || ' ' ||
            coalesce(description, '')
        )
    );

DROP TRIGGER IF EXISTS trg_documents_updated_at ON documents;
CREATE TRIGGER trg_documents_updated_at
    BEFORE UPDATE ON documents
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

