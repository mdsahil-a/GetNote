import 'dotenv/config';
import createApp from './app.js';
import { testConnection } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await testConnection();
    console.log('PostgreSQL connection verified.');
  } catch (err) {
    console.error('PostgreSQL connection failed:', err.message);
    console.error(
      'Ensure PostgreSQL is running, database `getnote` exists, and DATABASE_URL in .env is valid.',
    );
    process.exit(1);
  }

  console.log('PDF storage mode: PostgreSQL BYTEA.');

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
  });
}

startServer();
