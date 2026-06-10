export interface Ticker {
  symbol: string;
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
  volume24h: number;
  quoteVolume24h: number;
  updatedAt: number;
}

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface NewsItem {
  id: string;
  title: string;
  body: string;
  url: string;
  imageUrl: string;
  source: string;
  publishedAt: string;
  tags: string;
}

export interface Alert {
  id: number;
  symbol: string;
  condition: 'above' | 'below';
  price: string;
  triggered: boolean;
  created_at: string;
  triggered_at: string | null;
}

export interface WsMessage {
  type: 'ticker' | 'candle' | 'alert' | 'connected';
  data: unknown;
}
