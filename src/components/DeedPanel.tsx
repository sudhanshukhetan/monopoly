import { COLORS, TILES, houseCost, rents } from '../boardData';
import { Action, State, canBuild, canMort, canSell, fullSet } from '../gameReducer';
import { COUNTRY_NAMES, CountryFlag } from './CountryFlag';

export function DeedPanel({
  s,
  sel,
  mine,
  pick,
  act,
}: {
  s: State;
  sel: number;
  mine: boolean;
  pick: (i: number) => void;
  act: (a: Action) => void;
}) {
  const t = TILES[sel];
  const d = s.own[sel];
  const owner = d ? s.players[d.o] : undefined;
  const myProps = Object.keys(s.own)
    .map(Number)
    .filter((i) => s.own[i].o === s.turn);

  const mult = s.rules.x2Rent ? 2 : 1;
  const rentRows = t.group < 8 ? rents(t.price).map((v) => v * mult) : [];

  return (
    <div className="space-y-3">
      {t.price > 0 ? (
        <div className="card overflow-hidden">
          {t.group < 8 ? (
            <div
              className="px-3.5 py-2 text-white"
              style={{
                background: `linear-gradient(135deg, ${COLORS[t.group]}, ${COLORS[t.group]}cc)`,
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {t.flag && <CountryFlag code={t.flag} className="h-4 w-5.5" />}
                  <div>
                    <b className="display text-base font-bold drop-shadow-xs">{t.name}</b>
                    {t.flag && (
                      <div className="text-[10px] font-medium text-white/85">
                        {COUNTRY_NAMES[t.flag]}
                      </div>
                    )}
                  </div>
                </div>
                <span className="tabular rounded bg-black/25 px-2 py-0.5 text-xs font-bold">
                  ${t.price}
                </span>
              </div>
            </div>
          ) : (
            <div className="border-b border-white/10 bg-white/[0.04] px-3.5 py-2">
              <div className="flex items-center justify-between">
                <b className="display text-base font-bold text-white">{t.name}</b>
                <span className="tabular text-xs font-bold text-emerald-400">${t.price}</span>
              </div>
            </div>
          )}

          <div className="space-y-2.5 p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Owner</span>
              {owner ? (
                <span className="font-semibold" style={{ color: owner.color }}>
                  ● {owner.name}
                  {t.group < 8 && d
                    ? ` · ${d.h === 5 ? 'Hotel' : d.h === 1 ? '1 house' : `${d.h} houses`}`
                    : ''}
                  {d?.m ? ' (Mortgaged)' : ''}
                </span>
              ) : (
                <span className="font-semibold text-emerald-400">Available</span>
              )}
            </div>

            {t.group < 8 ? (
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-white/10 pt-2 tabular text-slate-300">
                <span className="text-slate-400">Base / Set</span>
                <span className="text-right font-semibold text-white">
                  ${rentRows[0]} / ${rentRows[0] * 2}
                </span>
                <span className="text-slate-400">1 / 2 Houses</span>
                <span className="text-right font-semibold text-white">
                  ${rentRows[1]} / ${rentRows[2]}
                </span>
                <span className="text-slate-400">3 / 4 Houses</span>
                <span className="text-right font-semibold text-white">
                  ${rentRows[3]} / ${rentRows[4]}
                </span>
                <span className="text-slate-400">Hotel</span>
                <span className="text-right font-semibold text-emerald-400">${rentRows[5]}</span>
                <span className="text-slate-400">House cost</span>
                <span className="text-right font-semibold text-white">${houseCost(t.group)}</span>
                <span className="text-slate-400">Mortgage / Redeem</span>
                <span className="text-right font-semibold text-white">
                  ${t.price / 2} / ${Math.ceil(t.price * 0.55)}
                </span>
              </div>
            ) : t.group === 8 ? (
              <div className="space-y-1 border-t border-white/10 pt-2 tabular">
                <div className="flex justify-between">
                  <span className="text-slate-400">1 / 2 / 3 / 4 Airports</span>
                  <span className="font-semibold text-white">
                    ${25 * mult} / ${50 * mult} / ${100 * mult} / ${200 * mult}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Mortgage / Redeem</span>
                  <span className="font-semibold text-white">
                    ${t.price / 2} / ${Math.ceil(t.price * 0.55)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-1 border-t border-white/10 pt-2 tabular">
                <div className="flex justify-between">
                  <span className="text-slate-400">1 / 2 Utilities</span>
                  <span className="font-semibold text-white">
                    {4 * mult}× / {10 * mult}× dice
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Mortgage / Redeem</span>
                  <span className="font-semibold text-white">
                    ${t.price / 2} / ${Math.ceil(t.price * 0.55)}
                  </span>
                </div>
              </div>
            )}

            {d?.o === s.turn && s.phase !== 'ROLLING' && s.phase !== 'MOVING' && s.phase !== 'AUCTION' && (
              <div className="flex flex-wrap gap-1.5 border-t border-white/10 pt-2.5">
                {t.group < 8 && (
                  <>
                    <button
                      type="button"
                      className="btn-emerald flex-1 py-1.5 text-xs"
                      disabled={!mine || !canBuild(s, sel)}
                      onClick={() => act({ type: 'BUILD', i: sel })}
                    >
                      Build (-${houseCost(t.group)})
                    </button>
                    <button
                      type="button"
                      className="btn-outline flex-1 py-1.5 text-xs"
                      disabled={!mine || !canSell(s, sel)}
                      onClick={() => act({ type: 'SELL', i: sel })}
                    >
                      Sell (+${houseCost(t.group) / 2})
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="btn-outline flex-1 py-1.5 text-xs"
                  disabled={!mine || !canMort(s, sel)}
                  onClick={() => act({ type: 'MORT', i: sel })}
                >
                  {d.m ? `Redeem ($${Math.ceil(t.price * 0.55)})` : `Mortgage (+$${t.price / 2})`}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="card p-3.5 text-xs text-slate-300">
          <b className="display text-sm text-white">{t.name}</b>
          <p className="mt-1 text-slate-400">
            {t.name === 'GO'
              ? `Collect $${s.rules.doubleGo ? 400 : 200} when landing${s.rules.doubleGo ? ' ($200 passing)' : ' or passing'}.`
              : t.name === 'Free Parking'
                ? s.rules.vacationCash
                  ? `Vacation pot currently holds $${s.pot}.`
                  : 'Safe corner — no fee or action.'
                : t.name === 'Jail'
                  ? 'Just visiting, or held until doubles, $50 bail, or Jail Free card.'
                  : t.name === 'Go To Jail'
                    ? 'Moves directly to Jail without collecting GO.'
                    : 'Click any tile on the board to inspect its deed and actions.'}
          </p>
        </div>
      )}

      {myProps.length > 0 && (
        <div className="card p-3">
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>{s.players[s.turn].name}’s Portfolio ({myProps.length})</span>
            <span>Select</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {myProps.map((idx) => {
              const prop = TILES[idx];
              const deed = s.own[idx];
              const hasSet = fullSet(s, prop.group, s.turn);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => pick(idx)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] transition-all ${
                    sel === idx
                      ? 'border-violet-400 bg-violet-500/20 font-semibold text-white'
                      : 'border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/10'
                  } ${deed.m ? 'opacity-50 line-through' : ''}`}
                  title={`${prop.name}${hasSet ? ' (Full set)' : ''}`}
                >
                  <span
                    className="size-2 rounded-full"
                    style={{ background: prop.group < 8 ? COLORS[prop.group] : '#8b5cf6' }}
                  />
                  {prop.flag && <CountryFlag code={prop.flag} className="h-2.5 w-3.5" />}
                  <span>{prop.name}</span>
                  {deed.h > 0 && (
                    <span className="font-bold text-emerald-400">
                      {deed.h === 5 ? 'H' : deed.h}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
