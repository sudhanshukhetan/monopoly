import { TILES, TOKENS, TOKEN_ICONS, TokenIconId, groupOf, houseCost, rents } from './boardData';
import { CARDS } from './cards';

export interface Rules {
  startCash: number;
  auctions: boolean;
  evenBuild: boolean;
  doubleGo: boolean;
  x2Rent: boolean;
  noJailRent: boolean;
  vacationCash: boolean;
  turnTimer: number; // 0 = off, else seconds
}

export const DEFAULT_RULES: Rules = {
  startCash: 1500,
  auctions: true,
  evenBuild: true,
  doubleGo: false,
  x2Rent: false,
  noJailRent: false,
  vacationCash: false,
  turnTimer: 0,
};

export interface Player {
  name: string;
  cash: number;
  pos: number;
  jail: number;
  free: number;
  bot: boolean;
  out: boolean;
  color: string;
  icon: TokenIconId;
}

export interface Deed {
  o: number;
  h: number;
  m: boolean;
}

export interface Auction {
  tile: number;
  bid: number;
  bidder: number;
  passed: boolean[];
  endsAt: number;
}

export interface TradeOffer {
  from: number;
  to: number;
  offerCash: number;
  offerProps: number[];
  offerFree: number;
  reqCash: number;
  reqProps: number[];
  reqFree: number;
}

export interface State {
  phase: 'ROLL' | 'ROLLING' | 'MOVING' | 'BUY' | 'AUCTION' | 'END' | 'OVER';
  rules: Rules;
  players: Player[];
  turn: number;
  own: Record<number, Deed>;
  dice: [number, number];
  dbl: number;
  steps: number;
  card: number;
  cred: number;
  pot: number;
  auction: Auction | null;
  trade: TradeOffer | null;
  turnEndsAt: number;
  paused: boolean;
  pauseRem: number;
  lastEvent: string;
  log: string[];
}

export type Action =
  | { type: 'ROLL'; d: [number, number]; now?: number }
  | { type: 'START_MOVE'; now?: number }
  | { type: 'STEP'; now?: number }
  | { type: 'BUY'; now?: number }
  | { type: 'PASS'; now?: number }
  | { type: 'BID'; p: number; amt: number; now?: number }
  | { type: 'AUCTION_PASS'; p: number; now?: number }
  | { type: 'AUCTION_END'; now?: number }
  | { type: 'BAIL' }
  | { type: 'CARD' }
  | { type: 'BUILD'; i: number }
  | { type: 'SELL'; i: number }
  | { type: 'MORT'; i: number }
  | { type: 'TRADE_OFFER'; trade: TradeOffer }
  | { type: 'TRADE_ACCEPT' }
  | { type: 'TRADE_DECLINE' }
  | { type: 'TRADE_CANCEL' }
  | { type: 'PAUSE_TOGGLE'; now?: number }
  | { type: 'BANKRUPT'; now?: number }
  | { type: 'END'; now?: number }
  | { type: 'TIMEOUT'; now?: number };

export interface SeatInput {
  name: string;
  bot: boolean;
  color?: string;
  icon?: TokenIconId;
}

const randomDie = () => (1 + Math.random() * 6) | 0;
export const roll = (now = Date.now()): Action => ({ type: 'ROLL', d: [randomDie(), randomDie()], now });

const timerFor = (rules: Rules, phase: State['phase'], now: number) =>
  rules.turnTimer > 0 && (phase === 'ROLL' || phase === 'BUY' || phase === 'END')
    ? now + rules.turnTimer * 1000
    : 0;

