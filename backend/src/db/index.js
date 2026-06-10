import pg from 'pg';
const { Pool } = pg;

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS candles (
      id BIGSERIAL PRIMARY KEY,
      symbol VARCHAR(20) NOT NULL,
      interval VARCHAR(10) NOT NULL,
      open NUMERIC(30,10),
      high NUMERIC(30,10),
      low NUMERIC(30,10),
      close NUMERIC(30,10),
      volume NUMERIC(30,10),
      open_time TIMESTAMPTZ NOT NULL,
      close_time TIMESTAMPTZ NOT NULL,
      UNIQUE(symbol, interval, open_time)
    );

    CREATE TABLE IF NOT EXISTS price_alerts (
      id BIGSERIAL PRIMARY KEY,
      symbol VARCHAR(20) NOT NULL,
      condition VARCHAR(10) NOT NULL,
      price NUMERIC(30,10) NOT NULL,
      triggered BOOLEAN DEFAULT false,
      created_at TIMESTAMPTZ DEFAULT now(),
      triggered_at TIMESTAMPTZ
    );

    CREATE INDEX IF NOT EXISTS idx_candles_symbol_interval ON candles(symbol, interval, open_time DESC);
  `);
  console.log('[DB] Schema ready');
}
