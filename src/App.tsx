import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  Copy,
  Gauge,
  HelpCircle,
  Link2,
  LogOut,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  ScrollText,
  Send,
  Trophy,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import Board from './components/Board';
import { AuctionModal } from './components/AuctionModal';
import { CountryFlag } from './components/CountryFlag';
import { DeedPanel } from './components/DeedPanel';
import { HelpModal } from './components/HelpModal';
import { Lobby, LobbySeat, RejoinSummary } from './components/Lobby';
import { TokenBadge } from './components/TokenIcon';
import { TradeModal } from './components/TradeModal';
import { COLORS, TILES, TOKENS, TOKEN_ICONS, TokenIconId } from './boardData';
import {
  Action,
  DEFAULT_RULES,
  Rules,
  State,
  netWorth,
  newGame,
  reducer,
  roll,
} from './gameReducer';
import { botAction, botAuctionAction, botEvaluateTrade } from './aiBot';
import {
  SyncAdapter,
  connect,
  parseRoomCode,
  readRoomParam,
  roomCode,
  roomInviteUrl,
} from './multiplayerService';
import { sound } from './soundService';

type AnimSpeed = 'normal' | 'fast' | 'skip';

interface ChatMsg {
  id: string;
  name: string;
  color: string;
  text: string;
  ts: number;
}

interface SavedSession {
  name: string;
  myColor: string;
  myIcon: TokenIconId;
  code: string;
  host: boolean;
  hard: boolean;
  rules: Rules;
  seats: LobbySeat[];
  s: State | null;
  chat: ChatMsg[];
}

interface SavedRejoin extends SavedSession {
  leftAt: number;
}

const ID_KEY = 'biz_player_id';
const SESS_KEY = 'biz_session_v2';
const REJOIN_KEY = 'biz_rejoin_v1';
const SPEED_KEY = 'biz_anim_speed';

const isReloadNav = (() => {
  try {
    const nav = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
    return nav?.type === 'reload';
  } catch {
    return false;
  }
})();

function getTabId(): string {
  try {
    let id = isReloadNav ? sessionStorage.getItem(ID_KEY) : null;
    if (!id) {
      id = Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem(ID_KEY, id);
    }
    return id;
  } catch {
    return Math.random().toString(36).slice(2, 10);
  }
}

function loadJson<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function loadSpeed(): AnimSpeed {
  try {
    const v = localStorage.getItem(SPEED_KEY);
    return v === 'fast' || v === 'skip' ? v : 'normal';
  } catch {
    return 'normal';
  }
}

const me = getTabId();

function pickColor(preferred: string, seats: LobbySeat[]): string {
  const used = new Set(seats.map((s) => s.color));
  return !used.has(preferred)
    ? preferred
    : TOKENS.find((c) => !used.has(c)) ?? TOKENS[seats.length % TOKENS.length];
}

function pickIcon(preferred: TokenIconId, seats: LobbySeat[]): TokenIconId {
  const used = new Set(seats.map((s) => s.icon));
  return !used.has(preferred)
    ? preferred
    : TOKEN_ICONS.find((ic) => !used.has(ic)) ?? TOKEN_ICONS[seats.length % TOKEN_ICONS.length];
}

