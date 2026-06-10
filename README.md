# Crypto Dashboard

Realtime crypto dashboard: giá BTC/ETH/SOL/DOGE/BNB/XRP, biểu đồ nến, tin tức, alert giá.

## Stack
- **Backend**: Node.js + Express + WebSocket (port 4000)
- **Frontend**: Next.js 14 + TailwindCSS + TradingView Lightweight Charts (port 3000)
- **DB**: PostgreSQL (lưu candle + alert)
- **Data**: Binance WebSocket (free, không cần API key) + CryptoCompare News (free)

## Chạy Development

### Yêu cầu
- Node.js 20+
- Docker (cho PostgreSQL)

### Bước 1: Start DB
```bash
docker compose up postgres -d
```

### Bước 2: Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

### Bước 3: Frontend
```bash
cd frontend
npm install
npm run dev
```

Mở http://localhost:3000

## Chạy với Docker Compose
```bash
docker compose up --build
```

## Tính năng
- **Realtime ticker**: giá cập nhật liên tục qua Binance WebSocket
- **Candlestick chart**: nến 1m/5m/15m/1h với volume histogram
- **News feed**: tin tức crypto mới nhất từ CryptoCompare
- **Price alerts**: đặt alert khi giá vượt/xuống ngưỡng, nhận thông báo realtime
- **Market overview**: bảng tổng hợp 24h gainers/losers

## API Endpoints
```
GET  /api/market/tickers          - Tất cả giá hiện tại
GET  /api/market/ticker/:symbol   - Giá một symbol
GET  /api/market/candles?symbol=BTCUSDT&interval=1m
GET  /api/market/movers           - Top gainers/losers
GET  /api/market/alerts           - Danh sách alert
POST /api/market/alerts           - Tạo alert { symbol, condition, price }
DELETE /api/market/alerts/:id     - Xóa alert
GET  /api/news                    - Tin tức mới nhất
WS   ws://localhost:4000/ws       - Realtime stream
```
