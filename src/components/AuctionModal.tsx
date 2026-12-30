import { useState } from 'react';
import { Gavel, Timer } from 'lucide-react';
import { COLORS, TILES, rents } from '../boardData';
import { Action, State } from '../gameReducer';
import { COUNTRY_NAMES, CountryFlag } from './CountryFlag';
import { TokenBadge } from './TokenIcon';

export function AuctionModal({
  s,
  myIdx,
  now,
  act,
}: {
  s: State;
  myIdx: number;
  now: number;
  act: (a: Action) => void;
}) {
  const auc = s.auction;
  const [custom, setCustom] = useState('');
  if (!auc) return null;

  const tile = TILES[auc.tile];
  const minBid = auc.bid === 0 ? 10 : auc.bid + 1;
  const me = myIdx >= 0 ? s.players[myIdx] : undefined;
  const canAct = Boolean(me && !me.out && !auc.passed[myIdx] && auc.bidder !== myIdx);
  const secsLeft = Math.max(0, Math.ceil((auc.endsAt - now) / 1000));
  const pct = Math.max(0, Math.min(100, ((auc.endsAt - now) / 12000) * 100));
  const leader = auc.bidder >= 0 ? s.players[auc.bidder] : undefined;
  const mult = s.rules.x2Rent ? 2 : 1;
  const r = tile.group < 8 ? rents(tile.price).map((v) => v * mult) : [];

  const bidAmount = (inc: number) => (auc.bid === 0 ? inc : auc.bid + inc);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div className="card w-full max-w-md overflow-hidden border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.75)]">
        <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <Gavel size={18} />
            <h3 className="display text-lg font-bold">Live Property Auction</h3>
          </div>
          <span className="tabular inline-flex items-center gap-1 rounded-full bg-black/30 px-2.5 py-0.5 text-xs font-bold">
            <Timer size={13} />
            {secsLeft}s
          </span>
        </div>

        <div className="h-1.5 w-full bg-white/10">
          <div
            className="h-full bg-gradient-to-r from-amber-400 to-rose-500 transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="space-y-4 p-4">
          <div className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.04]">
            {tile.group < 8 && (
              <div
                className="h-2.5 w-full"
                style={{ background: COLORS[tile.group], boxShadow: `0 0 12px ${COLORS[tile.group]}88` }}
              />
            )}
            <div className="flex items-center justify-between px-3.5 py-2.5">
              <div>
                <div className="flex items-center gap-2">
                  {tile.flag && <CountryFlag code={tile.flag} className="h-4 w-5.5" />}
                  <div className="display text-base font-bold text-white">{tile.name}</div>
                  {tile.flag && (
                    <span className="text-[11px] text-slate-400">({COUNTRY_NAMES[tile.flag]})</span>
                  )}
                </div>
                <div className="text-xs text-slate-400">
                  {tile.group < 8
                    ? `Rent $${r[0]} · Set $${r[0] * 2} · Hotel $${r[5]}`
                    : tile.group === 8
                      ? `Airport · Rent $${25 * mult}–$${200 * mult}`
                      : `Utility · ${4 * mult}× / ${10 * mult}× dice`}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">List</div>
                <div className="tabular font-bold text-emerald-400">${tile.price}</div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Current Bid</div>
              <div className="tabular display text-3xl font-extrabold text-emerald-400">
                {auc.bid > 0 ? `$${auc.bid}` : 'No bids'}
              </div>
            </div>
            {leader ? (
              <div className="flex items-center gap-2 text-right">
                <TokenBadge color={leader.color} icon={leader.icon} size={28} active />
                <span className="text-sm font-bold text-white">{leader.name}</span>
              </div>
            ) : (
              <span className="text-xs text-slate-400">Starts at $10</span>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {s.players.map((pl, idx) => {
              if (pl.out) return null;
              const isLeader = auc.bidder === idx;
              const folded = auc.passed[idx];
              return (
                <span
                  key={idx}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs ${
                    isLeader
                      ? 'border-emerald-400/50 bg-emerald-500/20 font-semibold text-emerald-200'
                      : folded
                        ? 'border-white/5 bg-white/[0.02] text-slate-500 line-through'
                        : 'border-white/10 bg-white/5 text-slate-200'
                  }`}
                >
                  <span className="size-2 rounded-full" style={{ background: pl.color }} />
                  {pl.name}
                  {isLeader ? ' ★' : ''}
                </span>
              );
            })}
          </div>

          {canAct && me ? (
            <div className="space-y-2.5 border-t border-white/10 pt-3">
              <div className="grid grid-cols-4 gap-1.5">
                {[10, 25, 50, 100].map((inc) => {
                  const target = bidAmount(inc);
                  return (
                    <button
                      key={inc}
                      type="button"
                      className="btn-emerald tabular py-2 text-xs"
                      disabled={me.cash < target}
                      onClick={() => act({ type: 'BID', p: myIdx, amt: target })}
                    >
                      ${target}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2">
                <input
                  type="number"
                  min={minBid}
                  max={me.cash}
                  className="field tabular flex-1 text-sm"
                  placeholder={`Custom ($${minBid}+)`}
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                />
                <button
                  type="button"
                  className="btn"
                  disabled={!custom || +custom < minBid || +custom > me.cash || !Number.isInteger(+custom)}
                  onClick={() => {
                    act({ type: 'BID', p: myIdx, amt: +custom });
                    setCustom('');
                  }}
                >
                  Bid
                </button>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => act({ type: 'AUCTION_PASS', p: myIdx })}
                >
                  Fold
                </button>
              </div>
              <div className="tabular text-right text-[11px] text-slate-400">
                Available cash: <span className="text-emerald-400">${me.cash.toLocaleString()}</span>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-center text-xs font-medium text-slate-300">
              {auc.bidder === myIdx
                ? 'You hold the highest bid — waiting for other players.'
                : me && auc.passed[myIdx]
                  ? 'You folded from this auction.'
                  : 'Auction in progress…'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
