import { pool } from '../db/index.js';

const alertSubscribers = new Set();

export function subscribeAlerts(fn) { alertSubscribers.add(fn); }
export function unsubscribeAlerts(fn) { alertSubscribers.delete(fn); }

function broadcastAlert(alert) {
  const msg = JSON.stringify({ type: 'alert', data: alert });
  alertSubscribers.forEach(fn => fn(msg));
}

export async function checkAlerts(symbol, price) {
  try {
    const { rows } = await pool.query(
      `SELECT * FROM price_alerts WHERE symbol=$1 AND triggered=false`,
      [symbol]
    );
    for (const alert of rows) {
      const hit =
        (alert.condition === 'above' && price >= parseFloat(alert.price)) ||
        (alert.condition === 'below' && price <= parseFloat(alert.price));

      if (hit) {
        await pool.query(
          `UPDATE price_alerts SET triggered=true, triggered_at=now() WHERE id=$1`,
          [alert.id]
        );
        broadcastAlert({
          id: alert.id,
          symbol,
          condition: alert.condition,
          targetPrice: parseFloat(alert.price),
          currentPrice: price,
          message: `${symbol} is ${alert.condition} $${alert.price} (now $${price.toFixed(4)})`,
          triggeredAt: new Date().toISOString(),
        });
      }
    }
  } catch {}
}

export async function createAlert(symbol, condition, price) {
  const { rows } = await pool.query(
    `INSERT INTO price_alerts (symbol, condition, price) VALUES ($1,$2,$3) RETURNING *`,
    [symbol.toUpperCase(), condition, price]
  );
  return rows[0];
}

export async function getAlerts() {
  const { rows } = await pool.query(
    `SELECT * FROM price_alerts ORDER BY created_at DESC LIMIT 50`
  );
  return rows;
}

export async function deleteAlert(id) {
  await pool.query(`DELETE FROM price_alerts WHERE id=$1`, [id]);
}
