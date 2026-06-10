import { Router } from 'express';
import { pool } from '../db/index.js';
import { latestPrices, fetchHistoricalCandles } from '../collectors/binance.js';
import { createAlert, getAlerts, deleteAlert } from '../services/alerts.js';

const router = Router();

router.get('/tickers', (req, res) => {
  res.json(Array.from(latestPrices.values()));
});

router.get('/ticker/:symbol', (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  const data = latestPrices.get(symbol);
  if (!data) return res.status(404).json({ error: 'Symbol not found' });
  res.json(data);
});

router.get('/candles', async (req, res) => {
  const { symbol = 'BTCUSDT', interval = '1m', limit = 200 } = req.query;

  try {
    const { rows } = await pool.query(`
      SELECT open, high, low, close, volume,
             EXTRACT(EPOCH FROM open_time) * 1000 AS time
      FROM candles
      WHERE symbol=$1 AND interval=$2
      ORDER BY open_time DESC
      LIMIT $3
    `, [symbol.toUpperCase(), interval, parseInt(limit)]);

    if (rows.length < 10) {
      // Not enough stored data, fetch from Binance REST
      const candles = await fetchHistoricalCandles(symbol.toUpperCase(), interval, parseInt(limit));
      return res.json(candles.map(c => ({
        time: c.open_time.getTime(),
        open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume,
      })));
    }

    res.json(rows.reverse().map(r => ({
      time: parseInt(r.time),
      open: parseFloat(r.open),
      high: parseFloat(r.high),
      low: parseFloat(r.low),
      close: parseFloat(r.close),
      volume: parseFloat(r.volume),
    })));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/movers', (req, res) => {
  const all = Array.from(latestPrices.values());
  const sorted = [...all].sort((a, b) => b.change24h - a.change24h);
  res.json({ gainers: sorted.slice(0, 3), losers: sorted.slice(-3).reverse() });
});

// Alerts
router.get('/alerts', async (req, res) => {
  res.json(await getAlerts());
});

router.post('/alerts', async (req, res) => {
  const { symbol, condition, price } = req.body;
  if (!symbol || !condition || !price) return res.status(400).json({ error: 'Missing fields' });
  if (!['above', 'below'].includes(condition)) return res.status(400).json({ error: 'condition must be above|below' });
  const alert = await createAlert(symbol, condition, parseFloat(price));
  res.status(201).json(alert);
});

router.delete('/alerts/:id', async (req, res) => {
  await deleteAlert(req.params.id);
  res.json({ ok: true });
});

export default router;