export default function App() {
  const isBadRoute =
    typeof window !== 'undefined' &&
    window.location.pathname !== '/' &&
    window.location.pathname !== '/index.html';

  const init = useRef(isReloadNav ? loadJson<SavedSession>(SESS_KEY) : null).current;
  const inviteCode = useRef(init ? '' : readRoomParam()).current;

  const [name, setName] = useState(init?.name ?? 'Player');
  const [myColor, setMyColor] = useState(init?.myColor ?? TOKENS[0]);
  const [myIcon, setMyIcon] = useState<TokenIconId>(init?.myIcon ?? TOKEN_ICONS[0]);
  const [bots, setBots] = useState(2);
  const [hard, setHard] = useState(init?.hard ?? false);
  const [rules, setRules] = useState<Rules>(init?.rules ?? DEFAULT_RULES);
  const [input, setInput] = useState(inviteCode);

  const [code, setCode] = useState(init?.code ?? '');
  const [host, setHost] = useState(init?.host ?? true);
  const [seats, setSeats] = useState<LobbySeat[]>(init?.seats ?? []);
  const [s, setS] = useState<State | null>(init?.s ?? null);
  const [chat, setChat] = useState<ChatMsg[]>(init?.chat ?? []);
  const [rejoinData, setRejoinData] = useState<SavedRejoin | null>(() => loadJson<SavedRejoin>(REJOIN_KEY));

  const [sel, setSel] = useState(0);
  const [synced, setSynced] = useState(Boolean(init?.host || init?.s));
  const [err, setErr] = useState('');
  const [muted, setMuted] = useState(sound.isMuted());
  const [animSpeed, setAnimSpeed] = useState<AnimSpeed>(loadSpeed);
  const [now, setNow] = useState(Date.now());
  const [chatInput, setChatInput] = useState('');
  const [tradeTarget, setTradeTarget] = useState<number | undefined>(undefined);
  const [tradeOpen, setTradeOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [boardZoom, setBoardZoom] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const net = useRef<SyncAdapter | undefined>(undefined);
  const live = useRef({ s, seats, rules, chat });
  live.current = { s, seats, rules, chat };
  const boardWrapRef = useRef<HTMLDivElement | null>(null);

  const apply = (a: Action) => setS((x) => (x ? reducer(x, a) : null));
  const myIdx = seats.findIndex((seat) => seat.id === me);

  const clearRejoin = () => {
    setRejoinData(null);
    try {
      sessionStorage.removeItem(REJOIN_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const performLeave = (saveForRejoin: boolean) => {
    if (saveForRejoin && (s || code)) {
      const snap: SavedRejoin = {
        name,
        myColor,
        myIcon,
        code,
        host,
        hard,
        rules,
        seats: host || !code ? seats : [],
        s: host || !code ? s : null,
        chat: host || !code ? chat : [],
        leftAt: Date.now(),
      };
      setRejoinData(snap);
      try {
        sessionStorage.setItem(REJOIN_KEY, JSON.stringify(snap));
      } catch {
        // ignore storage errors
      }
    } else if (s?.phase === 'OVER') {
      clearRejoin();
    }

    if (code && net.current) {
      if (host && !s) net.current.send({ t: 'closed' });
      else if (!host && !s) net.current.send({ t: 'leave', id: me });
    }
    try {
      sessionStorage.removeItem(SESS_KEY);
      if (window.location.search.includes('room=')) {
        const u = new URL(window.location.href);
        u.searchParams.delete('room');
        window.history.replaceState({}, '', u.toString());
      }
    } catch {
      // ignore storage errors
    }
    setConfirmLeave(false);
    setCode('');
    setSeats([]);
    setS(null);
    setChat([]);
    setHost(true);
    setSynced(false);
    setErr('');
    setTradeOpen(false);
    setBoardZoom(false);
  };

  const requestLeave = () => {
    const needsConfirm = (s !== null && s.phase !== 'OVER') || (Boolean(code) && seats.length >= 2);
    if (needsConfirm) {
      setConfirmLeave(true);
    } else {
      performLeave(false);
    }
  };

  useEffect(() => {
    try {
      if (code || s) {
        const payload: SavedSession = {
          name,
          myColor,
          myIcon,
          code,
          host,
          hard,
          rules,
          seats: host || !code ? seats : [],
          s: host || !code ? s : null,
          chat: host || !code ? chat : [],
        };
        sessionStorage.setItem(SESS_KEY, JSON.stringify(payload));
      } else {
        sessionStorage.removeItem(SESS_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [name, myColor, myIcon, code, host, hard, rules, seats, s, chat]);

  useEffect(() => {
    if (!code) return;
    const n = connect(code, host);
    net.current = n;

    n.on((m) => {
      if (!host) {
        if (m.t === 'sync') {
          setErr('');
          setSynced(true);
          setSeats(m.seats ?? []);
          setS(m.s ?? null);
          if (m.rules) setRules(m.rules);
          if (Array.isArray(m.chat)) setChat(m.chat);
        } else if (m.t === 'err' && m.id === me) {
          setErr(m.msg);
          setSynced(false);
        } else if (m.t === 'closed') {
          setErr('Host closed the room.');
          setSynced(false);
        }
        return;
      }

      const { s: curS, seats: curSeats, rules: curRules, chat: curChat } = live.current;

      if (m.t === 'join') {
        if (m.id === me) return;
        const jName = (typeof m.name === 'string' ? m.name.trim() : '') || 'Player';
        const idx = curSeats.findIndex((x) => x.id === m.id);
        if (idx >= 0) {
          let next = curSeats;
          if (!curS) {
            const others = curSeats.filter((_, i) => i !== idx);
            const nextColor = pickColor(m.color ?? curSeats[idx].color, others);
            const nextIcon = pickIcon(m.icon ?? curSeats[idx].icon, others);
            next = curSeats.map((x, i) =>
              i === idx ? { ...x, name: jName, color: nextColor, icon: nextIcon } : x,
            );
            live.current.seats = next;
            setSeats(next);
          }
          n.send({ t: 'sync', s: curS, seats: next, rules: curRules, chat: curChat });
          return;
        }
        if (curS) {
          n.send({ t: 'err', id: m.id, msg: 'Game has already started.' });
          return;
        }
        if (curSeats.length >= 6) {
          n.send({ t: 'err', id: m.id, msg: 'Room is full (max 6 players).' });
          return;
        }
        const nextSeat: LobbySeat = {
          name: jName,
          bot: false,
          id: m.id,
          color: pickColor(m.color ?? TOKENS[0], curSeats),
          icon: pickIcon(m.icon ?? TOKEN_ICONS[0], curSeats),
        };
        const next = [...curSeats, nextSeat];
        live.current.seats = next;
        setSeats(next);
        n.send({ t: 'sync', s: curS, seats: next, rules: curRules, chat: curChat });
        return;
      }

      if (m.t === 'leave' && !curS) {
        const next = curSeats.filter((x) => x.id !== m.id);
        live.current.seats = next;
        setSeats(next);
        return;
      }

      if (m.t === 'chat') {
        const sender = curSeats.find((x) => x.id === m.id);
        const text = typeof m.text === 'string' ? m.text.trim().slice(0, 200) : '';
        if (!sender || !text) return;
        const msgObj: ChatMsg = {
          id: Math.random().toString(36).slice(2, 9),
          name: sender.name,
          color: sender.color,
          text,
          ts: Date.now(),
        };
        const nextChat = [...curChat, msgObj].slice(-60);
        live.current.chat = nextChat;
        setChat(nextChat);
        return;
      }

      if (m.t === 'act' && curS && m.a) {
        const a: Action = m.a;
        let allowed = false;
        if (a.type === 'BID' || a.type === 'AUCTION_PASS') {
          allowed = curSeats[a.p]?.id === m.id;
        } else if (a.type === 'TRADE_OFFER') {
          allowed = curSeats[a.trade?.from]?.id === m.id;
        } else if (a.type === 'TRADE_ACCEPT' || a.type === 'TRADE_DECLINE') {
          allowed = Boolean(curS.trade && curSeats[curS.trade.to]?.id === m.id);
        } else if (a.type === 'TRADE_CANCEL') {
          allowed = Boolean(curS.trade && curSeats[curS.trade.from]?.id === m.id);
        } else if (
          a.type !== 'START_MOVE' &&
          a.type !== 'STEP' &&
          a.type !== 'AUCTION_END' &&
          a.type !== 'TIMEOUT' &&
          a.type !== 'PAUSE_TOGGLE'
        ) {
          allowed = curSeats[curS.turn]?.id === m.id;
        }
        if (allowed) apply(a);
      }
    });

    if (!host) {
      n.send({
        t: 'join',
        id: me,
        name: name.trim() || 'Player',
        color: myColor,
        icon: myIcon,
      });
    }

    return () => {
      net.current = undefined;
      n.close();
    };
  }, [code, host]);

  // Auto-retry join while connecting + timeout check for missing/offline rooms
  useEffect(() => {
    if (!code || host || synced || err) return;
    const sendJoin = () => {
      net.current?.send({
        t: 'join',
        id: me,
        name: name.trim() || 'Player',
        color: myColor,
        icon: myIcon,
      });
    };
    const retryId = setInterval(sendJoin, 1200);
    const timeoutId = setTimeout(() => {
      setErr('Room not found or host is offline. Check the code and ensure the host tab stays open.');
    }, 8000);
    return () => {
      clearInterval(retryId);
      clearTimeout(timeoutId);
    };
  }, [code, host, synced, err, name, myColor, myIcon]);

  useEffect(() => {
    if (code && host) {
      net.current?.send({ t: 'sync', s, seats, rules, chat });
    }
  }, [code, host, s, seats, rules, chat]);

  const rollDelay = animSpeed === 'skip' ? 60 : animSpeed === 'fast' ? 320 : 780;
  const stepDelay = animSpeed === 'skip' ? 16 : animSpeed === 'fast' ? 60 : 150;
  const botDelay = animSpeed === 'skip' ? 180 : animSpeed === 'fast' ? 340 : 750;

  useEffect(() => {
    if (!host || !s || s.phase === 'OVER' || s.paused) return;

    if (s.phase === 'ROLLING') {
      const t = setTimeout(() => apply({ type: 'START_MOVE' }), rollDelay);
      return () => clearTimeout(t);
    }

    if (s.phase === 'MOVING') {
      const t = setTimeout(() => apply({ type: 'STEP' }), stepDelay);
      return () => clearTimeout(t);
    }

    if (s.phase === 'AUCTION' && s.auction) {
      const auc = s.auction;
      const botIdx = s.players.findIndex(
        (pl, i) => pl.bot && !pl.out && !auc.passed[i] && auc.bidder !== i,
      );
      if (botIdx >= 0) {
        const t = setTimeout(() => {
          const actBot = botAuctionAction(s, botIdx, hard);
          if (actBot) apply(actBot);
        }, Math.min(650, botDelay));
        return () => clearTimeout(t);
      }
      return;
    }

    if (s.trade && s.players[s.trade.to]?.bot) {
      const t = setTimeout(() => {
        const accept = botEvaluateTrade(s, s.trade!, hard);
        apply({ type: accept ? 'TRADE_ACCEPT' : 'TRADE_DECLINE' });
      }, botDelay);
      return () => clearTimeout(t);
    }

    if (s.players[s.turn].bot && !s.trade) {
      const t = setTimeout(() => apply(botAction(s, hard)), botDelay);
      return () => clearTimeout(t);
    }
  }, [s, host, hard, rollDelay, stepDelay, botDelay]);

  useEffect(() => {
    if (!s || s.phase === 'OVER' || s.paused) return;
    const hasAuction = s.phase === 'AUCTION' && Boolean(s.auction);
    const hasTurnClock = s.turnEndsAt > 0 && !s.trade;
    if (!hasAuction && !hasTurnClock) return;

    const id = setInterval(() => {
      const ts = Date.now();
      setNow(ts);
      if (!host) return;
      if (hasAuction && s.auction && ts >= s.auction.endsAt) {
        apply({ type: 'AUCTION_END', now: ts });
      } else if (hasTurnClock && ts >= s.turnEndsAt) {
        apply({ type: 'TIMEOUT', now: ts });
      }
    }, 250);
    return () => clearInterval(id);
  }, [s, host]);

  // Auto-pan zoomed mobile board toward active player's quadrant
  useEffect(() => {
    if (!boardZoom || !s || !boardWrapRef.current) return;
    const el = boardWrapRef.current;
    const pos = s.players[s.turn]?.pos ?? 0;
    const col = pos <= 10 ? 10 - pos : pos <= 20 ? 0 : pos <= 30 ? pos - 20 : 10;
    const row = pos <= 10 ? 10 : pos <= 20 ? 20 - pos : pos <= 30 ? 0 : pos - 30;
    const targetLeft = Math.max(0, (col / 10) * (el.scrollWidth - el.clientWidth));
    const targetTop = Math.max(0, (row / 10) * (el.scrollHeight - el.clientHeight));
    el.scrollTo({ left: targetLeft, top: targetTop, behavior: 'smooth' });
  }, [boardZoom, s?.turn, s?.players[s?.turn ?? 0]?.pos]);

  const prevS = useRef<State | null>(null);
  useEffect(() => {
    const prev = prevS.current;
    prevS.current = s;
    if (!s) return;

    if (prev && prev.phase !== 'BUY' && s.phase === 'BUY') {
      setSel(s.players[s.turn].pos);
    }
    if (s.trade && myIdx >= 0 && s.trade.to === myIdx && prev?.trade !== s.trade) {
      setTradeOpen(true);
    }

    if (!prev) return;
    if (s.phase === 'ROLLING' && prev.phase === 'ROLL') sound.roll();
    else if (s.phase === 'MOVING' && prev.phase === 'MOVING' && s.steps !== prev.steps) {
      sound.step(12 - s.steps);
    } else if (s.phase === 'AUCTION' && prev.phase !== 'AUCTION') sound.bid();
    else if (s.auction && prev.auction && s.auction.bid > prev.auction.bid) sound.bid();
    else if (prev.phase === 'AUCTION' && s.phase !== 'AUCTION') sound.gavel();
    else if (s.trade && !prev.trade) sound.trade();
    else if (!s.trade && prev.trade && s.lastEvent.includes('accepted')) sound.trade();
    else if (s.phase === 'OVER' && prev.phase !== 'OVER') sound.win();
    else if (s.players[s.turn]?.jail > 0 && prev.players[prev.turn]?.jail === 0) sound.jail();
    else {
      const housesNow = Object.values(s.own).reduce((a, d) => a + d.h, 0);
      const housesPrev = Object.values(prev.own).reduce((a, d) => a + d.h, 0);
      if (housesNow > housesPrev) sound.build();
      else if (myIdx >= 0 && s.players[myIdx] && prev.players[myIdx]) {
        if (s.players[myIdx].cash > prev.players[myIdx].cash) sound.cash();
        else if (s.players[myIdx].cash < prev.players[myIdx].cash) sound.pay();
      }
    }
  }, [s, myIdx]);

  const act = (a: Action) => {
    if (host) apply(a);
    else net.current?.send({ t: 'act', id: me, a });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.code !== 'Space' ||
        !s ||
        s.paused ||
        tradeOpen ||
        helpOpen ||
        confirmLeave ||
        s.phase === 'AUCTION' ||
        s.phase === 'OVER'
      ) {
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      if (seats[s.turn]?.id !== me) return;
      if (s.phase === 'ROLL') {
        e.preventDefault();
        act(roll());
      } else if (s.phase === 'END' && s.players[s.turn].cash >= 0) {
        e.preventDefault();
        act({ type: 'END' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [s, seats, tradeOpen, helpOpen, confirmLeave, host]);

  const cycleSpeed = () => {
    const next: AnimSpeed = animSpeed === 'normal' ? 'fast' : animSpeed === 'fast' ? 'skip' : 'normal';
    setAnimSpeed(next);
    try {
      localStorage.setItem(SPEED_KEY, next);
    } catch {
      // ignore
    }
  };

  const skipMove = () => {
    if (!host) return;
    setS((cur) => {
      if (!cur || cur.phase !== 'MOVING') return cur;
      let next = cur;
      while (next.phase === 'MOVING') next = reducer(next, { type: 'STEP' });
      return next;
    });
  };

  const handleRematch = () => {
    if (!host) return;
    clearRejoin();
    setS(newGame(seats, rules));
    setSel(0);
  };

  const cleanName = name.trim() || 'Player';
  const selfSeat: LobbySeat = { name: cleanName, bot: false, id: me, color: myColor, icon: myIcon };

  const addBotToSeats = (base: LobbySeat[]) => {
    const num = base.filter((x) => x.bot).length + 1;
    return [
      ...base,
      {
        name: `Bot ${num}`,
        bot: true,
        color: pickColor(TOKENS[base.length % TOKENS.length], base),
        icon: pickIcon(TOKEN_ICONS[base.length % TOKEN_ICONS.length], base),
      },
    ];
  };

  const rejoinSummary: RejoinSummary | null = rejoinData
    ? {
        label: rejoinData.code ? `Rejoin Room ${rejoinData.code}` : 'Resume Previous Solo Match',
        sublabel: rejoinData.s
          ? `${rejoinData.s.players[rejoinData.s.turn]?.name ?? 'Player'}’s turn · ${rejoinData.s.players.length} players`
          : `Lobby (${rejoinData.seats.length} seated)`,
      }
    : null;

  const handleRejoin = () => {
    if (!rejoinData) return;
    setErr('');
    setName(rejoinData.name);
    setMyColor(rejoinData.myColor);
    setMyIcon(rejoinData.myIcon);
    setHard(rejoinData.hard);
    setRules(rejoinData.rules);
    setHost(rejoinData.host);
    setSeats(rejoinData.seats);
    setS(rejoinData.s);
    setChat(rejoinData.chat);
    setSynced(Boolean(rejoinData.host || rejoinData.s));
    setCode(rejoinData.code);
    clearRejoin();
  };

  if (isBadRoute) {
    return (
      <main className="grid min-h-screen place-items-center p-6">
        <div className="card max-w-md space-y-3 p-8 text-center">
          <div className="display bg-gradient-to-r from-sky-200 via-white to-fuchsia-300 bg-clip-text text-6xl font-black text-transparent">
            404
          </div>
          <h1 className="text-lg font-bold text-white">Wrong Tile — Page Not Found</h1>
          <p className="text-xs text-slate-400">
            This route does not exist on the Monopoly board. Head back to the lobby to play.
          </p>
          <a href="/" className="btn inline-block">
            Back to Monopoly
          </a>
        </div>
      </main>
    );
  }

  if (!s) {
    return (
      <>
        <Lobby
          name={name}
          setName={setName}
          myColor={myColor}
          setMyColor={setMyColor}
          myIcon={myIcon}
          setMyIcon={setMyIcon}
          bots={bots}
          setBots={setBots}
          hard={hard}
          setHard={setHard}
          rules={rules}
          setRules={setRules}
          input={input}
          setInput={setInput}
          code={code}
          host={host}
          seats={seats}
          me={me}
          synced={synced}
          err={err}
          rejoin={rejoinSummary}
          onRejoin={handleRejoin}
          onDismissRejoin={clearRejoin}
          onHelp={() => setHelpOpen(true)}
          onSolo={() => {
            clearRejoin();
            let list: LobbySeat[] = [selfSeat];
            for (let i = 0; i < bots; i++) list = addBotToSeats(list);
            setSeats(list);
            setS(newGame(list, rules));
          }}
          onCreateRoom={() => {
            clearRejoin();
            setErr('');
            setSynced(true);
            setSeats([selfSeat]);
            setHost(true);
            setCode(roomCode());
          }}
          onJoinRoom={() => {
            const targetCode = parseRoomCode(input);
            if (!targetCode) return;
            clearRejoin();
            setErr('');
            setSynced(false);
            setSeats([]);
            setHost(false);
            setCode(targetCode);
          }}
          onRetryJoin={() => {
            setErr('');
            net.current?.send({
              t: 'join',
              id: me,
              name: cleanName,
              color: myColor,
              icon: myIcon,
            });
          }}
          onAddBot={() => {
            if (seats.length < 6) setSeats(addBotToSeats(seats));
          }}
          onRemoveSeat={(idx) => setSeats(seats.filter((_, i) => i !== idx))}
          onStart={() => setS(newGame(seats, rules))}
          onLeave={requestLeave}
          invitedCode={inviteCode}
        />

        {helpOpen && <HelpModal rules={rules} onClose={() => setHelpOpen(false)} />}

        {confirmLeave && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="card w-full max-w-sm space-y-3 border-white/15 p-5">
              <div className="flex items-center gap-2 text-amber-300">
                <AlertTriangle size={18} />
                <h3 className="display text-base font-bold text-white">Leave Room?</h3>
              </div>
              <p className="text-xs text-slate-300">
                {host
                  ? 'Leaving the lobby will close this room for joined players.'
                  : 'Leave this room and return to the lobby?'}
              </p>
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" className="btn-outline text-xs" onClick={() => setConfirmLeave(false)}>
                  Stay
                </button>
                <button type="button" className="btn-danger text-xs" onClick={() => performLeave(false)}>
                  Leave Room
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  const p = s.players[s.turn];
  const mine = seats[s.turn]?.id === me;
  const winner = s.phase === 'OVER' ? s.players.find((x) => !x.out) : undefined;
  const turnSecs =
    s.paused && s.pauseRem > 0
      ? Math.ceil(s.pauseRem / 1000)
      : s.turnEndsAt > 0
        ? Math.max(0, Math.ceil((s.turnEndsAt - now) / 1000))
        : 0;

  const curTile = TILES[p.pos];
  const curTileDeed = s.own[p.pos];

  const sendChat = () => {
    const text = chatInput.trim();
    if (!text) return;
    setChatInput('');
    if (!code || host) {
      const sender = myIdx >= 0 ? s.players[myIdx] : { name: cleanName, color: myColor };
      const msgObj: ChatMsg = {
        id: Math.random().toString(36).slice(2, 9),
        name: sender.name,
        color: sender.color,
        text,
        ts: Date.now(),
      };
      setChat((prev) => [...prev, msgObj].slice(-60));
    } else {
      net.current?.send({ t: 'chat', id: me, text });
    }
  };

  const canProposeTrade =
    !s.paused &&
    myIdx >= 0 &&
    !s.players[myIdx]?.out &&
    s.phase !== 'ROLLING' &&
    s.phase !== 'MOVING' &&
    s.phase !== 'AUCTION' &&
    s.phase !== 'OVER';

  const speedLabel = animSpeed === 'normal' ? '1×' : animSpeed === 'fast' ? '2×' : 'Skip';

  return (
    <main className="mx-auto flex min-h-screen max-w-[1720px] flex-col gap-2.5 p-2.5 pb-20 sm:pb-2.5 lg:flex-row lg:items-start">
      {/* Left Rail: Room Header + Activity Feed + (Multiplayer-only) Room Chat */}
      <aside className="animate-enter-left order-2 flex w-full flex-col gap-2.5 lg:order-1 lg:w-64 xl:w-72">
        <div className="card flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <span className="display bg-gradient-to-r from-white to-violet-300 bg-clip-text text-base font-extrabold text-transparent">
              Monopoly
            </span>
            {code && (
              <button
                type="button"
                title="Copy room code"
                className="tabular inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-bold text-violet-300 hover:bg-white/10"
                onClick={() => {
                  navigator.clipboard?.writeText(code);
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 1500);
                }}
              >
                {code}
                {copiedCode ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
              </button>
            )}
          </div>

          <div className="flex items-center gap-1">
            {code && (
              <button
                type="button"
                title="Copy invite link"
                className="rounded-md border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                onClick={() => {
                  navigator.clipboard?.writeText(roomInviteUrl(code));
                  setCopiedInvite(true);
                  setTimeout(() => setCopiedInvite(false), 1500);
                }}
              >
                {copiedInvite ? <Check size={13} className="text-emerald-400" /> : <Link2 size={13} />}
              </button>
            )}
            <button
              type="button"
              title="Animation speed (1× / 2× / Skip)"
              className="tabular inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-1.5 py-1 text-[11px] font-bold text-slate-200 hover:bg-white/10"
              onClick={cycleSpeed}
            >
              <Gauge size={12} className="text-violet-300" /> {speedLabel}
            </button>
            {host && s.phase !== 'OVER' && (
              <button
                type="button"
                title={s.paused ? 'Resume match' : 'Pause match'}
                aria-label={s.paused ? 'Resume match' : 'Pause match'}
                className={`rounded-md border p-1.5 transition-colors ${
                  s.paused
                    ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
                onClick={() => apply({ type: 'PAUSE_TOGGLE' })}
              >
                {s.paused ? <Play size={13} /> : <Pause size={13} />}
              </button>
            )}
            <button
              type="button"
              title="Rules & Help"
              aria-label="Rules and help"
              className="rounded-md border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              onClick={() => setHelpOpen(true)}
            >
              <HelpCircle size={13} />
            </button>
            <button
              type="button"
              aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
              className="rounded-md border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              onClick={() => setMuted(sound.toggleMute())}
            >
              {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            </button>
            <button
              type="button"
              title="Leave match"
              aria-label="Leave match"
              className="rounded-md border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-300"
              onClick={requestLeave}
            >
              <LogOut size={13} />
            </button>
          </div>
        </div>

        {/* Activity Feed */}
        <div className="card flex flex-col overflow-hidden">
          <div className="flex items-center gap-1.5 border-b border-white/10 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            <ScrollText size={13} className="text-violet-400" /> Activity Feed
          </div>
          <ul className="max-h-56 space-y-1.5 overflow-y-auto p-3 text-xs lg:max-h-72">
            {s.log.map((l, i) => (
              <li
                key={i}
                className={
                  i === 0
                    ? 'rounded-md border border-white/10 bg-white/[0.05] px-2 py-1 font-semibold text-white'
                    : 'px-1 text-slate-400'
                }
              >
                {l}
              </li>
            ))}
          </ul>
        </div>

        {/* Live Room Chat — only shown in multiplayer rooms */}
        {code && (
          <div className="card flex flex-col overflow-hidden">
            <div className="flex items-center gap-1.5 border-b border-white/10 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              <MessageSquare size={13} className="text-emerald-400" /> Room Chat
            </div>
            <div className="max-h-44 min-h-[110px] space-y-1.5 overflow-y-auto p-3 text-xs">
              {chat.length === 0 ? (
                <p className="italic text-slate-500">Say hello to the table…</p>
              ) : (
                chat.map((c) => (
                  <div key={c.id} className="leading-snug">
                    <b style={{ color: c.color }}>{c.name}:</b>{' '}
                    <span className="text-slate-200">{c.text}</span>
                  </div>
                ))
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendChat();
              }}
              className="flex gap-1.5 border-t border-white/10 p-2"
            >
              <input
                className="field flex-1 py-1.5 text-xs"
                placeholder="Send a message…"
                maxLength={200}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
              />
              <button type="submit" className="btn px-2.5 py-1.5" disabled={!chatInput.trim()}>
                <Send size={13} />
              </button>
            </form>
          </div>
        )}
      </aside>

      {/* Center: Mobile Zoom Bar + 40-Tile Board + Sticky Mobile Action Dock */}
      <section className="order-1 flex w-full flex-1 flex-col items-center gap-2 lg:order-2">
        {/* Mobile Board Controls + Active Tile Strip */}
        <div className="card flex w-full items-center justify-between gap-2 px-3 py-2 text-xs sm:hidden">
          <div className="flex min-w-0 items-center gap-2">
            {curTile.flag && <CountryFlag code={curTile.flag} className="h-3.5 w-5" />}
            <div className="min-w-0">
              <div className="truncate font-bold text-white">
                {p.name}: {curTile.name}
              </div>
              <div className="truncate text-[10px] text-slate-400">
                {curTile.price > 0
                  ? curTileDeed
                    ? `Owned by ${s.players[curTileDeed.o].name}`
                    : `Unowned · $${curTile.price}`
                  : p.jail > 0
                    ? 'Locked in Jail'
                    : s.lastEvent}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setBoardZoom((z) => !z)}
            className="btn-outline inline-flex shrink-0 items-center gap-1 px-2.5 py-1 text-[11px]"
          >
            {boardZoom ? <ZoomOut size={13} /> : <ZoomIn size={13} />}
            {boardZoom ? 'Fit' : 'Zoom'}
          </button>
        </div>

        <div
          ref={boardWrapRef}
          className={
            boardZoom
              ? 'max-h-[64vh] w-full overflow-auto rounded-2xl border border-white/10'
              : 'flex w-full justify-center'
          }
        >
          <Board
            s={s}
            sel={sel}
            mine={mine}
            isHost={host}
            turnSecs={turnSecs}
            animSpeed={animSpeed}
            zoomed={boardZoom}
            pick={setSel}
            act={act}
            onSkipMove={skipMove}
            onRematch={handleRematch}
          />
        </div>

        {/* Mobile Sticky Bottom Action Bar (<640px) */}
        <div className="card fixed right-2.5 bottom-2.5 left-2.5 z-30 flex flex-wrap items-center justify-center gap-2 border-white/20 bg-[#121626]/95 p-2.5 shadow-[0_10px_35px_rgba(0,0,0,0.85)] sm:hidden">
          {s.paused ? (
            host ? (
              <button
                type="button"
                className="btn flex-1"
                onClick={() => apply({ type: 'PAUSE_TOGGLE' })}
              >
                Resume Match
              </button>
            ) : (
              <span className="text-xs font-semibold text-amber-300">Paused by host</span>
            )
          ) : s.phase === 'OVER' && winner ? (
            <div className="flex w-full items-center gap-2">
              <span className="flex-1 truncate text-xs font-bold text-amber-300">
                {winner.name} wins!
              </span>
              {host && (
                <button type="button" className="btn py-1.5 text-xs" onClick={handleRematch}>
                  Rematch
                </button>
              )}
              <button type="button" className="btn-outline py-1.5 text-xs" onClick={requestLeave}>
                Lobby
              </button>
            </div>
          ) : (
            <>
              {s.phase === 'ROLL' && mine && (
                <>
                  <button type="button" className="btn flex-1" onClick={() => act(roll())}>
                    Roll Dice
                  </button>
                  {p.jail > 0 && (
                    <>
                      <button
                        type="button"
                        className="btn-outline text-xs"
                        disabled={p.cash < 50}
                        onClick={() => act({ type: 'BAIL' })}
                      >
                        Bail $50
                      </button>
                      <button
                        type="button"
                        className="btn-outline text-xs"
                        disabled={p.free <= 0}
                        onClick={() => act({ type: 'CARD' })}
                      >
                        Card
                      </button>
                    </>
                  )}
                </>
              )}
              {s.phase === 'ROLLING' && (
                <span className="text-xs font-bold text-violet-300">Rolling dice…</span>
              )}
              {s.phase === 'MOVING' && (
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-xs text-slate-300">Moving {s.dice[0] + s.dice[1]} spaces…</span>
                  {host && (
                    <button type="button" className="btn-outline py-1 text-xs" onClick={skipMove}>
                      Skip
                    </button>
                  )}
                </div>
              )}
              {s.phase === 'BUY' && mine && (
                <>
                  <button
                    type="button"
                    className="btn-emerald flex-1"
                    disabled={p.cash < TILES[p.pos].price}
                    onClick={() => act({ type: 'BUY' })}
                  >
                    Buy {TILES[p.pos].name} (${TILES[p.pos].price})
                  </button>
                  <button type="button" className="btn-outline" onClick={() => act({ type: 'PASS' })}>
                    {s.rules.auctions ? 'Auction' : 'Pass'}
                  </button>
                </>
              )}
              {s.phase === 'END' && mine && p.cash >= 0 && (
                <button type="button" className="btn flex-1" onClick={() => act({ type: 'END' })}>
                  {s.dbl && !p.jail ? 'Roll Again' : 'End Turn'}
                </button>
              )}
              {p.cash < 0 && s.phase !== 'ROLLING' && s.phase !== 'MOVING' && s.phase !== 'AUCTION' && mine && (
                <button type="button" className="btn-danger flex-1" onClick={() => act({ type: 'BANKRUPT' })}>
                  Declare Bankruptcy
                </button>
              )}
              {!mine && s.phase !== 'MOVING' && s.phase !== 'ROLLING' && (
                <span className="text-xs text-slate-300">{p.name}’s turn…</span>
              )}
            </>
          )}
        </div>
      </section>

      {/* Right Rail: Players Roster, Game Over / Pending Trade, Deed Inspector */}
      <aside className="animate-enter-right order-3 flex w-full flex-col gap-2.5 lg:w-72 xl:w-80">
        {err && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
            {err}
          </div>
        )}

        {s.phase === 'OVER' && winner && (
          <div className="card space-y-3 border-amber-400/35 bg-gradient-to-br from-amber-500/15 to-violet-500/10 p-4">
            <div className="flex items-center gap-3">
              <Trophy className="text-amber-400" size={26} />
              <div>
                <div className="display text-lg font-extrabold text-white">{winner.name} Wins!</div>
                <div className="tabular text-xs text-emerald-300">
                  Final Net Worth: ${netWorth(s, s.players.indexOf(winner)).toLocaleString()}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              {host && (
                <button
                  type="button"
                  className="btn inline-flex flex-1 items-center justify-center gap-1.5"
                  onClick={handleRematch}
                >
                  <RotateCcw size={14} /> Rematch
                </button>
              )}
              <button type="button" className="btn-outline flex-1" onClick={() => performLeave(false)}>
                Lobby
              </button>
            </div>
          </div>
        )}

        {s.trade && (
          <div className="card flex items-center justify-between gap-2 border-violet-400/40 bg-violet-500/15 p-3 text-xs">
            <div>
              <b className="text-white">
                {s.players[s.trade.from].name} → {s.players[s.trade.to].name}
              </b>
              <p className="text-slate-300">
                {s.trade.to === myIdx ? 'Incoming trade offer!' : 'Trade proposal pending…'}
              </p>
            </div>
            <button type="button" className="btn py-1.5 text-xs" onClick={() => setTradeOpen(true)}>
              Review
            </button>
          </div>
        )}

        {/* Players Roster */}
        <div className="card space-y-2.5 p-3.5">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <h3 className="display text-sm font-bold uppercase tracking-wider text-slate-300">Players</h3>
            {canProposeTrade && !s.trade && s.players.filter((x) => !x.out).length > 1 && (
              <button
                type="button"
                className="btn-outline inline-flex items-center gap-1 px-2.5 py-1 text-[11px]"
                onClick={() => {
                  setTradeTarget(undefined);
                  setTradeOpen(true);
                }}
              >
                <ArrowLeftRight size={12} /> Trade
              </button>
            )}
          </div>

          <div className="space-y-2">
            {s.players.map((pl, i) => {
              const owned = Object.keys(s.own)
                .map(Number)
                .filter((idx) => s.own[idx].o === i);
              const isTurn = s.phase !== 'OVER' && s.turn === i;
              const isSelf = seats[i]?.id === me;
              return (
                <div
                  key={i}
                  style={{
                    borderColor: isTurn ? pl.color : undefined,
                    boxShadow: isTurn ? `0 0 18px ${pl.color}2e` : undefined,
                  }}
                  className={`rounded-xl border p-2.5 transition-all ${
                    isTurn ? 'bg-white/[0.07]' : 'border-white/10 bg-white/[0.025]'
                  } ${pl.out ? 'opacity-40' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <TokenBadge color={pl.color} icon={pl.icon} size={26} active={isTurn} />
                      <div className="min-w-0">
                        <div className={`truncate text-xs font-bold text-white ${pl.out ? 'line-through' : ''}`}>
                          {pl.name}
                          {isSelf && (
                            <span className="ml-1.5 rounded bg-white/10 px-1 py-0.5 text-[9px] font-semibold text-slate-300">
                              YOU
                            </span>
                          )}
                          {pl.bot && (
                            <span className="ml-1.5 rounded bg-indigo-500/20 px-1 py-0.5 text-[9px] font-semibold text-indigo-300">
                              BOT
                            </span>
                          )}
                        </div>
                        <div className="truncate text-[10px] text-slate-400">
                          {pl.out
                            ? 'Bankrupt'
                            : `${pl.pos === 10 && pl.jail === 0 ? 'Visiting Jail' : TILES[pl.pos].name}${pl.free > 0 ? ` · ${pl.free} Free` : ''}`}
                          {pl.jail > 0 && (
                            <span className="ml-1.5 rounded bg-amber-500/25 px-1 py-0.2 text-[9px] font-bold text-amber-300">
                              IN JAIL
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div
                        className={`tabular text-sm font-extrabold ${
                          pl.cash < 0 ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        ${pl.cash.toLocaleString()}
                      </div>
                      {!pl.out && (
                        <div className="tabular text-[10px] text-slate-400">
                          NW ${netWorth(s, i).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>

                  {!pl.out && (owned.length > 0 || (canProposeTrade && i !== myIdx)) && (
                    <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/10 pt-1.5">
                      <div className="flex flex-wrap gap-1">
                        {owned.map((tileIdx) => {
                          const tile = TILES[tileIdx];
                          const deed = s.own[tileIdx];
                          return (
                            <button
                              key={tileIdx}
                              type="button"
                              onClick={() => setSel(tileIdx)}
                              title={`${tile.name}${deed.m ? ' (Mortgaged)' : ''}`}
                              className={`h-2.5 w-2 rounded-[2px] border border-white/25 ${
                                deed.m ? 'opacity-30' : ''
                              }`}
                              style={{ background: tile.group < 8 ? COLORS[tile.group] : '#8b5cf6' }}
                            />
                          );
                        })}
                      </div>
                      {canProposeTrade && i !== myIdx && !s.trade && (
                        <button
                          type="button"
                          className="shrink-0 text-[11px] font-semibold text-violet-300 hover:text-white hover:underline"
                          onClick={() => {
                            setTradeTarget(i);
                            setTradeOpen(true);
                          }}
                        >
                          Trade
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Deed Card Inspector & Owned Portfolio */}
        <DeedPanel s={s} sel={sel} mine={mine} pick={setSel} act={act} />
      </aside>

      {/* Modals */}
      {s.phase === 'AUCTION' && s.auction && (
        <AuctionModal s={s} myIdx={myIdx} now={now} act={act} />
      )}

      {tradeOpen && (
        <TradeModal
          s={s}
          myIdx={myIdx}
          initialTarget={tradeTarget}
          onClose={() => setTradeOpen(false)}
          act={act}
        />
      )}

      {helpOpen && <HelpModal rules={s.rules} onClose={() => setHelpOpen(false)} />}

      {confirmLeave && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="card w-full max-w-sm space-y-3 border-white/15 p-5">
            <div className="flex items-center gap-2 text-amber-300">
              <AlertTriangle size={18} />
              <h3 className="display text-base font-bold text-white">Leave Current Match?</h3>
            </div>
            <p className="text-xs text-slate-300">
              Your match progress will be saved in the lobby under <b>Rejoin Match</b> until you start a new game.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" className="btn-outline text-xs" onClick={() => setConfirmLeave(false)}>
                Keep Playing
              </button>
              <button type="button" className="btn-danger text-xs" onClick={() => performLeave(true)}>
                Save &amp; Leave
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
