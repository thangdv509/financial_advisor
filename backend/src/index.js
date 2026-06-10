import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import { initDb } from './db/index.js';
import { startBinanceCollector, latestPrices } from './collectors/binance.js';
import { checkAlerts } from './services/alerts.js';
import { setupWebSocket } from './ws/handler.js';
import marketRoutes from './routes/market.js';
import newsRoutes from './routes/news.js';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/market', marketRoutes);
app.use('/api/news', newsRoutes);
app.get('/health', (_, res) => res.json({ ok: true }));

const server = http.createServer(app);
setupWebSocket(server);

const PORT = process.env.PORT || 4000;

async function main() {
  await initDb();
  startBinanceCollector();

  // Check price alerts on every ticker update
  const { subscribe } = await import('./collectors/binance.js');
  subscribe(msg => {
    try {
      const { type, data } = JSON.parse(msg);
      if (type === 'ticker') checkAlerts(data.symbol, data.price);
    } catch {}
  });

  server.listen(PORT, () => {
    console.log(`[Server] Running on http://localhost:${PORT}`);
  });
}

main().catch(e => { console.error(e); process.exit(1); });
