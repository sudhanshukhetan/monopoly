import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  HelpCircle,
  Link2,
  Play,
  RotateCcw,
  Settings2,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { TOKENS, TOKEN_ICONS, TOKEN_LABELS, TokenIconId } from '../boardData';
import { DEFAULT_RULES, Rules } from '../gameReducer';
import { parseRoomCode, roomInviteUrl } from '../multiplayerService';
import { TokenBadge, TokenIcon } from './TokenIcon';

export interface LobbySeat {
  name: string;
  bot: boolean;
  id?: string;
  color: string;
  icon: TokenIconId;
}

export interface RejoinSummary {
  label: string;
  sublabel: string;
}

const RULE_TOGGLES: {
  key: keyof Pick<Rules, 'auctions' | 'evenBuild' | 'doubleGo' | 'x2Rent' | 'noJailRent' | 'vacationCash'>;
  label: string;
  desc: string;
}[] = [
  { key: 'auctions', label: 'Property Auctions', desc: 'Declining a property starts a live auction' },
  { key: 'evenBuild', label: 'Even Build Rule', desc: 'Must build & sell evenly across a color set' },
  { key: 'doubleGo', label: '2× Cash on GO', desc: 'Landing directly on GO pays $400 instead of $200' },
  { key: 'x2Rent', label: '2× Global Rent', desc: 'Doubles all rents across properties, airports & utilities' },
  { key: 'noJailRent', label: 'No Rent in Jail', desc: 'Jailed players collect $0 rent from opponents' },
  { key: 'vacationCash', label: 'Vacation Cash', desc: 'Taxes & fines pool onto Free Parking' },
];

const PRESETS: { label: string; rules: Rules }[] = [
  { label: 'Classic', rules: DEFAULT_RULES },
  {
    label: 'Fast Richup',
    rules: {
      ...DEFAULT_RULES,
      startCash: 1500,
      auctions: true,
      doubleGo: true,
      vacationCash: true,
      turnTimer: 45,
    },
  },
  {
    label: 'High Stakes',
    rules: {
      ...DEFAULT_RULES,
      startCash: 2500,
      auctions: true,
      evenBuild: false,
      x2Rent: true,
      doubleGo: true,
      noJailRent: true,
      turnTimer: 30,
    },
  },
];

const FAQS = [
  {
    q: 'How do I build houses and a hotel?',
    a: 'Buy all cities in a country color set without mortgages. On your turn, click any owned city in that country (or in your Portfolio) and press Build to add 1–4 houses and then a Hotel.',
  },
  {
    q: 'How do multiplayer room codes work?',
    a: 'Click Create Private Room to get a BIZ-XXX code and invite link. In local browser mode, join from another tab in the same browser while keeping the host tab open. For cross-device rooms, configure VITE_WS_URL.',
  },
  {
    q: 'What happens if I decline to buy a property?',
    a: 'When Property Auctions are enabled, passing opens a live timed auction where all active players and AI bots can outbid each other starting at $10.',
  },
  {
    q: 'Can I trade properties or rejoin after leaving?',
    a: 'Yes — click Trade on any opponent card to exchange cash, unbuilt deeds, and Jail Free cards. Leaving an active match saves a Rejoin card here so you can jump back in.',
  },
];

