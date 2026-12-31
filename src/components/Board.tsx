import { useLayoutEffect, useRef, useState } from 'react';
import {
  Building2,
  CornerUpLeft,
  Crown,
  Droplets,
  FastForward,
  Gift,
  HelpCircle,
  Home,
  Lock,
  Palmtree,
  Pause,
  Plane,
  Play,
  Receipt,
  RotateCcw,
  ShieldAlert,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { COLORS, TILES, Tile, houseCost, rents } from '../boardData';
import { Action, State, netWorth, roll } from '../gameReducer';
import { CountryFlag } from './CountryFlag';
import { TokenBadge } from './TokenIcon';

const cell = (i: number) =>
  i <= 10 ? [11, 11 - i] : i <= 20 ? [21 - i, 1] : i <= 30 ? [1, i - 19] : [i - 29, 11];

const sideOf = (i: number): 'corner' | 'bottom' | 'left' | 'top' | 'right' => {
  if (i === 0 || i === 10 || i === 20 || i === 30) return 'corner';
  if (i < 10) return 'bottom';
  if (i < 20) return 'left';
  if (i < 30) return 'top';
  return 'right';
};

const PIP_POS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

// Exact X/Y cube rotation so face N faces straight out toward the viewer
const FACE_ROTATION: Record<number, [number, number]> = {
  1: [0, 0],
  2: [90, 0],
  3: [0, -90],
  4: [0, 90],
  5: [-90, 0],
  6: [0, 180],
};

function JailLogo({ className = 'size-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-label="Jail logo">
      <rect
        x="2"
        y="3"
        width="20"
        height="18"
        rx="3"
        fill="rgba(15,23,42,0.8)"
        stroke="#FBBF24"
        strokeWidth="1.7"
      />
      <line x1="7" y1="3.5" x2="7" y2="20.5" stroke="#FDE68A" strokeWidth="1.6" />
      <line x1="12" y1="3.5" x2="12" y2="20.5" stroke="#FDE68A" strokeWidth="1.6" />
      <line x1="17" y1="3.5" x2="17" y2="20.5" stroke="#FDE68A" strokeWidth="1.6" />
      <circle cx="12" cy="11" r="3" fill="#F59E0B" stroke="#1E293B" strokeWidth="1.2" />
      <rect x="10.8" y="12.5" width="2.4" height="3.2" rx="0.6" fill="#1E293B" />
    </svg>
  );
}

function DiceFacePips({ face }: { face: number }) {
  const pips = PIP_POS[face] ?? PIP_POS[1];
  return (
    <div className={`dice-face dice-face-${face}`}>
      {Array.from({ length: 9 }, (_, idx) => (
        <span
          key={idx}
          className={`size-1.5 rounded-full sm:size-2 ${
            pips.includes(idx)
              ? face === 1
                ? 'bg-rose-600 shadow-[0_0_4px_rgba(225,29,72,0.5)]'
                : 'bg-[#0f172a]'
              : 'bg-transparent'
          }`}
        />
      ))}
    </div>
  );
}

function Dice3D({
  value,
  rollTick,
  isRolling,
  isIdle,
  variant,
}: {
  value: number;
  rollTick: number;
  isRolling: boolean;
  isIdle: boolean;
  variant: 'a' | 'b';
}) {
  const [rx, ry] = FACE_ROTATION[value] ?? FACE_ROTATION[1];
  const spinX = variant === 'a' ? rollTick * 720 : -rollTick * 720;
  const spinY = variant === 'a' ? rollTick * 1080 : rollTick * 720;
  const spinZ = variant === 'a' ? rollTick * 360 : -rollTick * 360;

  return (
    <div
      className={`relative flex flex-col items-center transition-all duration-200 ${
        isIdle ? 'scale-90 opacity-25 blur-[0.8px]' : 'scale-100 opacity-100'
      }`}
    >
      {isRolling && (
        <div className="pointer-events-none absolute -inset-3 rounded-full bg-violet-500/35 blur-lg" />
      )}
      <div className={isRolling ? 'animate-dice-hop' : ''}>
        <div className="dice-scene">
          <div
            className="dice-cube"
            style={{
              transform: `rotateZ(${spinZ}deg) rotateX(${spinX + rx}deg) rotateY(${spinY + ry}deg)`,
            }}
          >
            <div className="dice-core" />
            <div className="dice-core" style={{ transform: 'rotateY(90deg)' }} />
            <div className="dice-core" style={{ transform: 'rotateX(90deg)' }} />
            {[1, 2, 3, 4, 5, 6].map((f) => (
              <DiceFacePips key={f} face={f} />
            ))}
          </div>
        </div>
      </div>
      <div
        className={`mt-1.5 h-2 w-10 rounded-full bg-black/65 blur-[3px] sm:w-12 ${
          isRolling ? 'animate-dice-shadow' : 'opacity-40'
        }`}
      />
    </div>
  );
}

function TileGlyph({ idx, name, group }: { idx: number; name: string; group: number }) {
  if (idx === 0) return <CornerUpLeft size={16} className="text-emerald-300" />;
  if (idx === 10) return <Lock size={15} className="text-amber-300" />;
  if (idx === 20) return <Palmtree size={16} className="text-cyan-300" />;
  if (idx === 30) return <ShieldAlert size={16} className="text-rose-300" />;
  if (group === 8) return <Plane size={14} className="text-sky-300" />;
  if (idx === 12) return <Zap size={14} className="text-amber-300" />;
  if (idx === 28) return <Droplets size={14} className="text-cyan-300" />;
  if (name === 'Chance') return <HelpCircle size={14} className="text-amber-300" />;
  if (name === 'Community') return <Gift size={14} className="text-fuchsia-300" />;
  if (name.endsWith('Tax')) return <Receipt size={14} className="text-rose-300" />;
  return null;
}

function tileSurface(t: Tile, idx: number, ownerColor?: string): string {
  if (ownerColor) {
    const groupTint = t.group >= 0 && t.group < 8 ? `${COLORS[t.group]}28` : 'rgba(99,102,241,0.22)';
    return `linear-gradient(155deg, ${ownerColor}45 0%, ${groupTint} 100%)`;
  }
  if (t.group >= 0 && t.group < 8) {
    const c = COLORS[t.group];
    return `linear-gradient(160deg, ${c}3d 0%, ${c}18 65%, rgba(20,25,40,0.92) 100%)`;
  }
  if (idx === 0) return 'linear-gradient(135deg, rgba(16,185,129,0.42), rgba(20,184,166,0.18))';
  if (idx === 10) return 'linear-gradient(135deg, rgba(51,65,85,0.6), rgba(30,41,59,0.9))';
  if (idx === 20) return 'linear-gradient(135deg, rgba(6,182,212,0.38), rgba(16,185,129,0.20))';
  if (idx === 30) return 'linear-gradient(135deg, rgba(244,63,94,0.42), rgba(220,38,38,0.18))';
  if (t.group === 8) return 'linear-gradient(150deg, rgba(56,189,248,0.28), rgba(99,102,241,0.18))';
  if (t.group === 9) return 'linear-gradient(150deg, rgba(34,211,238,0.26), rgba(245,158,11,0.16))';
  if (t.name === 'Chance') return 'linear-gradient(150deg, rgba(245,158,11,0.30), rgba(234,179,8,0.14))';
  if (t.name === 'Community') return 'linear-gradient(150deg, rgba(168,85,247,0.34), rgba(236,72,153,0.16))';
  if (t.name.endsWith('Tax')) return 'linear-gradient(150deg, rgba(244,63,94,0.28), rgba(249,115,22,0.14))';
  return 'linear-gradient(150deg, rgba(30,41,59,0.9), rgba(15,23,42,0.95))';
}

export default function Board({
  s,
  sel,
  mine,
  isHost,
  turnSecs,
  animSpeed,
  zoomed,
  pick,
  act,
  onSkipMove,
  onRematch,
}: {
  s: State;
  sel: number;
  mine: boolean;
  isHost: boolean;
  turnSecs: number;
  animSpeed: 'normal' | 'fast' | 'skip';
  zoomed?: boolean;
  pick: (i: number) => void;
  act: (a: Action) => void;
  onSkipMove?: () => void;
  onRematch?: () => void;
}) {
  const cur = s.players[s.turn];
  const winner = s.phase === 'OVER' ? s.players.find((x) => !x.out) : undefined;
  const landedTile = TILES[cur.pos];
  const mult = s.rules.x2Rent ? 2 : 1;

  const [diceAnim, setDiceAnim] = useState<{ d: [number, number]; tick: number }>({
    d: s.dice,
    tick: 0,
  });
  const prevPhase = useRef(s.phase);

  useLayoutEffect(() => {
    if (s.phase === 'ROLLING' && prevPhase.current !== 'ROLLING') {
      setDiceAnim((prev) => ({ d: s.dice, tick: prev.tick + 1 }));
    } else if (
      s.phase !== 'ROLLING' &&
      (diceAnim.d[0] !== s.dice[0] || diceAnim.d[1] !== s.dice[1])
    ) {
      setDiceAnim((prev) => ({ d: s.dice, tick: prev.tick }));
    }
    prevPhase.current = s.phase;
  }, [s.phase, s.dice]);

  const isRolling = s.phase === 'ROLLING';
  const isIdleDice = s.phase === 'ROLL';
  const showMatchIntro = s.log.length === 1 && s.turn === 0 && s.phase === 'ROLL';

  const landedHint =
    landedTile.group < 8
      ? `Rent $${rents(landedTile.price)[0] * mult} · Full Set $${rents(landedTile.price)[0] * 2 * mult} · House $${houseCost(landedTile.group)}`
      : landedTile.group === 8
        ? `Airport rent $${25 * mult}–$${200 * mult}`
        : `Utility ${4 * mult}× / ${10 * mult}× dice`;

  const speedClass = animSpeed === 'fast' ? 'speed-fast' : animSpeed === 'skip' ? 'speed-skip' : '';

  return (
    <div
      className={`animate-enter-board grid aspect-square gap-[3px] rounded-2xl border border-white/20 bg-gradient-to-br from-indigo-950/90 via-[#121629] to-fuchsia-950/80 p-1.5 shadow-[0_28px_95px_rgba(0,0,0,0.82),0_0_50px_rgba(139,92,246,0.22)] sm:p-2 ${speedClass} ${
        zoomed ? 'w-[680px] min-w-[680px]' : 'w-full max-w-[min(95vh,920px)]'
      }`}
      style={{
        gridTemplate:
          '1.35fr repeat(9, minmax(0, 1fr)) 1.35fr / 1.35fr repeat(9, minmax(0, 1fr)) 1.35fr',
      }}
    >
      {TILES.map((t, i) => {
        const [r, c] = cell(i);
        const side = sideOf(i);
        const d = s.own[i];
        const owner = d ? s.players[d.o] : undefined;
        const here = s.players.filter((p) => !p.out && p.pos === i);

        // Tile 10: Spacious 1.35fr × 1.35fr Jail corner with clear inside-jail vs visiting zone
        if (i === 10) {
          const inJail = here.filter((p) => p.jail > 0);
          const visiting = here.filter((p) => p.jail === 0);

          return (
            <button
              key={i}
              type="button"
              onClick={() => pick(i)}
              title="Jail / Just Visiting"
              style={{
                gridRow: r,
                gridColumn: c,
                background: tileSurface(t, i),
              }}
              className={`group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-[6px] border border-amber-400/40 p-1 text-[clamp(6.5px,0.85vw,10.5px)] leading-tight text-white transition-all hover:z-10 hover:scale-[1.03] ${
                sel === i ? 'z-10 ring-2 ring-white shadow-[0_0_20px_rgba(255,255,255,0.55)]' : ''
              }`}
            >
              {/* Top-Right Barred Jail Cell */}
              <div className="relative ml-auto flex h-[64%] w-[66%] flex-col items-center justify-between overflow-hidden rounded-[5px] border border-amber-400/80 bg-gradient-to-br from-amber-600/45 via-orange-700/35 to-rose-800/40 p-1 shadow-inner">
                <div className="flex items-center gap-0.5">
                  <JailLogo className="size-3.5 sm:size-4" />
                  <span className="text-[0.85em] font-black tracking-wide text-amber-200">JAIL</span>
                </div>

                <div className="relative z-10 flex flex-wrap items-center justify-center gap-0.5">
                  {inJail.map((p) => {
                    const idx = s.players.indexOf(p);
                    return (
                      <TokenBadge
                        key={idx}
                        color={p.color}
                        icon={p.icon}
                        size={inJail.length > 2 ? 13 : 16}
                        active={idx === s.turn}
                      />
                    );
                  })}
                </div>

                <div className="jail-bars pointer-events-none absolute inset-0 z-20" />
              </div>

              {/* Bottom-Left Visiting Walkway */}
              <div className="flex w-full items-end justify-between pt-0.5">
                <span className="text-[0.76em] font-bold uppercase tracking-wider text-slate-300">
                  Visit
                </span>
                <div className="flex flex-wrap items-center justify-end gap-0.5">
                  {visiting.map((p) => {
                    const idx = s.players.indexOf(p);
                    return (
                      <TokenBadge
                        key={idx}
                        color={p.color}
                        icon={p.icon}
                        size={visiting.length > 2 ? 13 : 16}
                        active={idx === s.turn}
                      />
                    );
                  })}
                </div>
              </div>
            </button>
          );
        }

        const isVertBand = side === 'left' || side === 'right';
        const hasBand = t.group >= 0 && t.group < 8;

        const bandEl = hasBand ? (
          <span
            className={`flex shrink-0 items-center justify-center gap-0.5 text-[9px] font-bold text-white ${
              isVertBand ? 'h-full w-[15%] flex-col' : 'h-[21%] w-full'
            }`}
            style={{
              background: `linear-gradient(135deg, ${COLORS[t.group]}, ${COLORS[t.group]}cc)`,
              boxShadow: `inset 0 1px 0 rgba(255,255,255,0.42), 0 0 14px ${COLORS[t.group]}66`,
            }}
          >
            {d && d.h > 0 && (
              d.h === 5 ? (
                <Building2 size={10} />
              ) : (
                <span className="inline-flex items-center gap-0.5 leading-none">
                  <Home size={9} />
                  {d.h}
                </span>
              )
            )}
          </span>
        ) : null;

        const orderBandFirst = side === 'bottom' || side === 'right';
        const displayName = i === 20 && s.rules.vacationCash ? 'Vacation' : t.name;

        return (
          <button
            key={i}
            type="button"
            onClick={() => pick(i)}
            title={t.name}
            style={{
              gridRow: r,
              gridColumn: c,
              background: tileSurface(t, i, owner?.color),
              boxShadow: owner
                ? `inset 0 0 0 1.5px ${owner.color}`
                : 'inset 0 1px 0 rgba(255,255,255,0.12)',
            }}
            className={`group relative flex min-w-0 overflow-hidden rounded-[6px] border border-white/15 text-[clamp(6.5px,0.85vw,11px)] leading-tight text-white transition-all hover:z-10 hover:scale-[1.03] hover:brightness-115 ${
              isVertBand ? 'flex-row' : 'flex-col'
            } ${
              sel === i
                ? 'z-10 ring-2 ring-white shadow-[0_0_20px_rgba(255,255,255,0.55)]'
                : ''
            } ${d?.m ? 'opacity-55 saturate-50' : ''}`}
          >
            {orderBandFirst && bandEl}

            <div className="relative flex min-w-0 flex-1 flex-col items-center justify-between p-0.5 text-center">
              <div className="flex w-full flex-1 flex-col items-center justify-center gap-0.5 px-0.5">
                {t.group === 8 && t.flag ? (
                  <div className="flex items-center gap-1">
                    <Plane size={11} className="text-sky-300" />
                    <CountryFlag code={t.flag} className="h-2.5 w-3.5 sm:h-3 sm:w-4" />
                  </div>
                ) : t.flag ? (
                  <CountryFlag code={t.flag} className="h-2.5 w-3.5 sm:h-3.5 sm:w-5" />
                ) : (
                  <TileGlyph idx={i} name={t.name} group={t.group} />
                )}

                <span
                  className={`max-w-full break-words leading-[1.06] font-bold tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] ${
                    displayName.length >= 10 ? 'text-[0.84em]' : ''
                  } ${side === 'corner' ? 'text-[1.04em] font-extrabold text-white' : 'text-white'}`}
                >
                  {displayName}
                </span>

                {t.price > 0 && (
                  <span className="tabular rounded bg-black/35 px-1 py-[0.5px] text-[0.88em] font-bold text-emerald-300">
                    ${t.price}
                  </span>
                )}
                {i === 0 && (
                  <span className="tabular rounded bg-emerald-500/25 px-1 text-[0.86em] font-bold text-emerald-200">
                    +${s.rules.doubleGo ? 400 : 200}
                  </span>
                )}
                {i === 20 && s.rules.vacationCash && s.pot > 0 && (
                  <span className="tabular rounded bg-cyan-500/30 px-1 text-[0.86em] font-bold text-cyan-200">
                    ${s.pot}
                  </span>
                )}
                {d?.m && (
                  <span className="rounded bg-rose-500/40 px-1 text-[8px] font-bold text-rose-100">
                    MORT
                  </span>
                )}
              </div>

              {here.length > 0 && (
                <div
                  className={`${
                    showMatchIntro ? 'animate-enter-token ' : ''
                  }flex flex-wrap items-center justify-center gap-0.5 pb-0.5`}
                >
                  {here.map((p) => {
                    const idx = s.players.indexOf(p);
                    return (
                      <TokenBadge
                        key={idx}
                        color={p.color}
                        icon={p.icon}
                        size={here.length > 2 ? 15 : 18}
                        active={idx === s.turn}
                      />
                    );
                  })}
                </div>
              )}

              {owner && (
                <span
                  className="absolute bottom-0 left-0 right-0 h-[3px]"
                  style={{ background: owner.color }}
                />
              )}
            </div>

            {!orderBandFirst && bandEl}
          </button>
        );
      })}

      {/* Center Stage Arena */}
      <div
        className="relative col-[2/11] row-[2/11] flex flex-col items-center justify-between overflow-hidden rounded-xl border border-white/15 bg-[#0f1426] p-3 text-center shadow-[inset_0_0_70px_rgba(0,0,0,0.65)] sm:p-5"
        style={{
          backgroundImage: `
            radial-gradient(circle at 50% 42%, ${cur.color}2b, transparent 58%),
            radial-gradient(circle at 15% 15%, rgba(56,189,248,0.12), transparent 40%),
            radial-gradient(circle at 85% 85%, rgba(236,72,153,0.12), transparent 42%)
          `,
        }}
      >
        {/* Top Bar */}
        <div className="flex w-full flex-wrap items-center justify-between gap-2 text-xs">
          <span
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 font-semibold backdrop-blur-md"
            style={{ boxShadow: `0 0 20px ${cur.color}38` }}
          >
            <TokenBadge color={cur.color} icon={cur.icon} size={18} />
            <span className="text-white">
              {winner ? `${winner.name} wins!` : `${cur.name}’s turn`}
            </span>
          </span>

          <div className="flex items-center gap-1.5">
            {s.rules.vacationCash && (
              <span className="tabular rounded-full border border-cyan-400/40 bg-cyan-500/20 px-2.5 py-1 font-bold text-cyan-200">
                Vacation Pot ${s.pot}
              </span>
            )}
            {s.turnEndsAt > 0 && s.phase !== 'OVER' && s.phase !== 'AUCTION' && (
              <span
                className={`tabular inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-bold ${
                  turnSecs <= 8
                    ? 'border-rose-400/45 bg-rose-500/25 text-rose-200'
                    : 'border-white/15 bg-white/10 text-slate-100'
                }`}
              >
                <Timer size={12} /> {turnSecs}s
              </span>
            )}
          </div>
        </div>

        {/* Center Crest, True 3D Dice & Action Dock */}
        <div className="animate-enter-up my-auto flex w-full max-w-md flex-col items-center gap-2.5 sm:gap-4">
          {showMatchIntro && (
            <div className="animate-enter-splash pointer-events-none rounded-full border border-emerald-400/45 bg-gradient-to-r from-emerald-500/25 via-indigo-500/25 to-fuchsia-500/25 px-3.5 py-1 text-[11px] font-bold tracking-wider text-emerald-200 shadow-[0_0_24px_rgba(16,185,129,0.28)]">
              Match Started — Roll to Begin!
            </div>
          )}

          <div className="flex flex-col items-center">
            <span className="mb-1 inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-gradient-to-r from-violet-500/20 via-fuchsia-500/20 to-amber-500/20 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.22em] text-amber-200">
              <Crown size={10} className="text-amber-300" /> Global Property Arena
            </span>
            <h1 className="display bg-gradient-to-r from-sky-200 via-white to-fuchsia-300 bg-clip-text text-[clamp(26px,4.4vw,56px)] font-black leading-none tracking-tight text-transparent drop-shadow-[0_6px_28px_rgba(168,85,247,0.45)]">
              MONOPOLY
            </h1>
            <div className="mt-1.5 h-[2px] w-36 rounded-full bg-gradient-to-r from-sky-400 via-violet-400 to-pink-400 opacity-75" />
          </div>

          {/* Real 3D Six-Faced Dice Cubes (dimmed/idle on ROLL so previous player's dice never mislead) */}
          <div className="relative flex flex-col items-center gap-1.5 py-1">
            <div className="flex items-center gap-6 sm:gap-7">
              <Dice3D
                value={diceAnim.d[0]}
                rollTick={diceAnim.tick}
                isRolling={isRolling}
                isIdle={isIdleDice}
                variant="a"
              />
              <Dice3D
                value={diceAnim.d[1]}
                rollTick={diceAnim.tick}
                isRolling={isRolling}
                isIdle={isIdleDice}
                variant="b"
              />
            </div>

            {isIdleDice && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="rounded-full border border-white/20 bg-[#0f1426]/85 px-3 py-1 text-[11px] font-bold tracking-wide text-slate-200 shadow-lg backdrop-blur-sm">
                  {mine ? 'Your Turn — Roll Dice' : `Waiting for ${cur.name}…`}
                </span>
              </div>
            )}

            {isRolling ? (
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-violet-300">
                Rolling 3D Dice…
              </span>
            ) : (
              !isIdleDice &&
              s.phase !== 'OVER' && (
                <div className="flex items-center gap-1.5">
                  <span className="tabular rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-white">
                    Rolled {s.dice[0] + s.dice[1]}
                  </span>
                  {s.dice[0] === s.dice[1] && (
                    <span className="rounded-full border border-amber-400/50 bg-amber-500/25 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
                      Doubles!
                    </span>
                  )}
                  {s.phase === 'MOVING' && isHost && onSkipMove && (
                    <button
                      type="button"
                      onClick={onSkipMove}
                      className="inline-flex items-center gap-1 rounded-full border border-violet-400/40 bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-200 hover:bg-violet-500/35"
                    >
                      <FastForward size={10} /> Skip
                    </button>
                  )}
                </div>
              )
            )}
          </div>

          {/* Embedded Center Controls (sm+) */}
          <div className="hidden w-full flex-col items-center gap-2 sm:flex">
            {s.phase === 'OVER' && winner && (
              <div className="card flex w-full flex-wrap items-center justify-between gap-2.5 border-amber-400/40 bg-amber-500/20 px-4 py-3">
                <div className="flex items-center gap-2">
                  <Trophy size={20} className="text-amber-300" />
                  <span className="font-bold text-white">{winner.name} wins!</span>
                  <span className="tabular text-xs font-semibold text-emerald-300">
                    (${netWorth(s, s.players.indexOf(winner)).toLocaleString()} NW)
                  </span>
                </div>
                {isHost && onRematch && (
                  <button
                    type="button"
                    onClick={onRematch}
                    className="btn inline-flex items-center gap-1.5 py-1.5 text-xs"
                  >
                    <RotateCcw size={13} /> Rematch
                  </button>
                )}
              </div>
            )}

            {s.phase === 'ROLL' && mine && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  className="btn px-6 py-2.5 text-sm font-bold"
                  onClick={() => act(roll())}
                >
                  Roll Dice
                </button>
                {cur.jail > 0 && (
                  <>
                    <button
                      type="button"
                      className="btn-outline text-xs"
                      disabled={cur.cash < 50}
                      onClick={() => act({ type: 'BAIL' })}
                    >
                      Pay $50 Bail
                    </button>
                    <button
                      type="button"
                      className="btn-outline text-xs"
                      disabled={cur.free <= 0}
                      onClick={() => act({ type: 'CARD' })}
                    >
                      Use Card ({cur.free})
                    </button>
                  </>
                )}
              </div>
            )}

            {s.phase === 'BUY' && mine && (
              <div className="card w-full space-y-2 border-white/20 bg-[#171d32]/95 p-3">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    {landedTile.flag && <CountryFlag code={landedTile.flag} className="h-4 w-5.5" />}
                    {landedTile.group < 8 && (
                      <span
                        className="size-3 rounded-sm"
                        style={{ background: COLORS[landedTile.group] }}
                      />
                    )}
                    <b className="text-sm text-white">{landedTile.name}</b>
                  </div>
                  <span className="tabular font-bold text-emerald-400">${landedTile.price}</span>
                </div>
                <p className="text-[11px] text-slate-300">{landedHint}</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="btn-emerald flex-1 py-1.5 text-xs"
                    disabled={cur.cash < landedTile.price}
                    onClick={() => act({ type: 'BUY' })}
                  >
                    Buy for ${landedTile.price}
                  </button>
                  <button
                    type="button"
                    className="btn-outline py-1.5 text-xs"
                    onClick={() => act({ type: 'PASS' })}
                  >
                    {s.rules.auctions ? 'Auction' : 'Pass'}
                  </button>
                </div>
              </div>
            )}

            {s.phase === 'END' && mine && cur.cash >= 0 && (
              <button
                type="button"
                className="btn px-6 py-2.5 text-sm font-bold"
                onClick={() => act({ type: 'END' })}
              >
                {s.dbl && !cur.jail ? 'Roll Again (Doubles!)' : 'End Turn'}
              </button>
            )}

            {cur.cash < 0 && s.phase !== 'ROLLING' && s.phase !== 'MOVING' && s.phase !== 'AUCTION' && mine && (
              <div className="flex items-center gap-2 rounded-lg border border-rose-500/45 bg-rose-500/20 px-3 py-1.5 text-xs text-rose-100">
                <span>Owe ${Math.abs(cur.cash)} — sell/mortgage or</span>
                <button
                  type="button"
                  className="btn-danger px-2.5 py-1 text-xs"
                  onClick={() => act({ type: 'BANKRUPT' })}
                >
                  Bankrupt
                </button>
              </div>
            )}
          </div>

          <div className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs text-slate-100 backdrop-blur-md">
            {s.lastEvent}
          </div>
        </div>

        {/* Bottom Rule Pills */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] text-slate-300">
          {s.rules.auctions && <span className="rounded-full border border-violet-400/25 bg-violet-500/15 px-2 py-0.5">Auctions</span>}
          {s.rules.evenBuild && <span className="rounded-full border border-sky-400/25 bg-sky-500/15 px-2 py-0.5">Even Build</span>}
          {s.rules.doubleGo && <span className="rounded-full border border-emerald-400/25 bg-emerald-500/15 px-2 py-0.5">2× GO</span>}
          {s.rules.x2Rent && <span className="rounded-full border border-amber-400/25 bg-amber-500/15 px-2 py-0.5">2× Rent</span>}
          {s.rules.noJailRent && <span className="rounded-full border border-rose-400/25 bg-rose-500/15 px-2 py-0.5">No Jail Rent</span>}
          {s.rules.turnTimer > 0 && <span className="rounded-full border border-cyan-400/25 bg-cyan-500/15 px-2 py-0.5">{s.rules.turnTimer}s Clock</span>}
        </div>

        {/* Pause Overlay inside Center Table */}
        {s.paused && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 rounded-xl bg-[#090b14]/82 p-4 backdrop-blur-md">
            <div className="flex size-12 items-center justify-center rounded-full border border-amber-400/40 bg-amber-500/20 text-amber-300">
              <Pause size={22} />
            </div>
            <h3 className="display text-2xl font-extrabold text-white">Match Paused</h3>
            <p className="text-xs text-slate-300">
              {isHost ? 'Timers and AI turns are frozen.' : 'Waiting for the host to resume.'}
            </p>
            {isHost && (
              <button
                type="button"
                className="btn inline-flex items-center gap-1.5 px-5 py-2"
                onClick={() => act({ type: 'PAUSE_TOGGLE' })}
              >
                <Play size={14} /> Resume Match
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