export function newGame(seats: SeatInput[], rules: Rules = DEFAULT_RULES, now = Date.now()): State {
  const usedColors = new Set<string>();
  const usedIcons = new Set<TokenIconId>();
  const players: Player[] = seats.map((s, idx) => {
    const color =
      s.color && !usedColors.has(s.color)
        ? s.color
        : TOKENS.find((c) => !usedColors.has(c)) ?? TOKENS[idx % TOKENS.length];
    usedColors.add(color);
    const icon =
      s.icon && !usedIcons.has(s.icon)
        ? s.icon
        : TOKEN_ICONS.find((ic) => !usedIcons.has(ic)) ?? TOKEN_ICONS[idx % TOKEN_ICONS.length];
    usedIcons.add(icon);
    return {
      name: s.name,
      cash: rules.startCash,
      pos: 0,
      jail: 0,
      free: 0,
      bot: s.bot,
      out: false,
      color,
      icon,
    };
  });

  return {
    phase: 'ROLL',
    rules: { ...rules },
    players,
    turn: 0,
    own: {},
    dice: [1, 1],
    dbl: 0,
    steps: 0,
    card: (Math.random() * CARDS.length) | 0,
    cred: -1,
    pot: 0,
    auction: null,
    trade: null,
    turnEndsAt: timerFor(rules, 'ROLL', now),
    paused: false,
    pauseRem: 0,
    lastEvent: 'Game started — roll the dice to begin.',
    log: ['Game started'],
  };
}

export const fullSet = (s: State, g: number, o: number) =>
  g >= 0 && g < 8 && groupOf(g).every((i) => s.own[i]?.o === o);

export function rentFor(s: State, i: number): number {
  const d = s.own[i];
  const t = TILES[i];
  if (!d || d.m) return 0;
  if (s.rules.noJailRent && s.players[d.o]?.jail > 0) return 0;
  const n = groupOf(t.group).filter((j) => s.own[j]?.o === d.o).length;
  let base: number;
  if (t.group === 8) base = 25 * 2 ** (n - 1);
  else if (t.group === 9) base = (s.dice[0] + s.dice[1]) * (n === 2 ? 10 : 4);
  else base = d.h ? rents(t.price)[d.h] : rents(t.price)[0] * (fullSet(s, t.group, d.o) ? 2 : 1);
  return s.rules.x2Rent ? base * 2 : base;
}

export function canBuild(s: State, i: number): boolean {
  if (s.phase === 'ROLLING' || s.phase === 'MOVING' || s.phase === 'AUCTION' || s.phase === 'OVER') return false;
  const t = TILES[i];
  const d = s.own[i];
  if (!d || d.o !== s.turn || d.h >= 5 || !fullSet(s, t.group, s.turn)) return false;
  const g = groupOf(t.group);
  if (g.some((j) => s.own[j].m)) return false;
  if (s.rules.evenBuild && g.some((j) => s.own[j].h < d.h)) return false;
  return s.players[s.turn].cash >= houseCost(t.group);
}

export function canSell(s: State, i: number): boolean {
  if (s.phase === 'ROLLING' || s.phase === 'MOVING' || s.phase === 'AUCTION' || s.phase === 'OVER') return false;
  const d = s.own[i];
  if (!d || d.o !== s.turn || d.h <= 0) return false;
  if (!s.rules.evenBuild) return true;
  return groupOf(TILES[i].group).every((j) => (s.own[j]?.h ?? 0) <= d.h);
}

export function canMort(s: State, i: number): boolean {
  if (s.phase === 'ROLLING' || s.phase === 'MOVING' || s.phase === 'AUCTION' || s.phase === 'OVER') return false;
  const d = s.own[i];
  const t = TILES[i];
  if (!d || d.o !== s.turn) return false;
  if (d.m) return s.players[s.turn].cash >= Math.ceil(t.price * 0.55);
  return t.group > 7 || groupOf(t.group).every((j) => !s.own[j]?.h);
}

export function canTradeProp(s: State, i: number, owner: number): boolean {
  const d = s.own[i];
  if (!d || d.o !== owner) return false;
  const g = TILES[i].group;
  return g > 7 || groupOf(g).every((j) => !s.own[j]?.h);
}

