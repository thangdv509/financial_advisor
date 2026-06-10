'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import clsx from 'clsx';
import { TickerCard } from '@/components/TickerCard';
import { NewsFeed } from '@/components/NewsFeed';
import { AlertPanel } from '@/components/AlertPanel';
import { MarketOverview } from '@/components/MarketOverview';
import { useWebSocket } from '@/hooks/useWebSocket';
import { fetchTickers, fetchCandles, fetchNews, fetchAlerts } from '@/lib/api';
import type { Ticker, Candle, NewsItem, Alert, WsMessage } from '@/types';

const CandleChart = dynamic(() => import('@/components/CandleChart').then(m => ({ default: m.CandleChart })), { ssr: false });

const INTERVALS = ['1m', '5m', '15m', '1h'];

type Tab = 'chart' | 'news' | 'alerts';

export default function DashboardPage() {
  const [tickers, setTickers] = useState<Map<string, Ticker>>(new Map());
  const [selectedSymbol, setSelectedSymbol] = useState('BTCUSDT');
  const [selectedInterval, setSelectedInterval] = useState('1m');
  const [candles, setCandles] = useState<Candle[]>([]);
  const [liveCandle, setLiveCandle] = useState<Candle | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [triggeredAlerts, setTriggeredAlerts] = useState<Alert[]>([]);
  const [tab, setTab] = useState<Tab>('chart');
  const [clock, setClock] = useState('');
  const [connected, setConnected] = useState(false);
  const symbolRef = useRef(selectedSymbol);
  const intervalRef = useRef(selectedInterval);
  symbolRef.current = selectedSymbol;
  intervalRef.current = selectedInterval;

  const loadCandles = useCallback(async (sym: string, intv: string) => {
    const data = await fetchCandles(sym, intv, 200);
    if (Array.isArray(data)) setCandles(data);
  }, []);

  const loadAlerts = useCallback(async () => {
    const data = await fetchAlerts();
    if (Array.isArray(data)) setAlerts(data);
  }, []);

  // Clock — client only to avoid hydration mismatch
  useEffect(() => {
    setClock(new Date().toLocaleTimeString());
    const id = setInterval(() => setClock(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(id);
  }, []);

  // Initial data load
  useEffect(() => {
    fetchTickers().then((data: Ticker[]) => {
      if (Array.isArray(data)) {
        const m = new Map<string, Ticker>();
        data.forEach(t => m.set(t.symbol, t));
        setTickers(m);
      }
    });
    fetchNews().then(data => { if (Array.isArray(data)) setNews(data); });
    loadAlerts();
  }, [loadAlerts]);

  useEffect(() => {
    loadCandles(selectedSymbol, selectedInterval);
    setLiveCandle(null);
  }, [selectedSymbol, selectedInterval, loadCandles]);

  const handleWsMessage = useCallback((msg: WsMessage) => {
    if (msg.type === 'connected') {
      setConnected(true);
      return;
    }
    if (msg.type === 'ticker') {
      const t = msg.data as Ticker;
      setTickers(prev => new Map(prev).set(t.symbol, t));
    }
    if (msg.type === 'candle') {
      const c = msg.data as Candle & { symbol: string; interval: string; isClosed: boolean };
      if (c.symbol === symbolRef.current && c.interval === intervalRef.current) {
        setLiveCandle({ time: c.time, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume });
        if (c.isClosed) {
          setCandles(prev => {
            const next = [...prev, { time: c.time, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume }];
            return next.slice(-500);
          });
          setLiveCandle(null);
        }
      }
    }
    if (msg.type === 'alert') {
      setTriggeredAlerts(prev => [msg.data as Alert, ...prev].slice(0, 10));
      loadAlerts();
    }
  }, [loadAlerts]);

  useWebSocket(handleWsMessage);

  const tickerList = Array.from(tickers.values());
  const selectedTicker = tickers.get(selectedSymbol);

  const formatPrice = (p: number) =>
    p >= 1 ? p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : p.toFixed(6);

  return (
    <div className="h-screen bg-[#0d1117] flex flex-col overflow-hidden">

      {/* ── Header ── */}
      <header className="flex-none flex items-center justify-between px-5 h-11 border-b border-[#21262d] bg-[#161b22]">
        <div className="flex items-center gap-3">
          <span className="text-white font-bold tracking-tight">CryptoSignal</span>
          <span className={clsx(
            'text-xs px-2 py-0.5 rounded-full font-mono',
            connected ? 'bg-green-dim text-green-400' : 'bg-[#21262d] text-[#8b949e]'
          )}>
            {connected ? '● LIVE' : '○ connecting...'}
          </span>
        </div>
        <span className="text-[#8b949e] text-xs font-mono">{clock}</span>
      </header>

      {/* ── Body ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Left sidebar — scrollable ticker list */}
        <aside className="w-48 flex-none border-r border-[#21262d] flex flex-col overflow-hidden">
          <div className="px-3 pt-3 pb-1">
            <span className="text-[10px] text-[#8b949e] uppercase tracking-widest">Markets</span>
          </div>
          <div className="flex-1 overflow-y-auto px-2 pb-2 flex flex-col gap-1.5">
            {tickerList.map(t => (
              <TickerCard
                key={t.symbol}
                ticker={t}
                selected={t.symbol === selectedSymbol}
                onClick={() => setSelectedSymbol(t.symbol)}
              />
            ))}
            {tickerList.length === 0 && (
              <div className="text-[#8b949e] text-xs text-center py-6">Connecting...</div>
            )}
          </div>
        </aside>

        {/* Main panel */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden">

          {/* Symbol + interval bar */}
          <div className="flex-none flex items-center justify-between px-4 h-11 border-b border-[#21262d]">
            <div className="flex items-center gap-3">
              <span className="text-white font-bold">{selectedSymbol.replace('USDT', '/USDT')}</span>
              {selectedTicker && (
                <>
                  <span className="font-mono text-white text-lg">${formatPrice(selectedTicker.price)}</span>
                  <span className={clsx('text-sm font-mono', selectedTicker.change24h >= 0 ? 'text-green-400' : 'text-red-400')}>
                    {selectedTicker.change24h >= 0 ? '+' : ''}{selectedTicker.change24h.toFixed(2)}%
                  </span>
                  <span className="text-[#8b949e] text-xs hidden lg:block">
                    H: {formatPrice(selectedTicker.high24h)} · L: {formatPrice(selectedTicker.low24h)}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-1">
              {INTERVALS.map(iv => (
                <button
                  key={iv}
                  onClick={() => setSelectedInterval(iv)}
                  className={clsx(
                    'px-3 py-1 rounded-lg text-xs font-mono transition-colors',
                    iv === selectedInterval ? 'bg-[#58a6ff] text-white' : 'text-[#8b949e] hover:text-white hover:bg-[#21262d]'
                  )}
                >
                  {iv}
                </button>
              ))}
            </div>
          </div>

          {/* Tab bar */}
          <div className="flex-none flex border-b border-[#21262d] px-4">
            {(['chart', 'news', 'alerts'] as Tab[]).map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={clsx(
                  'px-4 py-2 text-sm capitalize transition-colors border-b-2 -mb-px',
                  tab === t ? 'text-white border-[#58a6ff]' : 'text-[#8b949e] border-transparent hover:text-[#e6edf3]'
                )}
              >
                {t === 'alerts' && triggeredAlerts.length > 0 && (
                  <span className="mr-1.5 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 inline-flex items-center justify-center">
                    {triggeredAlerts.length}
                  </span>
                )}
                {t}
              </button>
            ))}
          </div>

          {/* Tab content — fills remaining height, scrolls internally */}
          <div className="flex-1 overflow-hidden">
            {tab === 'chart' && (
              <div className="h-full p-3">
                {candles.length > 0
                  ? <CandleChart candles={candles} symbol={selectedSymbol} liveCandle={liveCandle} />
                  : <div className="flex items-center justify-center h-full text-[#8b949e]">Loading chart...</div>
                }
              </div>
            )}
            {tab === 'news' && (
              <div className="h-full overflow-y-auto">
                <NewsFeed news={news} />
              </div>
            )}
            {tab === 'alerts' && (
              <div className="h-full overflow-y-auto p-4">
                <AlertPanel alerts={alerts} triggeredAlerts={triggeredAlerts} onRefresh={loadAlerts} />
              </div>
            )}
          </div>
        </main>

        {/* Right sidebar — scrollable */}
        <aside className="w-56 flex-none border-l border-[#21262d] flex flex-col overflow-hidden">
          {/* 24h overview — fixed section */}
          <div className="flex-none px-4 pt-3 pb-2 border-b border-[#21262d]">
            <span className="text-[10px] text-[#8b949e] uppercase tracking-widest">24h Overview</span>
            <div className="mt-2">
              <MarketOverview tickers={tickerList} />
            </div>
          </div>

          {/* Latest news mini — scrollable */}
          <div className="flex-1 flex flex-col overflow-hidden px-4 pt-3">
            <span className="flex-none text-[10px] text-[#8b949e] uppercase tracking-widest mb-2">Latest News</span>
            <div className="flex-1 overflow-y-auto flex flex-col gap-3 pb-2">
              {news.slice(0, 10).map(item => (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#8b949e] hover:text-white transition-colors line-clamp-2 leading-relaxed"
                >
                  {item.title}
                </a>
              ))}
            </div>
          </div>
        </aside>

      </div>
    </div>
  );
}
