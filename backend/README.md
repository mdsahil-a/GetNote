# GetNote Backend API

Production-ready Node.js + Express + PostgreSQL REST backend for the **GetNote** educational resource platform, storing PDF binaries directly in PostgreSQL (`BYTEA`).

## 1. PostgreSQL Setup

### Fresh Database Setup
Run the three SQL scripts in exact order:

#### Using `psql` Terminal
```bash
# 1. Create the `getnote` database (while connected to default `postgres`)
psql -U postgres -f database/postgress.sql

# 2. Connect to `getnote` and create tables, constraints, triggers & indexes
psql -U postgres -d getnote -f database/schema.sql

# 3. Insert sample students, admin, PDFs (BYTEA), and documents
psql -U postgres -d getnote -f database/seed.sql
```

#### Migrating an Existing Database
If you already initialized `getnote` with an earlier schema, run the applicable migration file(s) in order:

**pgAdmin Query Tool:**
1. Connect to your PostgreSQL server and select the `getnote` database.
2. Open **Query Tool**.
3. Execute `backend/database/migrations/001_add_pdf_bytea_storage.sql` (if upgrading from Cloudinary).
4. Execute `backend/database/migrations/002_immediate_publishing.sql` (enables immediate publishing and publishes existing pending uploads).

**`psql` Terminal:**
```bash
psql -U postgres -d getnote -f database/migrations/001_add_pdf_bytea_storage.sql
psql -U postgres -d getnote -f database/migrations/002_immediate_publishing.sql
```

## 2. Environment Variables

Copy `.env.example` to `.env` inside `backend/`:
```bash
cp .env.example .env
```

Required variables:
- `PORT=5000`
- `NODE_ENV=development`
- `DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/getnote`
- `DB_SSL=false`
- `JWT_SECRET=<strong-random-64-char-secret>`
- `JWT_EXPIRES_IN=1d`
- `FRONTEND_URL=http://localhost:5173`
- `MAX_PDF_SIZE_MB=15`

In `GetNote/.env`, set:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

## 3. Running the Application

Start backend:
```bash
cd backend
npm install
npm run dev
```

Start frontend (in a separate terminal):
```bash
cd GetNote
npm install
npm run dev
```

## 4. Seeded Test Accounts

| Role | Registration Number | Date of Birth | Branch |
| --- | --- | --- | --- |
| Student | `22B81A1201` | `2004-05-15` | `IT` |
| Student | `22B81A0502` | `2004-08-22` | `CSE` |
| Student | `21B81A0410` | `2003-11-03` | `ECE` |
| Student | `22B81A5408` | `2004-02-19` | `AI & DS` |
| Admin | `ADMIN001` | `1985-01-10` | `IT` |
