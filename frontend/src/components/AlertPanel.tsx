'use client';
import { useState } from 'react';
import clsx from 'clsx';
import { createAlert, deleteAlert } from '@/lib/api';
import type { Alert } from '@/types';

const SYMBOLS = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'DOGEUSDT', 'BNBUSDT', 'XRPUSDT'];

interface Props {
  alerts: Alert[];
  triggeredAlerts: Alert[];
  onRefresh: () => void;
}

export function AlertPanel({ alerts, triggeredAlerts, onRefresh }: Props) {
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [condition, setCondition] = useState<'above' | 'below'>('above');
  const [price, setPrice] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!price) return;
    setSaving(true);
    await createAlert(symbol, condition, parseFloat(price));
    setPrice('');
    setSaving(false);
    onRefresh();
  }

  async function handleDelete(id: number) {
    await deleteAlert(id);
    onRefresh();
  }

  const activeAlerts = alerts.filter(a => !a.triggered);

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Triggered notifications */}
      {triggeredAlerts.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-xs text-[#8b949e] uppercase tracking-wider">Triggered</span>
          {triggeredAlerts.map(a => (
            <div key={a.id} className="flex items-center justify-between bg-yellow-900/20 border border-yellow-600/30 rounded-lg px-3 py-2 text-sm">
              <span className="text-yellow-400 font-mono">
                {a.symbol} {a.condition} ${parseFloat(a.price).toLocaleString()}
              </span>
              <span className="text-xs text-[#8b949e]">Triggered</span>
            </div>
          ))}
        </div>
      )}

      {/* Create alert form */}
      <form onSubmit={handleCreate} className="flex flex-col gap-3 bg-[#0d1117] border border-[#21262d] rounded-xl p-4">
        <span className="text-sm font-medium text-[#e6edf3]">New Price Alert</span>
        <div className="flex gap-2">
          <select
            value={symbol}
            onChange={e => setSymbol(e.target.value)}
            className="flex-1 bg-[#161b22] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#58a6ff]"
          >
            {SYMBOLS.map(s => <option key={s} value={s}>{s.replace('USDT', '')}</option>)}
          </select>
          <select
            value={condition}
            onChange={e => setCondition(e.target.value as 'above' | 'below')}
            className="bg-[#161b22] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#58a6ff]"
          >
            <option value="above">Above</option>
            <option value="below">Below</option>
          </select>
        </div>
        <input
          type="number"
          step="any"
          placeholder="Target price (USD)"
          value={price}
          onChange={e => setPrice(e.target.value)}
          className="w-full bg-[#161b22] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-white placeholder-[#8b949e] focus:outline-none focus:border-[#58a6ff]"
        />
        <button
          type="submit"
          disabled={saving || !price}
          className="w-full bg-[#238636] hover:bg-[#2ea043] disabled:opacity-50 text-white rounded-lg py-2 text-sm font-medium transition-colors"
        >
          {saving ? 'Setting...' : 'Set Alert'}
        </button>
      </form>

      {/* Active alerts list */}
      {activeAlerts.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-xs text-[#8b949e] uppercase tracking-wider">Active ({activeAlerts.length})</span>
          {activeAlerts.map(a => (
            <div key={a.id} className="flex items-center justify-between bg-[#161b22] border border-[#21262d] rounded-lg px-3 py-2">
              <span className="text-sm font-mono">
                <span className="text-[#8b949e]">{a.symbol.replace('USDT', '')}</span>
                <span className={clsx('mx-1', a.condition === 'above' ? 'text-green-400' : 'text-red-400')}>
                  {a.condition}
                </span>
                <span className="text-white">${parseFloat(a.price).toLocaleString()}</span>
              </span>
              <button
                onClick={() => handleDelete(a.id)}
                className="text-[#8b949e] hover:text-red-400 text-xs px-2 py-1 rounded transition-colors"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {activeAlerts.length === 0 && triggeredAlerts.length === 0 && (
        <p className="text-[#8b949e] text-sm text-center py-4">No active alerts</p>
      )}
    </div>
  );
}
