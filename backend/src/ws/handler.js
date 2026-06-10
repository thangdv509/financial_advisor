import { WebSocketServer } from 'ws';
import { subscribe, unsubscribe } from '../collectors/binance.js';
import { subscribeAlerts, unsubscribeAlerts } from '../services/alerts.js';

export function setupWebSocket(server) {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', ws => {
    const sendFn = msg => {
      if (ws.readyState === ws.OPEN) ws.send(msg);
    };

    subscribe(sendFn);
    subscribeAlerts(sendFn);

    ws.send(JSON.stringify({ type: 'connected', data: { message: 'Connected to crypto stream' } }));

    ws.on('close', () => {
      unsubscribe(sendFn);
      unsubscribeAlerts(sendFn);
    });

    ws.on('error', () => {
      unsubscribe(sendFn);
      unsubscribeAlerts(sendFn);
    });
  });

  console.log('[WS] WebSocket server ready at /ws');
  return wss;
}
