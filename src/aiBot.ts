import { TILES, groupOf, houseCost } from './boardData';
import {
  Action,
  State,
  TradeOffer,
  canBuild,
  canMort,
  canSell,
  fullSet,
  roll,
} from './gameReducer';

function tileStrategicMultiplier(s: State, tileIdx: number, playerIdx: number, aggressive: boolean): number {
  const t = TILES[tileIdx];
  const others = groupOf(t.group).filter((i) => i !== tileIdx);
  if (t.group >= 8) return aggressive ? 1.1 : 0.95;
  const mineCount = others.filter((i) => s.own[i]?.o === playerIdx).length;
  if (mineCount === others.length) return aggressive ? 1.75 : 1.5; // completes monopoly
  const oppOwner = others[0] !== undefined ? s.own[others[0]]?.o : undefined;
  if (oppOwner !== undefined && oppOwner !== playerIdx && others.every((i) => s.own[i]?.o === oppOwner)) {
    return aggressive ? 1.4 : 1.2; // blocks opponent monopoly
  }
  return aggressive ? 1.05 : 0.9;
}

export function botAction(s: State, aggressive: boolean): Action {
  const p = s.players[s.turn];
  const reserve = aggressive ? 100 : 250;
  const mine = Object.keys(s.own)
    .map(Number)
    .filter((i) => s.own[i].o === s.turn);

  if (p.cash < 0 && s.phase !== 'ROLLING' && s.phase !== 'MOVING') {
    const m = mine
      .filter((i) => !s.own[i].m && canMort(s, i))
      .sort(
        (a, b) =>
          +fullSet(s, TILES[a].group, s.turn) - +fullSet(s, TILES[b].group, s.turn) ||
          TILES[a].price - TILES[b].price,
      )[0];
    if (m !== undefined) return { type: 'MORT', i: m };
    const h = mine.find((i) => canSell(s, i));
    return h !== undefined ? { type: 'SELL', i: h } : { type: 'BANKRUPT' };
  }

  if (s.phase === 'ROLLING') return { type: 'START_MOVE' };
  if (s.phase === 'MOVING') return { type: 'STEP' };

  if (s.phase === 'ROLL') {
    if (p.jail) {
      if (p.free) return { type: 'CARD' };
      if (p.cash > reserve + 50 && Object.keys(s.own).length < 18) return { type: 'BAIL' };
    }
    return roll();
  }

  if (s.phase === 'BUY') {
    const t = TILES[p.pos];
    const mult = tileStrategicMultiplier(s, p.pos, s.turn, aggressive);
    const keepCash = mult >= 1.2 ? 0 : reserve;
    return p.cash - t.price >= keepCash ? { type: 'BUY' } : { type: 'PASS' };
  }

  const b = mine.find((i) => canBuild(s, i) && p.cash - houseCost(TILES[i].group) >= reserve);
  return b !== undefined ? { type: 'BUILD', i: b } : { type: 'END' };
}

export function botAuctionAction(s: State, botIdx: number, aggressive: boolean): Action | null {
  const auc = s.auction;
  const bot = s.players[botIdx];
  if (!auc || !bot || bot.out || auc.passed[botIdx] || auc.bidder === botIdx) return null;

  const t = TILES[auc.tile];
  const reserve = aggressive ? 75 : 200;
  const mult = tileStrategicMultiplier(s, auc.tile, botIdx, aggressive);
  const maxByValue = Math.floor(t.price * mult);
  const maxAffordable = Math.max(0, bot.cash - (mult >= 1.2 ? 0 : reserve));
  const ceiling = Math.min(maxByValue, maxAffordable);

  const step = auc.bid === 0 ? 10 : auc.bid < t.price * 0.6 ? 20 : 10;
  const nextBid = auc.bid === 0 ? 10 : auc.bid + step;

  if (nextBid <= ceiling && bot.cash >= nextBid) {
    return { type: 'BID', p: botIdx, amt: nextBid };
  }
  return { type: 'AUCTION_PASS', p: botIdx };
}

export function botEvaluateTrade(s: State, trade: TradeOffer, aggressive: boolean): boolean {
  const botIdx = trade.to;
  const propValue = (idx: number, recipient: number) => {
    const t = TILES[idx];
    const d = s.own[idx];
    let val = t.price * (d?.m ? 0.5 : 1);
    if (t.group < 8) {
      const others = groupOf(t.group).filter((i) => i !== idx);
      const completes = others.every((i) => s.own[i]?.o === recipient);
      if (completes) val += t.price * (recipient === botIdx ? 0.85 : aggressive ? 1.15 : 0.8);
    }
    return val;
  };

  const incoming =
    trade.offerCash +
    trade.offerFree * 50 +
    trade.offerProps.reduce((acc, idx) => acc + propValue(idx, botIdx), 0);

  const outgoing =
    trade.reqCash +
    trade.reqFree * 50 +
    trade.reqProps.reduce((acc, idx) => acc + propValue(idx, trade.from), 0);

  return incoming - outgoing >= (aggressive ? 35 : 0);
}
