'use client';
import { useEffect, useRef } from 'react';
import type { Candle } from '@/types';

interface Props {
  candles: Candle[];
  symbol: string;
  liveCandle?: Candle | null;
}

export function CandleChart({ candles, symbol, liveCandle }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);
  const seriesRef = useRef<any>(null);
  const volumeRef = useRef<any>(null);

  useEffect(() => {
    if (!containerRef.current || typeof window === 'undefined') return;

    import('lightweight-charts').then(({ createChart, CrosshairMode }) => {
      if (chartRef.current) chartRef.current.remove();

      const chart = createChart(containerRef.current!, {
        layout: { background: { color: '#0d1117' }, textColor: '#8b949e' },
        grid: { vertLines: { color: '#21262d' }, horzLines: { color: '#21262d' } },
        crosshair: { mode: CrosshairMode.Normal },
        rightPriceScale: { borderColor: '#21262d' },
        timeScale: { borderColor: '#21262d', timeVisible: true, secondsVisible: false },
        width: containerRef.current!.clientWidth,
        height: containerRef.current!.clientHeight,
      });

      const candleSeries = chart.addCandlestickSeries({
        upColor: '#3fb950',
        downColor: '#f85149',
        borderUpColor: '#3fb950',
        borderDownColor: '#f85149',
        wickUpColor: '#3fb950',
        wickDownColor: '#f85149',
      });

      const volSeries = chart.addHistogramSeries({
        priceFormat: { type: 'volume' },
        priceScaleId: 'volume',
        color: '#21262d',
      });
      chart.priceScale('volume').applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });

      // Sort, convert to seconds, deduplicate by time (lightweight-charts requires strict asc + unique)
      const seen = new Set<number>();
      const sorted = [...candles]
        .map(c => ({ ...c, t: Math.floor(c.time / 1000) }))
        .filter(c => c.t > 0 && isFinite(c.open) && isFinite(c.close))
        .sort((a, b) => a.t - b.t)
        .filter(c => { if (seen.has(c.t)) return false; seen.add(c.t); return true; });

      const chartData = sorted.map(c => ({
        time: c.t as any,
        open: c.open, high: c.high, low: c.low, close: c.close,
      }));
      const volData = sorted.map(c => ({
        time: c.t as any,
        value: c.volume,
        color: c.close >= c.open ? '#1a3626' : '#3d1a1a',
      }));

      candleSeries.setData(chartData);
      volSeries.setData(volData);
      chart.timeScale().fitContent();

      chartRef.current = chart;
      seriesRef.current = candleSeries;
      volumeRef.current = volSeries;

      const ro = new ResizeObserver(() => {
        if (containerRef.current) {
          chart.applyOptions({ width: containerRef.current.clientWidth });
        }
      });
      ro.observe(containerRef.current!);

      return () => { ro.disconnect(); chart.remove(); };
    });
  }, [candles, symbol]);

  // Update live candle without re-rendering
  useEffect(() => {
    if (!liveCandle || !seriesRef.current) return;
    seriesRef.current.update({
      time: Math.floor(liveCandle.time / 1000) as any,
      open: liveCandle.open, high: liveCandle.high,
      low: liveCandle.low, close: liveCandle.close,
    });
    if (volumeRef.current) {
      volumeRef.current.update({
        time: Math.floor(liveCandle.time / 1000) as any,
        value: liveCandle.volume,
        color: liveCandle.close >= liveCandle.open ? '#1a3626' : '#3d1a1a',
      });
    }
  }, [liveCandle]);

  return <div ref={containerRef} className="w-full h-full" />;
}
