import { useState } from 'react';
import { ArrowLeftRight, X } from 'lucide-react';
import { COLORS, TILES } from '../boardData';
import { Action, State, TradeOffer, canTradeProp, tradeValid } from '../gameReducer';
import { CountryFlag } from './CountryFlag';
import { TokenBadge } from './TokenIcon';

function PropPickerList({
  s,
  ownerIdx,
  selected,
  onToggle,
}: {
  s: State;
  ownerIdx: number;
  selected: number[];
  onToggle: (idx: number) => void;
}) {
  const props = Object.keys(s.own)
    .map(Number)
    .filter((i) => canTradeProp(s, i, ownerIdx));

  if (props.length === 0) {
    return <p className="text-xs italic text-slate-500">No tradeable deeds (sell buildings first)</p>;
  }

  return (
    <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
      {props.map((idx) => {
        const t = TILES[idx];
        const d = s.own[idx];
        const active = selected.includes(idx);
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onToggle(idx)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium transition-all ${
              active
                ? 'border-violet-400 bg-violet-500/25 text-white shadow-[0_0_10px_rgba(139,92,246,0.28)]'
                : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            <span
              className="size-2.5 rounded-full"
              style={{ background: t.group < 8 ? COLORS[t.group] : '#8b5cf6' }}
            />
            {t.flag && <CountryFlag code={t.flag} className="h-2.5 w-3.5" />}
            <span>{t.name}</span>
            <span className="tabular text-emerald-400">${t.price}</span>
            {d.m && <span className="text-[10px] font-bold text-rose-400">[M]</span>}
          </button>
        );
      })}
    </div>
  );
}

function TradeSummaryList({
  s,
  cash,
  props,
  free,
}: {
  s: State;
  cash: number;
  props: number[];
  free: number;
}) {
  const empty = cash === 0 && props.length === 0 && free === 0;
  if (empty) return <p className="text-xs italic text-slate-500">Nothing</p>;
  return (
    <ul className="space-y-1.5 text-xs">
      {cash > 0 && <li className="tabular font-bold text-emerald-400">${cash.toLocaleString()} cash</li>}
      {free > 0 && <li className="font-semibold text-amber-300">{free}× Get Out of Jail Free</li>}
      {props.map((idx) => {
        const t = TILES[idx];
        const d = s.own[idx];
        return (
          <li key={idx} className="flex items-center gap-1.5 text-slate-200">
            <span
              className="size-2.5 rounded-full"
              style={{ background: t.group < 8 ? COLORS[t.group] : '#8b5cf6' }}
            />
            {t.flag && <CountryFlag code={t.flag} className="h-2.5 w-3.5" />}
            <span>{t.name}</span>
            <span className="tabular text-slate-400">(${t.price})</span>
            {d?.m && <span className="text-[10px] font-bold text-rose-400">Mortgaged</span>}
          </li>
        );
      })}
    </ul>
  );
}

