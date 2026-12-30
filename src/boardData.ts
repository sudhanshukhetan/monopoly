export const COLORS = [
  '#B45309', // Warm Amber-Brown
  '#0EA5E9', // Vivid Sky Blue
  '#EC4899', // Vibrant Magenta
  '#F97316', // Bright Tangerine
  '#EF4444', // Crimson Red
  '#EAB308', // Solar Gold
  '#10B981', // Emerald Green
  '#3B82F6', // Royal Sapphire
];

export const TOKENS = ['#F43F5E', '#38BDF8', '#F59E0B', '#10B981', '#A855F7', '#EC4899'];

export const TOKEN_ICONS = [
  'crown',
  'briefcase',
  'landmark',
  'compass',
  'gem',
  'ship',
  'anchor',
  'rocket',
] as const;

export type TokenIconId = (typeof TOKEN_ICONS)[number];

export const TOKEN_LABELS: Record<TokenIconId, string> = {
  crown: 'Crown',
  briefcase: 'Briefcase',
  landmark: 'Bank',
  compass: 'Compass',
  gem: 'Diamond',
  ship: 'Yacht',
  anchor: 'Anchor',
  rocket: 'Rocket',
};

export type FlagCode =
  | 'br'
  | 'in'
  | 'pt'
  | 'cz'
  | 'at'
  | 'kr'
  | 'ca'
  | 'au'
  | 'de'
  | 'es'
  | 'it'
  | 'ae'
  | 'cn'
  | 'fr'
  | 'hk'
  | 'sg'
  | 'gb'
  | 'us';

// Richup-style world cities (Brazil, India, Italy, Germany, China, France, UK, USA) + 4 Airports
// name, price (0 = not ownable), group: 0-7 colour, 8 airports, 9 utility, flag
const raw =
  'GO;Salvador,60,0,br;Community;Rio,60,0,br;Income Tax;DEL Airport,200,8,in;Mumbai,100,1,in;Chance;Delhi,100,1,in;Bengaluru,120,1,in;Jail;Venice,140,2,it;Electric Co.,150,9;Milan,140,2,it;Rome,160,2,it;MUC Airport,200,8,de;Frankfurt,180,3,de;Community;Munich,180,3,de;Berlin,200,3,de;Free Parking;Shenzhen,220,4,cn;Chance;Beijing,220,4,cn;Shanghai,240,4,cn;CDG Airport,200,8,fr;Lyon,260,5,fr;Toulouse,260,5,fr;Water Works,150,9;Paris,280,5,fr;Go To Jail;Liverpool,300,6,gb;Manchester,300,6,gb;Community;London,320,6,gb;JFK Airport,200,8,us;Chance;San Francisco,350,7,us;Luxury Tax;New York,400,7,us';

export interface Tile {
  name: string;
  price: number;
  group: number;
  flag?: FlagCode;
}

export const TILES: Tile[] = raw.split(';').map((s) => {
  const [name, p, g, f] = s.split(',');
  return {
    name,
    price: +(p ?? 0),
    group: g ? +g : -1,
    flag: f ? (f as FlagCode) : undefined,
  };
});

export const houseCost = (g: number) => 50 * (Math.floor(g / 2) + 1);

export const rents = (price: number) => {
  const b = Math.max(2, price / 10 - 4);
  return [b, b * 5, b * 15, b * 40, b * 50, b * 60];
};

export const groupOf = (g: number) => TILES.flatMap((t, i) => (t.group === g ? [i] : []));
