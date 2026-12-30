export interface SyncAdapter {
  send(m: unknown): void;
  on(cb: (m: any) => void): void;
  close(): void;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Set VITE_WS_URL to a relay that forwards each message to the other sockets in ?room=CODE
export function connect(code: string): SyncAdapter {
  const url = import.meta.env.VITE_WS_URL;
  if (url) {
    const sep = url.includes('?') ? '&' : '?';
    const ws = new WebSocket(`${url}${sep}room=${encodeURIComponent(code)}`);
    const q: string[] = [];
    ws.onopen = () => q.splice(0).forEach((m) => ws.send(m));
    return {
      send: (m) => {
        const d = JSON.stringify(m);
        if (ws.readyState === WebSocket.OPEN) ws.send(d);
        else if (ws.readyState === WebSocket.CONNECTING) q.push(d);
      },
      on: (cb) => {
        ws.onmessage = (e) => {
          try {
            cb(JSON.parse(e.data));
          } catch {
            // ignore malformed relay payloads
          }
        };
      },
      close: () => ws.close(),
    };
  }
  const bc = new BroadcastChannel(code);
  return {
    send: (m) => bc.postMessage(m),
    on: (cb) => {
      bc.onmessage = (e) => cb(e.data);
    },
    close: () => bc.close(),
  };
}

export const roomCode = () =>
  'BIZ-' + Array.from({ length: 3 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

export function readRoomParam(): string {
  if (typeof window === 'undefined') return '';
  const code = new URLSearchParams(window.location.search).get('room')?.trim().toUpperCase() ?? '';
  return /^BIZ-[A-Z0-9]{3}$/.test(code) ? code : '';
}

export function roomInviteUrl(code: string): string {
  if (typeof window === 'undefined') return code;
  const u = new URL(window.location.href);
  u.searchParams.set('room', code);
  return u.toString();
}