export function TradeModal({
  s,
  myIdx,
  initialTarget,
  onClose,
  act,
}: {
  s: State;
  myIdx: number;
  initialTarget?: number;
  onClose: () => void;
  act: (a: Action) => void;
}) {
  const opponents = s.players
    .map((p, idx) => ({ p, idx }))
    .filter(({ p, idx }) => !p.out && idx !== myIdx);

  const defaultTarget =
    initialTarget !== undefined && initialTarget !== myIdx && !s.players[initialTarget]?.out
      ? initialTarget
      : opponents[0]?.idx ?? -1;

  const [target, setTarget] = useState(defaultTarget);
  const [offerCash, setOfferCash] = useState(0);
  const [reqCash, setReqCash] = useState(0);
  const [offerProps, setOfferProps] = useState<number[]>([]);
  const [reqProps, setReqProps] = useState<number[]>([]);
  const [offerFree, setOfferFree] = useState(0);
  const [reqFree, setReqFree] = useState(0);

  if (s.trade) {
    const t = s.trade;
    const fromP = s.players[t.from];
    const toP = s.players[t.to];
    const amRecipient = myIdx === t.to;
    const amSender = myIdx === t.from;

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
        <div className="card w-full max-w-lg overflow-hidden border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.75)]">
          <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <ArrowLeftRight size={17} />
              <h3 className="display text-lg font-bold">Trade Proposal</h3>
            </div>
            <button type="button" onClick={onClose} className="opacity-80 hover:opacity-100">
              <X size={18} />
            </button>
          </div>

          <div className="space-y-4 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="mb-2 flex items-center gap-2 border-b border-white/10 pb-2">
                  <TokenBadge color={fromP.color} icon={fromP.icon} size={24} />
                  <span className="text-sm font-bold text-white">{fromP.name} offers</span>
                </div>
                <TradeSummaryList s={s} cash={t.offerCash} props={t.offerProps} free={t.offerFree} />
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="mb-2 flex items-center gap-2 border-b border-white/10 pb-2">
                  <TokenBadge color={toP.color} icon={toP.icon} size={24} />
                  <span className="text-sm font-bold text-white">{toP.name} gives</span>
                </div>
                <TradeSummaryList s={s} cash={t.reqCash} props={t.reqProps} free={t.reqFree} />
              </div>
            </div>

            {amRecipient ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-emerald flex-1"
                  onClick={() => {
                    act({ type: 'TRADE_ACCEPT' });
                    onClose();
                  }}
                >
                  Accept Trade
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => {
                    setTarget(t.from);
                    setOfferCash(t.reqCash);
                    setOfferProps(t.reqProps);
                    setOfferFree(t.reqFree);
                    setReqCash(t.offerCash);
                    setReqProps(t.offerProps);
                    setReqFree(t.offerFree);
                    act({ type: 'TRADE_DECLINE' });
                  }}
                >
                  Counter
                </button>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => {
                    act({ type: 'TRADE_DECLINE' });
                    onClose();
                  }}
                >
                  Decline
                </button>
              </div>
            ) : amSender ? (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-xs text-slate-300">
                <span>Waiting for {toP.name} to respond…</span>
                <button
                  type="button"
                  className="btn-danger py-1 text-xs"
                  onClick={() => {
                    act({ type: 'TRADE_CANCEL' });
                    onClose();
                  }}
                >
                  Cancel Offer
                </button>
              </div>
            ) : (
              <p className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-center text-xs text-slate-300">
                Negotiation in progress between {fromP.name} and {toP.name}.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (myIdx < 0 || opponents.length === 0) return null;
  const me = s.players[myIdx];
  const them = s.players[target] ?? opponents[0].p;
  const targetIdx = s.players[target] ? target : opponents[0].idx;

  const toggle = (list: number[], setList: (v: number[]) => void, idx: number) =>
    setList(list.includes(idx) ? list.filter((x) => x !== idx) : [...list, idx]);

  const draft: TradeOffer = {
    from: myIdx,
    to: targetIdx,
    offerCash,
    offerProps,
    offerFree,
    reqCash,
    reqProps,
    reqFree,
  };
  const valid = tradeValid(s, draft);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div className="card w-full max-w-2xl overflow-hidden border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.75)]">
        <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <ArrowLeftRight size={17} />
            <h3 className="display text-lg font-bold">Propose Trade</h3>
          </div>
          <button type="button" onClick={onClose} className="opacity-80 hover:opacity-100">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-400">Trading with:</span>
            {opponents.map(({ p, idx }) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setTarget(idx);
                  setReqCash(0);
                  setReqProps([]);
                  setReqFree(0);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold transition-all ${
                  targetIdx === idx
                    ? 'border-violet-400 bg-violet-500/25 text-white'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <span className="size-2 rounded-full" style={{ background: p.color }} />
                <span>{p.name}</span>
                {p.bot && <span className="text-[10px] opacity-70">BOT</span>}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <div className="flex items-center gap-2">
                  <TokenBadge color={me.color} icon={me.icon} size={22} />
                  <span className="text-sm font-bold text-white">You offer</span>
                </div>
                <span className="tabular text-xs text-emerald-400">${me.cash.toLocaleString()}</span>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-300">
                  <span>Cash</span>
                  <b className="tabular text-emerald-400">${offerCash}</b>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, me.cash)}
                  step={10}
                  value={offerCash}
                  onChange={(e) => setOfferCash(+e.target.value)}
                  className="w-full accent-violet-500"
                />
                <input
                  type="number"
                  min={0}
                  max={Math.max(0, me.cash)}
                  value={offerCash}
                  onChange={(e) => setOfferCash(Math.max(0, Math.min(me.cash, +e.target.value || 0)))}
                  className="field tabular mt-1 w-full py-1 text-xs"
                />
              </div>

              <div>
                <div className="mb-1.5 text-xs font-semibold text-slate-300">Your Deeds</div>
                <PropPickerList
                  s={s}
                  ownerIdx={myIdx}
                  selected={offerProps}
                  onToggle={(idx) => toggle(offerProps, setOfferProps, idx)}
                />
              </div>

              {me.free > 0 && (
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>Jail Free Cards ({me.free})</span>
                  <input
                    type="number"
                    min={0}
                    max={me.free}
                    value={offerFree}
                    onChange={(e) => setOfferFree(Math.max(0, Math.min(me.free, +e.target.value || 0)))}
                    className="field tabular w-16 py-0.5 text-xs"
                  />
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <div className="flex items-center gap-2">
                  <TokenBadge color={them.color} icon={them.icon} size={22} />
                  <span className="text-sm font-bold text-white">You request</span>
                </div>
                <span className="tabular text-xs text-emerald-400">${them.cash.toLocaleString()}</span>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-300">
                  <span>Cash</span>
                  <b className="tabular text-emerald-400">${reqCash}</b>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, them.cash)}
                  step={10}
                  value={reqCash}
                  onChange={(e) => setReqCash(+e.target.value)}
                  className="w-full accent-violet-500"
                />
                <input
                  type="number"
                  min={0}
                  max={Math.max(0, them.cash)}
                  value={reqCash}
                  onChange={(e) => setReqCash(Math.max(0, Math.min(them.cash, +e.target.value || 0)))}
                  className="field tabular mt-1 w-full py-1 text-xs"
                />
              </div>

              <div>
                <div className="mb-1.5 text-xs font-semibold text-slate-300">{them.name}’s Deeds</div>
                <PropPickerList
                  s={s}
                  ownerIdx={targetIdx}
                  selected={reqProps}
                  onToggle={(idx) => toggle(reqProps, setReqProps, idx)}
                />
              </div>

              {them.free > 0 && (
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>Jail Free Cards ({them.free})</span>
                  <input
                    type="number"
                    min={0}
                    max={them.free}
                    value={reqFree}
                    onChange={(e) => setReqFree(Math.max(0, Math.min(them.free, +e.target.value || 0)))}
                    className="field tabular w-16 py-0.5 text-xs"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-white/10 pt-3">
            <button type="button" className="btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn"
              disabled={!valid}
              onClick={() => {
                act({ type: 'TRADE_OFFER', trade: draft });
                onClose();
              }}
            >
              Send Offer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