export function Lobby({
  name,
  setName,
  myColor,
  setMyColor,
  myIcon,
  setMyIcon,
  bots,
  setBots,
  hard,
  setHard,
  rules,
  setRules,
  input,
  setInput,
  code,
  host,
  seats,
  me,
  synced,
  err,
  rejoin,
  onRejoin,
  onDismissRejoin,
  onHelp,
  onSolo,
  onCreateRoom,
  onJoinRoom,
  onRetryJoin,
  onAddBot,
  onRemoveSeat,
  onStart,
  onLeave,
  invitedCode,
}: {
  name: string;
  setName: (v: string) => void;
  myColor: string;
  setMyColor: (c: string) => void;
  myIcon: TokenIconId;
  setMyIcon: (i: TokenIconId) => void;
  bots: number;
  setBots: (n: number) => void;
  hard: boolean;
  setHard: (b: boolean) => void;
  rules: Rules;
  setRules: (r: Rules) => void;
  input: string;
  setInput: (v: string) => void;
  code: string;
  host: boolean;
  seats: LobbySeat[];
  me: string;
  synced: boolean;
  err: string;
  rejoin: RejoinSummary | null;
  onRejoin: () => void;
  onDismissRejoin: () => void;
  onHelp: () => void;
  onSolo: () => void;
  onCreateRoom: () => void;
  onJoinRoom: () => void;
  onRetryJoin: () => void;
  onAddBot: () => void;
  onRemoveSeat: (idx: number) => void;
  onStart: () => void;
  onLeave: () => void;
  invitedCode?: string;
}) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [faqOpen, setFaqOpen] = useState(false);
  const parsedCode = parseRoomCode(input);
  const validCode = Boolean(parsedCode);
  const showFormatHint = input.trim().length > 0 && !validCode;
  const canEditRules = !code || host;

  const copyText = (text: string, which: 'code' | 'link') => {
    navigator.clipboard?.writeText(text);
    if (which === 'code') {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1500);
    } else {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1500);
    }
  };

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
      <header className="animate-enter-up flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-violet-300">
            <Sparkles size={12} /> Online Tabletop Arena
          </div>
          <h1 className="display bg-gradient-to-r from-white via-indigo-200 to-violet-300 bg-clip-text text-5xl font-extrabold leading-none text-transparent">
            Monopoly
          </h1>
          <p className="text-sm text-slate-400">
            Classic Monopoly &amp; Business board game online — 3D dice, live auctions, trades &amp; private rooms.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-outline inline-flex items-center gap-1.5 text-xs"
            onClick={onHelp}
          >
            <HelpCircle size={14} /> Rules &amp; Help
          </button>
          {code && (
            <button type="button" className="btn-outline text-xs" onClick={onLeave}>
              Leave room
            </button>
          )}
        </div>
      </header>

      {!code && invitedCode && (
        <div className="animate-enter-up card flex flex-wrap items-center justify-between gap-3 border-violet-400/45 bg-gradient-to-r from-violet-500/20 via-indigo-500/15 to-transparent px-4 py-3">
          <div>
            <div className="text-sm font-bold text-white">Invited to Room {invitedCode}</div>
            <div className="text-xs text-slate-300">
              Set your name &amp; token below, then click Join to enter the room.
            </div>
          </div>
          <button type="button" className="btn py-1.5 text-xs" onClick={onJoinRoom}>
            Join {invitedCode}
          </button>
        </div>
      )}

      {!code && rejoin && (
        <div className="animate-enter-up card flex flex-wrap items-center justify-between gap-3 border-emerald-400/35 bg-gradient-to-r from-emerald-500/15 via-indigo-500/10 to-transparent px-4 py-3">
          <div className="flex items-center gap-3">
            <RotateCcw size={18} className="text-emerald-400" />
            <div>
              <div className="text-sm font-bold text-white">{rejoin.label}</div>
              <div className="text-xs text-slate-300">{rejoin.sublabel}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className="btn-emerald py-1.5 text-xs" onClick={onRejoin}>
              Rejoin Match
            </button>
            <button
              type="button"
              aria-label="Dismiss saved match"
              className="rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              onClick={onDismissRejoin}
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        {/* Left panel: Avatar + Mode / Room Roster */}
        <section
          className="animate-enter-up card space-y-5 p-5"
          style={{ animationDelay: '70ms' }}
        >
          {!code ? (
            <>
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Your Appearance &amp; Name
                </label>
                <div className="flex items-center gap-3">
                  <TokenBadge color={myColor} icon={myIcon} size={42} active />
                  <input
                    className="field flex-1 text-sm font-medium"
                    aria-label="Your name"
                    maxLength={18}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center gap-2.5">
                  {TOKENS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Color ${c}`}
                      onClick={() => setMyColor(c)}
                      className={`size-7 rounded-full border-2 transition-all ${
                        myColor === c
                          ? 'scale-110 border-white shadow-[0_0_12px_rgba(255,255,255,0.45)]'
                          : 'border-white/25 opacity-75 hover:opacity-100'
                      }`}
                      style={{ background: c }}
                    />
                  ))}
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {TOKEN_ICONS.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setMyIcon(ic)}
                      className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-medium transition-all ${
                        myIcon === ic
                          ? 'border-violet-400 bg-violet-500/25 text-white shadow-[0_0_12px_rgba(139,92,246,0.28)]'
                          : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08]'
                      }`}
                    >
                      <TokenIcon icon={ic} size={13} />
                      <span>{TOKEN_LABELS[ic]}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 border-t border-white/10 pt-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Play vs AI Bots
                </div>
                <div className="flex gap-2">
                  <select
                    className="field flex-1 text-sm"
                    value={bots}
                    onChange={(e) => setBots(+e.target.value)}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} Bot{n > 1 ? 's' : ''}
                      </option>
                    ))}
                  </select>
                  <select
                    className="field flex-1 text-sm"
                    value={hard ? 'a' : 'b'}
                    onChange={(e) => setHard(e.target.value === 'a')}
                  >
                    <option value="b">Balanced AI</option>
                    <option value="a">Aggressive AI</option>
                  </select>
                </div>
                <button type="button" className="btn flex w-full items-center justify-center gap-2" onClick={onSolo}>
                  <Play size={15} /> Play Solo Match
                </button>
              </div>

              <div className="space-y-2 border-t border-white/10 pt-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Multiplayer Private Room
                </div>
                <button type="button" className="btn-emerald w-full" onClick={onCreateRoom}>
                  Create Private Room
                </button>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (validCode) onJoinRoom();
                  }}
                  className="flex gap-2"
                >
                  <input
                    className={`field flex-1 uppercase tracking-wider ${
                      showFormatHint ? 'border-amber-400/60' : ''
                    }`}
                    placeholder="BIZ-4K9 or paste link"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                  />
                  <button type="submit" className="btn-outline shrink-0" disabled={!validCode}>
                    {validCode ? `Join ${parsedCode}` : 'Join'}
                  </button>
                </form>
                {validCode && input.trim().toUpperCase() !== parsedCode && (
                  <p className="text-[11px] text-emerald-300">
                    Detected room <b>{parsedCode}</b> — press Enter or click Join!
                  </p>
                )}
                {showFormatHint && (
                  <p className="text-[11px] text-amber-300">
                    Enter a code like <b>BIZ-4K9</b> (or <b>4K9</b>) or paste the invite URL.
                  </p>
                )}
                {err && (
                  <p className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                    {err}
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Share Room Code or Invite Link
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="field flex flex-1 items-center justify-between gap-2 text-xl font-extrabold tracking-widest text-violet-300"
                    onClick={() => copyText(code, 'code')}
                  >
                    <span className="tabular">{code}</span>
                    {copiedCode ? <Check size={18} className="text-emerald-400" /> : <Copy size={18} />}
                  </button>
                  <button
                    type="button"
                    className="btn-outline inline-flex items-center gap-1.5"
                    onClick={() => copyText(roomInviteUrl(code), 'link')}
                  >
                    {copiedLink ? <Check size={15} className="text-emerald-400" /> : <Link2 size={15} />}
                    {copiedLink ? 'Copied' : 'Invite link'}
                  </button>
                </div>
              </div>

              {err && (
                <div className="space-y-2 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2.5 text-xs text-rose-200">
                  <p>{err}</p>
                  {!host && (
                    <button type="button" className="btn-outline py-1 text-xs" onClick={onRetryJoin}>
                      Retry join
                    </button>
                  )}
                </div>
              )}

              <div className="space-y-2.5 border-t border-white/10 pt-3">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Users size={14} /> Players ({seats.length}/6)
                  </span>
                  <span className="text-violet-300">{host ? 'Host' : 'Guest'}</span>
                </div>

                <div className="space-y-2">
                  {seats.map((seat, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <TokenBadge color={seat.color} icon={seat.icon} size={26} />
                        <span className="font-semibold text-white">{seat.name}</span>
                        {seat.id === me && (
                          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                            YOU
                          </span>
                        )}
                        {seat.bot && (
                          <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-300">
                            BOT
                          </span>
                        )}
                      </div>
                      {host && seat.bot && (
                        <button
                          type="button"
                          aria-label={`Remove ${seat.name}`}
                          className="text-slate-400 hover:text-rose-400"
                          onClick={() => onRemoveSeat(i)}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {host ? (
                <div className="flex gap-2 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    className="btn-outline flex-1"
                    disabled={seats.length >= 6}
                    onClick={onAddBot}
                  >
                    + Add Bot
                  </button>
                  <button
                    type="button"
                    className="btn flex-1"
                    disabled={seats.length < 2}
                    onClick={onStart}
                  >
                    Start Game
                  </button>
                </div>
              ) : (
                !err && (
                  <div className="space-y-2 border-t border-white/10 pt-3 text-xs text-slate-400">
                    {synced ? (
                      <p>Connected — waiting for the host to launch the match.</p>
                    ) : (
                      <>
                        <p>Connecting to room… Make sure the host tab is open.</p>
                        <button type="button" className="btn-outline" onClick={onRetryJoin}>
                          Retry join
                        </button>
                      </>
                    )}
                  </div>
                )
              )}
            </>
          )}
        </section>

        {/* Right panel: House Rules & Presets */}
        <section
          className="animate-enter-up card space-y-4 p-5"
          style={{ animationDelay: '140ms' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2 text-white">
              <Settings2 size={16} className="text-violet-400" />
              <h2 className="display text-lg font-bold">Game Settings</h2>
            </div>
            {canEditRules ? (
              <div className="flex gap-1">
                {PRESETS.map((pr) => (
                  <button
                    key={pr.label}
                    type="button"
                    onClick={() => setRules(pr.rules)}
                    className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-violet-400/50 hover:bg-violet-500/20 hover:text-white"
                  >
                    {pr.label}
                  </button>
                ))}
              </div>
            ) : (
              <span className="text-[11px] text-slate-400">Controlled by host</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="mb-1 block font-semibold text-slate-300">Starting Cash</label>
              <select
                className="field tabular w-full"
                disabled={!canEditRules}
                value={rules.startCash}
                onChange={(e) => setRules({ ...rules, startCash: +e.target.value })}
              >
                {[1000, 1500, 2000, 2500].map((v) => (
                  <option key={v} value={v}>
                    ${v.toLocaleString()}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-300">Turn Clock</label>
              <select
                className="field tabular w-full"
                disabled={!canEditRules}
                value={rules.turnTimer}
                onChange={(e) => setRules({ ...rules, turnTimer: +e.target.value })}
              >
                <option value={0}>No limit</option>
                <option value={30}>30s per phase</option>
                <option value={45}>45s per phase</option>
                <option value={60}>60s per phase</option>
                <option value={90}>90s per phase</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            {RULE_TOGGLES.map((item) => (
              <label
                key={item.key}
                className={`flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 transition-colors ${
                  canEditRules ? 'cursor-pointer hover:bg-white/[0.06]' : 'opacity-75'
                }`}
              >
                <div>
                  <div className="text-xs font-semibold text-slate-100">{item.label}</div>
                  <div className="text-[11px] text-slate-400">{item.desc}</div>
                </div>
                <input
                  type="checkbox"
                  disabled={!canEditRules}
                  checked={rules[item.key]}
                  onChange={(e) => setRules({ ...rules, [item.key]: e.target.checked })}
                  className="size-4 accent-violet-500"
                />
              </label>
            ))}
          </div>
        </section>
      </div>

      {/* Rules & FAQ Section (SEO + Player Reference) */}
      <section className="card overflow-hidden">
        <button
          type="button"
          onClick={() => setFaqOpen((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left transition-colors hover:bg-white/[0.03]"
        >
          <div>
            <h2 className="display text-base font-bold text-white">Monopoly &amp; Business Rules &amp; FAQ</h2>
            <p className="text-xs text-slate-400">
              Learn how country sets, houses/hotels, 4 airports, auctions, trades, and room codes work.
            </p>
          </div>
          {faqOpen ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
        </button>

        {faqOpen && (
          <div className="grid gap-3 border-t border-white/10 p-5 sm:grid-cols-2">
            {FAQS.map((item) => (
              <div key={item.q} className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                <h3 className="text-xs font-bold text-violet-300">{item.q}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.a}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
