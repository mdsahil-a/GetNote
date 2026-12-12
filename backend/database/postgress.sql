-- =============================================================================
-- GetNote - PostgreSQL Database Initialization (Step 1)
-- =============================================================================
-- Purpose:
--   Creates the dedicated PostgreSQL database named `getnote`.
--   Database creation is intentionally separated from table creation (schema.sql)
--   and sample data insertion (seed.sql).
--
-- Execution Order:
--   1. Run this file (postgress.sql) while connected to the default `postgres` DB.
--   2. Connect to the newly created `getnote` database.
--   3. Run schema.sql to enable extensions and create tables, constraints & indexes.
--   4. Run seed.sql to insert sample testing data.
--
-- PostgreSQL Terminal (psql) Instructions:
--   psql -U postgres -f backend/database/postgress.sql
--   psql -U postgres -d getnote -f backend/database/schema.sql
--   psql -U postgres -d getnote -f backend/database/seed.sql
--
-- pgAdmin Instructions:
--   1. Open pgAdmin and connect to your PostgreSQL server.
--   2. Right-click the default `postgres` database -> Query Tool.
--   3. Open and execute `backend/database/postgress.sql`.
--   4. Refresh Databases in the left tree, right-click `getnote` -> Query Tool.
--   5. Open and execute `backend/database/schema.sql`.
--   6. Open and execute `backend/database/seed.sql`.
--
-- Required Extensions (enabled inside `getnote` by schema.sql):
--   - pgcrypto : provides gen_random_uuid() for UUID primary keys
--   - pg_trgm  : accelerates partial ILIKE search queries on titles/subjects
-- =============================================================================

CREATE DATABASE getnote
    WITH
    OWNER = postgres
    ENCODING = 'UTF8'
    LC_COLLATE = 'English_United States.1252'
    LC_CTYPE = 'English_United States.1252'
    TEMPLATE = template0;

-- Note for Linux/macOS environments:
-- If 'English_United States.1252' is unavailable on your OS, run instead:
--   CREATE DATABASE getnote WITH ENCODING 'UTF8';

-- After running this script, connect to `getnote` before running schema.sql:
--   \c getnote

