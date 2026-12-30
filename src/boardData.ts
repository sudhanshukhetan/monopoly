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

// name, price (0 = not ownable), group: 0-7 colour, 8 transit, 9 utility, flag
const raw =
  'GO;Jaipur,60,0,in;Community;Indore,60,0,in;Income Tax;North Rail,200,8;Kochi,100,1,in;Chance;Surat,100,1,in;Pune,120,1,in;Jail;Lisbon,140,2,pt;Power Grid,150,9;Prague,140,2,cz;Vienna,160,2,at;East Rail,200,8;Seoul,180,3,kr;Community;Toronto,180,3,ca;Sydney,200,3,au;Free Parking;Berlin,220,4,de;Chance;Madrid,220,4,es;Rome,240,4,it;South Rail,200,8;Dubai,260,5,ae;Shanghai,260,5,cn;Water Works,150,9;Mumbai,280,5,in;Go To Jail;Paris,300,6,fr;Hong Kong,300,6,hk;Community;Singapore,320,6,sg;West Rail,200,8;Chance;London,350,7,gb;Luxury Tax;New York,400,7,us';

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
