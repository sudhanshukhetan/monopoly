export interface Card {
  text: string;
  cash?: number;
  move?: number;
  moveRail?: boolean;
  back?: number;
  jail?: boolean;
  free?: boolean;
  each?: number;
  repairs?: [number, number]; // [perHouse, perHotel]
}

export const CARDS: Card[] = [
  { text: 'Bank dividend: collect $50', cash: 50 },
  { text: 'Advance to GO', move: 0 },
  { text: 'Office repairs: pay $100', cash: -100 },
  { text: 'Go directly to Jail', jail: true },
  { text: 'Get Out of Jail Free', free: true },
  { text: 'Investor summit in London', move: 37 },
  { text: 'Tax refund: collect $100', cash: 100 },
  { text: 'Licence fee: pay $50', cash: -50 },
  { text: 'Quarterly bonus: collect $150', cash: 150 },
  { text: 'Board expansion: advance to New York', move: 39 },
  { text: 'Express transit: advance to nearest Rail', moveRail: true },
  { text: 'Detour: go back 3 spaces', back: 3 },
  { text: 'Shareholder payout: collect $25 from each player', each: 25 },
  { text: 'Property maintenance: $25 per house, $100 per hotel', repairs: [25, 100] },
  { text: 'Trade exhibition in Jaipur', move: 1 },
  { text: 'Compliance audit fine: pay $75', cash: -75 },
];
