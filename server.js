require('dotenv').config();

const { Pool } = require('pg');
const { createApp } = require('./src/app');

const production = process.env.NODE_ENV === 'production';
const sessionSecret = process.env.SESSION_SECRET;
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required. Set it in .env or the process environment.');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Render's internal Postgres endpoint uses a self-signed TLS certificate.
  ssl: production ? { rejectUnauthorized: false } : undefined
});

async function start() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGSERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS seller_offers (
      id BIGSERIAL PRIMARY KEY,
      seller_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      price TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL,
      contact_phone TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      reviewed_at TIMESTAMPTZ
    )
  `);
  await pool.query('CREATE INDEX IF NOT EXISTS seller_offers_status_created_idx ON seller_offers (status, created_at DESC)');
  await pool.query('CREATE INDEX IF NOT EXISTS seller_offers_seller_created_idx ON seller_offers (seller_id, created_at DESC)');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS client_orders (
      id BIGSERIAL PRIMARY KEY,
      client_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      items JSONB NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'confirmed', 'rejected')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      reviewed_at TIMESTAMPTZ
    )
  `);
  await pool.query('CREATE INDEX IF NOT EXISTS client_orders_status_created_idx ON client_orders (status, created_at DESC)');
  await pool.query('CREATE INDEX IF NOT EXISTS client_orders_client_created_idx ON client_orders (client_id, created_at DESC)');

  const app = createApp({ pool, sessionSecret, production });
  const port = Number(process.env.PORT) || 3000;
  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`AUDIVA listening on port ${port}`);
  });

  const shutdown = () => {
    server.close(async (error) => {
      if (error) {
        console.error('HTTP server shutdown failed', error);
        process.exitCode = 1;
      }
      try {
        await pool.end();
      } catch (poolError) {
        console.error('PostgreSQL pool shutdown failed', poolError);
        process.exitCode = 1;
      }
    });
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

start().catch(async (error) => {
  console.error('AUDIVA startup failed', { message: error.message, code: error.code });
  await pool.end();
  process.exitCode = 1;
});
