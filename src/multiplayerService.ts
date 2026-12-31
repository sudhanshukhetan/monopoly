import Peer, { DataConnection } from 'peerjs';

export interface SyncAdapter {
  send(m: unknown): void;
  on(cb: (m: any) => void): void;
  close(): void;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PEER_PREFIX = 'khetan-monopoly-v1-';

// Set VITE_WS_URL to a relay that forwards each message to the other sockets in ?room=CODE
export function connect(code: string, isHost = false): SyncAdapter {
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

  // Dual transport: BroadcastChannel (instant same-browser tabs) + PeerJS WebRTC (cross-device / cross-browser)
  const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(code) : null;
  const seen = new Set<string>();
  const seenOrder: string[] = [];
  let closed = false;
  let listener: ((m: any) => void) | null = null;

  const deliver = (raw: any) => {
    if (!raw || typeof raw !== 'object' || !listener) return;
    const mid = typeof raw._mid === 'string' ? raw._mid : '';
    if (mid) {
      if (seen.has(mid)) return;
      seen.add(mid);
      seenOrder.push(mid);
      if (seenOrder.length > 150) {
        const old = seenOrder.shift();
        if (old) seen.delete(old);
      }
    }
    listener(raw);
  };

  if (bc) {
    bc.onmessage = (e) => deliver(e.data);
  }

  const hostPeerId = `${PEER_PREFIX}${code}`;
  let peer: Peer | null = null;
  const hostConns = new Set<DataConnection>();
  let guestConn: DataConnection | null = null;
  let guestConnecting = false;
  const guestQueue: unknown[] = [];
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let retries = 0;

  const connectGuest = () => {
    if (closed || isHost || !peer || peer.destroyed || !peer.open || guestConnecting || guestConn?.open) {
      return;
    }
    guestConnecting = true;
    const conn = peer.connect(hostPeerId, { reliable: true });
    guestConn = conn;
    conn.on('open', () => {
      guestConnecting = false;
      while (guestQueue.length > 0 && conn.open) {
        conn.send(guestQueue.shift());
      }
    });
    conn.on('data', (data) => deliver(data));
    conn.on('close', () => {
      guestConnecting = false;
      if (guestConn === conn) guestConn = null;
    });
    conn.on('error', () => {
      guestConnecting = false;
      if (guestConn === conn) guestConn = null;
    });
  };

  const setupPeer = () => {
    if (closed) return;
    try {
      peer = isHost ? new Peer(hostPeerId) : new Peer();
    } catch {
      return;
    }

    if (isHost) {
      peer.on('connection', (conn) => {
        hostConns.add(conn);
        conn.on('data', (data) => deliver(data));
        conn.on('close', () => hostConns.delete(conn));
        conn.on('error', () => hostConns.delete(conn));
      });
      peer.on('error', (err) => {
        if (!closed && err.type === 'unavailable-id' && retries < 4) {
          retries++;
          try {
            peer?.destroy();
          } catch {
            // ignore
          }
          retryTimer = setTimeout(setupPeer, 1200);
        }
      });
    } else {
      peer.on('open', connectGuest);
      peer.on('error', () => {
        guestConnecting = false;
        guestConn = null;
        // BroadcastChannel remains active for same-browser tabs even if WebRTC signaling fails
      });
    }
  };

  if (typeof window !== 'undefined' && typeof RTCPeerConnection !== 'undefined') {
    setupPeer();
  }

  const onPageHide = () => {
    try {
      peer?.destroy();
    } catch {
      // ignore
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', onPageHide);
  }

  return {
    send: (m) => {
      const payload =
        m && typeof m === 'object'
          ? { ...(m as Record<string, unknown>), _mid: Math.random().toString(36).slice(2, 10) }
          : m;
      try {
        bc?.postMessage(payload);
      } catch {
        // ignore closed channel
      }
      if (isHost) {
        for (const conn of hostConns) {
          if (conn.open) {
            try {
              conn.send(payload);
            } catch {
              // ignore closed peer
            }
          }
        }
      } else if (guestConn && guestConn.open) {
        try {
          guestConn.send(payload);
        } catch {
          // ignore
        }
      } else {
        guestQueue.push(payload);
        if (guestQueue.length > 8) guestQueue.shift();
        connectGuest();
      }
    },
    on: (cb) => {
      listener = cb;
    },
    close: () => {
      closed = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (typeof window !== 'undefined') {
        window.removeEventListener('pagehide', onPageHide);
      }
      try {
        bc?.close();
      } catch {
        // ignore
      }
      for (const conn of hostConns) {
        try {
          conn.close();
        } catch {
          // ignore
        }
      }
      hostConns.clear();
      try {
        guestConn?.close();
      } catch {
        // ignore
      }
      try {
        peer?.destroy();
      } catch {
        // ignore
      }
    },
  };
}

export const roomCode = () =>
  'BIZ-' + Array.from({ length: 3 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

export function parseRoomCode(raw: string): string {
  const text = raw.trim();
  if (!text) return '';
  // Extract from pasted invite URL (e.g. https://.../?room=BIZ-4K9)
  const urlMatch = text.match(/[?&]room=([^&#\s]+)/i);
  const candidate = (urlMatch ? decodeURIComponent(urlMatch[1]) : text).trim().toUpperCase();
  if (/^BIZ-[A-Z0-9]{3}$/.test(candidate)) return candidate;
  if (/^BIZ[A-Z0-9]{3}$/.test(candidate)) return `BIZ-${candidate.slice(3)}`;
  if (/^[A-Z0-9]{3}$/.test(candidate) && candidate !== 'BIZ') return `BIZ-${candidate}`;
  return '';
}

export function readRoomParam(): string {
  if (typeof window === 'undefined') return '';
  const raw = new URLSearchParams(window.location.search).get('room') ?? '';
  return parseRoomCode(raw);
}

export function roomInviteUrl(code: string): string {
  if (typeof window === 'undefined') return code;
  const u = new URL(window.location.href);
  u.searchParams.set('room', code);
  return u.toString();
}
