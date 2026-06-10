'use client';
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import type { Ticker } from '@/types';

const SYMBOL_LABELS: Record<string, string> = {
  BTCUSDT: 'BTC', ETHUSDT: 'ETH', SOLUSDT: 'SOL',
  DOGEUSDT: 'DOGE', BNBUSDT: 'BNB', XRPUSDT: 'XRP',
};

const SYMBOL_COLORS: Record<string, string> = {
  BTCUSDT: '#f7931a', ETHUSDT: '#627eea', SOLUSDT: '#9945ff',
  DOGEUSDT: '#c2a633', BNBUSDT: '#f3ba2f', XRPUSDT: '#346aa9',
};

interface Props {
  ticker: Ticker;
  selected: boolean;
  onClick: () => void;
}

export function TickerCard({ ticker, selected, onClick }: Props) {
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);
  const prev = useState(ticker.price)[0];

  useEffect(() => {
    if (ticker.price !== prev) {
      setFlash(ticker.price > prev ? 'up' : 'down');
      const t = setTimeout(() => setFlash(null), 600);
      return () => clearTimeout(t);
    }
  }, [ticker.price]);

  const isUp = ticker.change24h >= 0;
  const label = SYMBOL_LABELS[ticker.symbol] || ticker.symbol;
  const color = SYMBOL_COLORS[ticker.symbol] || '#58a6ff';
  const price = ticker.price >= 1 ? ticker.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ticker.price.toFixed(6);

  return (
    <button
      onClick={onClick}
      className={clsx(
        'relative flex flex-col gap-1 p-4 rounded-xl border transition-all duration-200 text-left w-full',
        selected
          ? 'border-[#58a6ff] bg-[#161b22]'
          : 'border-[#21262d] bg-[#161b22] hover:border-[#30363d]',
        flash === 'up' && 'ring-1 ring-green-500/40',
        flash === 'down' && 'ring-1 ring-red-500/40',
      )}
    >
      <div className="flex items-center justify-between">
        <span className="font-bold text-base" style={{ color }}>{label}</span>
        <span className={clsx('text-xs font-mono px-2 py-0.5 rounded-full', isUp ? 'bg-green-dim text-green-400' : 'bg-red-dim text-red-400')}>
          {isUp ? '+' : ''}{ticker.change24h.toFixed(2)}%
        </span>
      </div>
      <span className="font-mono text-white text-lg font-semibold">${price}</span>
      <div className="flex justify-between text-xs text-[#8b949e] mt-1">
        <span>Vol: {(ticker.volume24h / 1e6).toFixed(0)}M</span>
        <span>H: {ticker.high24h.toLocaleString()}</span>
      </div>
    </button>
  );
}
