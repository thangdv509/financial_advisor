'use client';
import clsx from 'clsx';
import type { Ticker } from '@/types';

interface Props { tickers: Ticker[] }

const SYMBOL_LABELS: Record<string, string> = {
  BTCUSDT: 'BTC', ETHUSDT: 'ETH', SOLUSDT: 'SOL',
  DOGEUSDT: 'DOGE', BNBUSDT: 'BNB', XRPUSDT: 'XRP',
};

export function MarketOverview({ tickers }: Props) {
  const sorted = [...tickers].sort((a, b) => b.change24h - a.change24h);

  return (
    <div className="flex flex-col gap-1">
      {sorted.map(t => {
        const isUp = t.change24h >= 0;
        const label = SYMBOL_LABELS[t.symbol] || t.symbol;
        const pct = Math.min(Math.abs(t.change24h), 10) / 10 * 100;
        const price = t.price >= 1
          ? t.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
          : t.price.toFixed(6);

        return (
          <div key={t.symbol} className="flex items-center gap-2 px-1 py-1.5">
            <span className="w-10 text-xs font-medium text-[#e6edf3]">{label}</span>
            <div className="flex-1 h-1.5 bg-[#21262d] rounded-full overflow-hidden">
              <div
                className={clsx('h-full rounded-full transition-all duration-500', isUp ? 'bg-green-500' : 'bg-red-500')}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="w-24 text-right font-mono text-xs text-white">${price}</span>
            <span className={clsx('w-14 text-right text-xs font-mono', isUp ? 'text-green-400' : 'text-red-400')}>
              {isUp ? '+' : ''}{t.change24h.toFixed(2)}%
            </span>
          </div>
        );
      })}
    </div>
  );
}
