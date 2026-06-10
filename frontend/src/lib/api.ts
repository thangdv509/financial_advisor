const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export async function fetchTickers() {
  const r = await fetch(`${BASE}/api/market/tickers`);
  return r.json();
}

export async function fetchCandles(symbol: string, interval: string, limit = 200) {
  const r = await fetch(`${BASE}/api/market/candles?symbol=${symbol}&interval=${interval}&limit=${limit}`);
  return r.json();
}

export async function fetchMovers() {
  const r = await fetch(`${BASE}/api/market/movers`);
  return r.json();
}

export async function fetchNews(categories?: string) {
  const url = categories
    ? `${BASE}/api/news?categories=${categories}`
    : `${BASE}/api/news`;
  const r = await fetch(url, { next: { revalidate: 180 } });
  return r.json();
}

export async function fetchAlerts() {
  const r = await fetch(`${BASE}/api/market/alerts`);
  return r.json();
}

export async function createAlert(symbol: string, condition: string, price: number) {
  const r = await fetch(`${BASE}/api/market/alerts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ symbol, condition, price }),
  });
  return r.json();
}

export async function deleteAlert(id: number) {
  await fetch(`${BASE}/api/market/alerts/${id}`, { method: 'DELETE' });
}
