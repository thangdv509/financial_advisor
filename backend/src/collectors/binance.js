import WebSocket from 'ws';
import { pool } from '../db/index.js';

const SYMBOLS = ['btcusdt', 'ethusdt', 'solusdt', 'dogeusdt', 'bnbusdt', 'xrpusdt'];
const INTERVALS = ['1m', '5m', '15m', '1h'];

// In-memory latest prices: { BTCUSDT: { price, change24h, high24h, low24h, volume24h } }
export const latestPrices = new Map();

// Subscribers for realtime push
const subscribers = new Set();

export function subscribe(fn) { subscribers.add(fn); }
export function unsubscribe(fn) { subscribers.delete(fn); }

function broadcast(type, data) {
  const msg = JSON.stringify({ type, data });
  subscribers.forEach(fn => fn(msg));
}

// --- Mini ticker stream (24h stats for all symbols) ---
function startMiniTickerStream() {
  const streams = SYMBOLS.map(s => `${s}@miniTicker`).join('/');
  const url = `wss://stream.binance.com:9443/stream?streams=${streams}`;
  const ws = new WebSocket(url);

  ws.on('message', raw => {
    try {
      const { data } = JSON.parse(raw);
      const symbol = data.s;
      latestPrices.set(symbol, {
        symbol,
        price: parseFloat(data.c),
        open24h: parseFloat(data.o),
        high24h: parseFloat(data.h),
        low24h: parseFloat(data.l),
        volume24h: parseFloat(data.v),
        quoteVolume24h: parseFloat(data.q),
        change24h: ((parseFloat(data.c) - parseFloat(data.o)) / parseFloat(data.o)) * 100,
        updatedAt: Date.now(),
      });
      broadcast('ticker', latestPrices.get(symbol));
    } catch {}
  });

  ws.on('close', () => setTimeout(startMiniTickerStream, 3000));
  ws.on('error', () => ws.terminate());
  console.log('[Binance] Mini ticker stream started');
}

// --- Kline stream for 1m candles ---
function startKlineStream() {
  const streams = SYMBOLS.map(s => `${s}@kline_1m`).join('/');
  const url = `wss://stream.binance.com:9443/stream?streams=${streams}`;
  const ws = new WebSocket(url);

  ws.on('message', async raw => {
    try {
      const { data } = JSON.parse(raw);
      const k = data.k;
      const candle = {
        symbol: data.s,
        interval: k.i,
        open: parseFloat(k.o),
        high: parseFloat(k.h),
        low: parseFloat(k.l),
        close: parseFloat(k.c),
        volume: parseFloat(k.v),
        time: k.t,           // ms timestamp — dùng cho frontend chart
        open_time: new Date(k.t),
        close_time: new Date(k.T),
        isClosed: k.x,
      };

      broadcast('candle', candle);

      if (candle.isClosed) {
        await pool.query(`
          INSERT INTO candles (symbol, interval, open, high, low, close, volume, open_time, close_time)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
          ON CONFLICT (symbol, interval, open_time) DO UPDATE
          SET high=EXCLUDED.high, low=EXCLUDED.low, close=EXCLUDED.close, volume=EXCLUDED.volume
        `, [candle.symbol, candle.interval, candle.open, candle.high, candle.low,
            candle.close, candle.volume, candle.open_time, candle.close_time]);
      }
    } catch {}
  });

  ws.on('close', () => setTimeout(startKlineStream, 3000));
  ws.on('error', () => ws.terminate());
  console.log('[Binance] Kline stream started');
}

// Fetch historical candles from REST on startup
export async function fetchHistoricalCandles(symbol, interval = '1m', limit = 200) {
  const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data.map(k => ({
    symbol,
    interval,
    open: parseFloat(k[1]),
    high: parseFloat(k[2]),
    low: parseFloat(k[3]),
    close: parseFloat(k[4]),
    volume: parseFloat(k[5]),
    open_time: new Date(k[0]),
    close_time: new Date(k[6]),
  }));
}

export function startBinanceCollector() {
  startMiniTickerStream();
  startKlineStream();
}