export function tradeValid(s: State, t: TradeOffer): boolean {
  if (t.from === t.to) return false;
  const fromP = s.players[t.from];
  const toP = s.players[t.to];
  if (!fromP || !toP || fromP.out || toP.out) return false;
  if (t.offerCash < 0 || t.reqCash < 0) return false;
  if (t.offerCash > fromP.cash || t.reqCash > toP.cash) return false;
  if (t.offerFree < 0 || t.reqFree < 0 || t.offerFree > fromP.free || t.reqFree > toP.free) return false;
  if (!t.offerProps.every((i) => canTradeProp(s, i, t.from))) return false;
  if (!t.reqProps.every((i) => canTradeProp(s, i, t.to))) return false;
  const hasOffer = t.offerCash > 0 || t.offerProps.length > 0 || t.offerFree > 0;
  const hasReq = t.reqCash > 0 || t.reqProps.length > 0 || t.reqFree > 0;
  return hasOffer || hasReq;
}

export function netWorth(s: State, playerIdx: number): number {
  const p = s.players[playerIdx];
  if (!p || p.out) return 0;
  let total = p.cash;
  for (const [k, d] of Object.entries(s.own)) {
    if (d.o !== playerIdx) continue;
    const t = TILES[+k];
    total += d.m ? t.price / 2 : t.price;
    if (d.h > 0 && t.group < 8) total += d.h * (houseCost(t.group) / 2);
  }
  return total;
}

function finalizeAuction(s: State, now: number, logMsg: (m: string) => void) {
  const auc = s.auction;
  if (!auc) return;
  const tile = TILES[auc.tile];
  if (auc.bidder >= 0) {
    const buyer = s.players[auc.bidder];
    buyer.cash -= auc.bid;
    s.own[auc.tile] = { o: auc.bidder, h: 0, m: false };
    logMsg(`${buyer.name} won ${tile.name} at auction for $${auc.bid}`);
  } else {
    logMsg(`${tile.name} went unsold at auction`);
  }
  s.auction = null;
  s.phase = 'END';
  s.turnEndsAt = timerFor(s.rules, 'END', now);
}

