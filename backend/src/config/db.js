import pg from 'pg';

const { Pool } = pg;

let poolInstance = null;

export function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not configured.');
  }

  const useSsl = process.env.DB_SSL === 'true';

  return new Pool({
    connectionString,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });
}

export function getPool() {
  if (!poolInstance) {
    poolInstance = createPool();
    poolInstance.on('error', (err) => {
      console.error('Unexpected PostgreSQL pool error:', err.message);
    });
  }
  return poolInstance;
}


export function setPool(customPool) {
  poolInstance = customPool;
}

export async function query(text, params = []) {
  return getPool().query(text, params);
}

export async function getClient() {
  return getPool().connect();
}

export async function testConnection() {
  const result = await query('SELECT NOW() AS connected_at');
  return result.rows[0];
}

