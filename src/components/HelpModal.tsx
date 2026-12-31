import { HelpCircle, X } from 'lucide-react';
import { Rules } from '../gameReducer';

export function HelpModal({
  rules,
  onClose,
}: {
  rules: Rules;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="card flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden border-white/15 shadow-[0_24px_75px_rgba(0,0,0,0.8)]">
        <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <HelpCircle size={18} />
            <h3 className="display text-lg font-bold">How to Play &amp; Rules</h3>
          </div>
          <button type="button" onClick={onClose} className="opacity-85 hover:opacity-100">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-4 text-xs leading-relaxed text-slate-300">
          <section className="space-y-1.5">
            <h4 className="font-bold uppercase tracking-wider text-violet-300">Core Gameplay</h4>
            <p>
              Roll the 3D dice to move around the 40-tile world board. Buy unowned cities, airports, and utilities
              to collect rent when rivals land on them. Last player with cash and assets remaining wins!
            </p>
            <ul className="list-disc space-y-1 pl-4 text-slate-300">
              <li>
                <b>Doubles:</b> Rolling doubles grants another roll — unless you roll doubles 3 times in a row,
                which sends you straight to Jail.
              </li>
              <li>
                <b>Full Country Sets (Houses &amp; Hotel):</b> Own all cities in a country color group to double base
                rent and unlock <b>Build</b> in the Deed Inspector (1–4 houses, then a Hotel).
              </li>
              <li>
                <b>4 Airports:</b> Own 1, 2, 3, or all 4 international airports (`DEL`, `MUC`, `CDG`, `JFK`) to scale
                rent from `$25` up to `$200`.
              </li>
              <li>
                <b>Trading &amp; Mortgaging:</b> Propose trades anytime outside rolls/auctions for cash, unbuilt deeds,
                or Jail Free cards. Mortgage unbuilt deeds for 50% value and redeem at 55%.
              </li>
            </ul>
          </section>

          <section className="space-y-1.5 border-t border-white/10 pt-3">
            <h4 className="font-bold uppercase tracking-wider text-emerald-300">Active Match Rules</h4>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
                Starting Cash: <b className="text-white">${rules.startCash.toLocaleString()}</b>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
                Turn Timer: <b className="text-white">{rules.turnTimer ? `${rules.turnTimer}s` : 'Off'}</b>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
                Property Auctions: <b className="text-white">{rules.auctions ? 'On' : 'Off'}</b>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
                Even Build Rule: <b className="text-white">{rules.evenBuild ? 'On' : 'Off'}</b>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
                2× Cash on GO: <b className="text-white">{rules.doubleGo ? 'On ($400)' : 'Off ($200)'}</b>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
                2× Global Rent: <b className="text-white">{rules.x2Rent ? 'On' : 'Off'}</b>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
                No Rent in Jail: <b className="text-white">{rules.noJailRent ? 'On' : 'Off'}</b>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
                Vacation Cash Pot: <b className="text-white">{rules.vacationCash ? 'On' : 'Off'}</b>
              </div>
            </div>
          </section>

          <section className="space-y-1 border-t border-white/10 pt-3">
            <h4 className="font-bold uppercase tracking-wider text-sky-300">Controls &amp; Shortcuts</h4>
            <p>
              Press <kbd className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-white">Space</kbd> on
              your turn to roll or end turn. Use the top utility bar to adjust animation speed (<b>1× / 2× / Skip</b>),
              pause/resume the match, mute sound, or zoom the board on mobile.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