export function reducer(prev: State, a: Action): State {
  if (prev.phase === 'OVER') return prev;
  const now = 'now' in a && a.now !== undefined ? a.now : Date.now();
  if (a.type === 'PAUSE_TOGGLE') {
    const s: State = structuredClone(prev);
    if (!s.paused) {
      const targetEnd = s.phase === 'AUCTION' && s.auction ? s.auction.endsAt : s.turnEndsAt;
      s.pauseRem = targetEnd > 0 ? Math.max(1000, targetEnd - now) : 0;
      s.paused = true;
      s.lastEvent = 'Match paused';
      s.log = ['Match paused', ...s.log].slice(0, 50);
    } else {
      if (s.pauseRem > 0) {
        if (s.phase === 'AUCTION' && s.auction) s.auction.endsAt = now + s.pauseRem;
        else if (s.turnEndsAt > 0) s.turnEndsAt = now + s.pauseRem;
      }
      s.pauseRem = 0;
      s.paused = false;
      s.lastEvent = 'Match resumed';
      s.log = ['Match resumed', ...s.log].slice(0, 50);
    }
    return s;
  }
  if (prev.paused) return prev;
  const s: State = structuredClone(prev);
  const p = s.players[s.turn];

  const logRaw = (m: string) => {
    s.lastEvent = m;
    s.log = [m, ...s.log].slice(0, 50);
  };
  const log = (m: string) => logRaw(`${p.name}: ${m}`);

  const jail = () => {
    p.pos = 10;
    p.jail = 1;
    s.dbl = 0;
    s.steps = 0;
    s.phase = 'END';
    s.turnEndsAt = timerFor(s.rules, 'END', now);
    log('sent to Jail');
  };

  const pay = (n: number, to = -1) => {
    p.cash -= n;
    if (to >= 0) s.players[to].cash += n;
    else if (s.rules.vacationCash && n > 0) s.pot += n;
    s.cred = to;
  };

  const land = () => {
    const i = p.pos;
    const t = TILES[i];
    const d = s.own[i];
    s.phase = 'END';
    if (t.price) {
      if (!d) s.phase = 'BUY';
      else if (d.o !== s.turn) {
        const r = rentFor(s, i);
        if (r > 0) {
          pay(r, d.o);
          log(`paid $${r} rent to ${s.players[d.o].name} for ${t.name}`);
        } else if (d.m) {
          log(`${t.name} is mortgaged (no rent)`);
        } else {
          log(`${s.players[d.o].name} is in Jail (no rent)`);
        }
      }
    } else if (t.name === 'Go To Jail') {
      jail();
      return;
    } else if (t.name === 'Free Parking') {
      if (s.rules.vacationCash && s.pot > 0) {
        const bonus = s.pot;
        p.cash += bonus;
        s.pot = 0;
        log(`collected $${bonus} Vacation fund`);
      }
    } else if (t.name.endsWith('Tax')) {
      const n = i === 4 ? 200 : 100;
      pay(n);
      log(`paid $${n} tax`);
    } else if (t.name === 'Chance' || t.name === 'Community') {
      const c = CARDS[s.card++ % CARDS.length];
      log(`${t.name} — ${c.text}`);
      if (c.cash) {
        if (c.cash > 0) p.cash += c.cash;
        else pay(-c.cash);
      }
      if (c.free) p.free++;
      if (c.each) {
        let collected = 0;
        for (let k = 0; k < s.players.length; k++) {
          if (k === s.turn || s.players[k].out) continue;
          const give = Math.min(c.each, Math.max(0, s.players[k].cash));
          s.players[k].cash -= give;
          p.cash += give;
          collected += give;
        }
        if (collected > 0) log(`collected $${collected} from players`);
      }
      if (c.repairs) {
        let total = 0;
        for (const deed of Object.values(s.own)) {
          if (deed.o !== s.turn) continue;
          if (deed.h === 5) total += c.repairs[1];
          else total += deed.h * c.repairs[0];
        }
        if (total > 0) {
          pay(total);
          log(`paid $${total} for property repairs`);
        }
      }
      if (c.jail) {
        jail();
        return;
      }
      if (c.moveRail) {
        const rails = [5, 15, 25, 35];
        const nextRail = rails.find((r) => r > p.pos);
        const dest = nextRail ?? rails[0];
        if (dest <= p.pos) {
          p.cash += 200;
          log('passed GO, +$200');
        }
        p.pos = dest;
        land();
        return;
      }
      if (c.back) {
        p.pos = (p.pos - c.back + 40) % 40;
        land();
        return;
      }
      if (c.move !== undefined) {
        if (c.move <= p.pos) {
          const goPay = c.move === 0 && s.rules.doubleGo ? 400 : 200;
          p.cash += goPay;
          log(c.move === 0 && s.rules.doubleGo ? 'landed on GO, +$400' : 'passed GO, +$200');
        }
        p.pos = c.move;
        land();
        return;
      }
    }
    s.turnEndsAt = timerFor(s.rules, s.phase, now);
  };

  const move = () => {
    s.steps = s.dice[0] + s.dice[1];
    s.phase = 'MOVING';
    s.turnEndsAt = 0;
  };

  const startPassOrAuction = () => {
    if (s.rules.auctions) {
      s.auction = {
        tile: p.pos,
        bid: 0,
        bidder: -1,
        passed: s.players.map((pl) => pl.out),
        endsAt: now + 12000,
      };
      s.phase = 'AUCTION';
      s.turnEndsAt = 0;
      log(`put ${TILES[p.pos].name} up for auction`);
    } else {
      s.phase = 'END';
      s.turnEndsAt = timerFor(s.rules, 'END', now);
      log(`passed on ${TILES[p.pos].name}`);
    }
  };

  const advanceTurn = () => {
    do s.turn = (s.turn + 1) % s.players.length;
    while (s.players[s.turn].out);
    s.dbl = 0;
    s.cred = -1;
    s.phase = 'ROLL';
    s.turnEndsAt = timerFor(s.rules, 'ROLL', now);
  };

  const resolveRoll = (d: [number, number]) => {
    s.dice = d;
    const dbl = d[0] === d[1];
    log(`rolled ${d[0]} + ${d[1]}`);
    if (p.jail) {
      s.dbl = 0;
      if (dbl) {
        p.jail = 0;
        move();
      } else if (p.jail >= 3) {
        pay(50);
        p.jail = 0;
        if (p.cash < 0) {
          s.phase = 'END';
          s.turnEndsAt = timerFor(s.rules, 'END', now);
        } else {
          move();
        }
      } else {
        p.jail++;
        s.phase = 'END';
        s.turnEndsAt = timerFor(s.rules, 'END', now);
      }
    } else {
      s.dbl = dbl ? s.dbl + 1 : 0;
      if (s.dbl === 3) jail();
      else move();
    }
  };

  const resolveBankrupt = () => {
    p.out = true;
    if (s.trade && (s.trade.from === s.turn || s.trade.to === s.turn)) s.trade = null;
    log('is bankrupt');
    if (s.cred >= 0) s.players[s.cred].cash += p.cash;
    else if (s.rules.vacationCash && p.cash < 0) s.pot = Math.max(0, s.pot + p.cash);
    for (const k in s.own) {
      if (s.own[k].o === s.turn) {
        if (s.cred >= 0) {
          s.own[k].o = s.cred;
          s.own[k].h = 0;
        } else {
          delete s.own[k];
        }
      }
    }
    if (s.players.filter((x) => !x.out).length === 1) {
      const winner = s.players.find((x) => !x.out);
      s.phase = 'OVER';
      s.turnEndsAt = 0;
      if (winner) logRaw(`${winner.name} wins the game!`);
      return;
    }
    advanceTurn();
  };

  switch (a.type) {
    case 'ROLL': {
      if (s.phase !== 'ROLL') return prev;
      s.dice = a.d;
      s.phase = 'ROLLING';
      s.turnEndsAt = 0;
      break;
    }
    case 'START_MOVE': {
      if (s.phase !== 'ROLLING') return prev;
      resolveRoll(s.dice);
      break;
    }
    case 'STEP': {
      if (s.phase !== 'MOVING') return prev;
      p.pos = (p.pos + 1) % 40;
      const done = --s.steps === 0;
      if (p.pos === 0) {
        const goBonus = done && s.rules.doubleGo ? 400 : 200;
        p.cash += goBonus;
        log(done && s.rules.doubleGo ? 'landed on GO, +$400' : 'passed GO, +$200');
      }
      if (done) land();
      break;
    }
    case 'BUY': {
      const t = TILES[p.pos];
      if (s.phase !== 'BUY' || p.cash < t.price) return prev;
      p.cash -= t.price;
      s.own[p.pos] = { o: s.turn, h: 0, m: false };
      s.phase = 'END';
      s.turnEndsAt = timerFor(s.rules, 'END', now);
      log(`bought ${t.name} for $${t.price}`);
      break;
    }
    case 'PASS': {
      if (s.phase !== 'BUY') return prev;
      startPassOrAuction();
      break;
    }
    case 'BID': {
      if (s.phase !== 'AUCTION' || !s.auction) return prev;
      const auc = s.auction;
      const bidder = s.players[a.p];
      if (!bidder || bidder.out || auc.passed[a.p] || auc.bidder === a.p) return prev;
      const minBid = auc.bid === 0 ? 10 : auc.bid + 1;
      if (!Number.isInteger(a.amt) || a.amt < minBid || bidder.cash < a.amt) return prev;
      auc.bid = a.amt;
      auc.bidder = a.p;
      auc.endsAt = Math.max(auc.endsAt, now + 7000);
      logRaw(`${bidder.name} bid $${a.amt} for ${TILES[auc.tile].name}`);
      if (auc.passed.every((x, i) => x || i === a.p)) finalizeAuction(s, now, logRaw);
      break;
    }
    case 'AUCTION_PASS': {
      if (s.phase !== 'AUCTION' || !s.auction) return prev;
      const auc = s.auction;
      const passer = s.players[a.p];
      if (!passer || passer.out || auc.passed[a.p] || auc.bidder === a.p) return prev;
      auc.passed[a.p] = true;
      const remaining = auc.passed.filter((x) => !x).length;
      if ((auc.bidder >= 0 && remaining <= 1) || (auc.bidder === -1 && remaining === 0)) {
        finalizeAuction(s, now, logRaw);
      }
      break;
    }
    case 'AUCTION_END': {
      if (s.phase !== 'AUCTION' || !s.auction) return prev;
      finalizeAuction(s, now, logRaw);
      break;
    }
    case 'BAIL':
    case 'CARD': {
      if (!p.jail || s.phase !== 'ROLL') return prev;
      if (a.type === 'CARD') {
        if (!p.free) return prev;
        p.free--;
      } else {
        if (p.cash < 50) return prev;
        pay(50);
      }
      p.jail = 0;
      log(a.type === 'CARD' ? 'used Get Out of Jail Free card' : 'paid $50 bail');
      break;
    }
    case 'BUILD': {
      if (!canBuild(s, a.i)) return prev;
      s.own[a.i].h++;
      const cost = houseCost(TILES[a.i].group);
      p.cash -= cost;
      log(`built ${s.own[a.i].h === 5 ? 'a hotel' : 'a house'} on ${TILES[a.i].name}`);
      break;
    }
    case 'SELL': {
      if (!canSell(s, a.i)) return prev;
      s.own[a.i].h--;
      p.cash += houseCost(TILES[a.i].group) / 2;
      log(`sold building on ${TILES[a.i].name}`);
      break;
    }
    case 'MORT': {
      if (!canMort(s, a.i)) return prev;
      const d = s.own[a.i];
      const v = TILES[a.i].price / 2;
      p.cash += d.m ? -Math.ceil(v * 1.1) : v;
      d.m = !d.m;
      log(`${d.m ? 'mortgaged' : 'unmortgaged'} ${TILES[a.i].name}`);
      break;
    }
    case 'TRADE_OFFER': {
      if (s.phase === 'ROLLING' || s.phase === 'MOVING' || s.phase === 'AUCTION' || s.trade) return prev;
      if (!tradeValid(s, a.trade)) return prev;
      s.trade = structuredClone(a.trade);
      logRaw(`${s.players[a.trade.from].name} proposed a trade to ${s.players[a.trade.to].name}`);
      break;
    }
    case 'TRADE_ACCEPT': {
      if (!s.trade || !tradeValid(s, s.trade)) return prev;
      const t = s.trade;
      const fromP = s.players[t.from];
      const toP = s.players[t.to];
      fromP.cash -= t.offerCash - t.reqCash;
      toP.cash += t.offerCash - t.reqCash;
      fromP.free -= t.offerFree - t.reqFree;
      toP.free += t.offerFree - t.reqFree;
      for (const prop of t.offerProps) s.own[prop].o = t.to;
      for (const prop of t.reqProps) s.own[prop].o = t.from;
      logRaw(`${toP.name} accepted ${fromP.name}'s trade`);
      s.trade = null;
      break;
    }
    case 'TRADE_DECLINE': {
      if (!s.trade) return prev;
      logRaw(`${s.players[s.trade.to].name} declined ${s.players[s.trade.from].name}'s trade`);
      s.trade = null;
      break;
    }
    case 'TRADE_CANCEL': {
      if (!s.trade) return prev;
      logRaw(`${s.players[s.trade.from].name} cancelled the trade offer`);
      s.trade = null;
      break;
    }
    case 'BANKRUPT': {
      if (p.cash >= 0) return prev;
      resolveBankrupt();
      break;
    }
    case 'END': {
      if (s.phase !== 'END' || p.cash < 0) return prev;
      if (s.dbl && !p.jail) {
        s.phase = 'ROLL';
        s.turnEndsAt = timerFor(s.rules, 'ROLL', now);
        break;
      }
      advanceTurn();
      break;
    }
    case 'TIMEOUT': {
      if (s.phase === 'ROLL') {
        s.dice = [randomDie(), randomDie()];
        s.phase = 'ROLLING';
        s.turnEndsAt = 0;
      } else if (s.phase === 'BUY') startPassOrAuction();
      else if (s.phase === 'END') {
        if (p.cash < 0) resolveBankrupt();
        else advanceTurn();
      } else return prev;
      break;
    }
  }
  return s;
}
