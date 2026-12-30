import { FlagCode } from '../boardData';

export const COUNTRY_NAMES: Record<FlagCode, string> = {
  br: 'Brazil',
  in: 'India',
  pt: 'Portugal',
  cz: 'Czechia',
  at: 'Austria',
  kr: 'South Korea',
  ca: 'Canada',
  au: 'Australia',
  de: 'Germany',
  es: 'Spain',
  it: 'Italy',
  ae: 'UAE',
  cn: 'China',
  fr: 'France',
  hk: 'Hong Kong',
  sg: 'Singapore',
  gb: 'United Kingdom',
  us: 'United States',
};

function FlagArt({ code }: { code: FlagCode }) {
  switch (code) {
    case 'br':
      return (
        <>
          <rect width="24" height="18" fill="#009C3B" />
          <polygon points="12,2.2 21.5,9 12,15.8 2.5,9" fill="#FFDF00" />
          <circle cx="12" cy="9" r="3.6" fill="#002776" />
          <path d="M8.6 8.6 Q12 7.4 15.4 9.5" fill="none" stroke="#FFFFFF" strokeWidth="0.9" />
        </>
      );
    case 'in':
      return (
        <>
          <rect width="24" height="6" y="0" fill="#FF9933" />
          <rect width="24" height="6" y="6" fill="#FFFFFF" />
          <rect width="24" height="6" y="12" fill="#138808" />
          <circle cx="12" cy="9" r="2.2" fill="none" stroke="#000080" strokeWidth="0.9" />
          <circle cx="12" cy="9" r="0.7" fill="#000080" />
        </>
      );
    case 'pt':
      return (
        <>
          <rect width="9.5" height="18" x="0" fill="#006600" />
          <rect width="14.5" height="18" x="9.5" fill="#FF0000" />
          <circle cx="9.5" cy="9" r="3" fill="#FFCC00" />
          <circle cx="9.5" cy="9" r="1.7" fill="#003399" />
        </>
      );
    case 'cz':
      return (
        <>
          <rect width="24" height="9" y="0" fill="#FFFFFF" />
          <rect width="24" height="9" y="9" fill="#D7141A" />
          <polygon points="0,0 12,9 0,18" fill="#11457E" />
        </>
      );
    case 'at':
      return (
        <>
          <rect width="24" height="6" y="0" fill="#ED2939" />
          <rect width="24" height="6" y="6" fill="#FFFFFF" />
          <rect width="24" height="6" y="12" fill="#ED2939" />
        </>
      );
    case 'kr':
      return (
        <>
          <rect width="24" height="18" fill="#FFFFFF" />
          <circle cx="12" cy="9" r="4.2" fill="#CD2E3A" />
          <path d="M12 9 A4.2 4.2 0 0 1 12 13.2 A2.1 2.1 0 0 1 12 9 Z" fill="#0047A0" />
          <path d="M7.8 9 A4.2 4.2 0 0 0 16.2 9 A2.1 2.1 0 0 1 12 9 A2.1 2.1 0 0 0 7.8 9 Z" fill="#0047A0" />
          <g stroke="#111827" strokeWidth="1.1">
            <line x1="4" y1="4.5" x2="6.5" y2="2.5" />
            <line x1="17.5" y1="2.5" x2="20" y2="4.5" />
            <line x1="4" y1="13.5" x2="6.5" y2="15.5" />
            <line x1="17.5" y1="15.5" x2="20" y2="13.5" />
          </g>
        </>
      );
    case 'ca':
      return (
        <>
          <rect width="6" height="18" x="0" fill="#FF0000" />
          <rect width="12" height="18" x="6" fill="#FFFFFF" />
          <rect width="6" height="18" x="18" fill="#FF0000" />
          <polygon points="12,3.5 13.2,7 16,6.5 14.2,9 15.5,11 12.6,10.8 12.6,14 11.4,14 11.4,10.8 8.5,11 9.8,9 8,6.5 10.8,7" fill="#FF0000" />
        </>
      );
    case 'au':
      return (
        <>
          <rect width="24" height="18" fill="#00008B" />
          <rect width="11" height="9" fill="#012169" />
          <line x1="0" y1="0" x2="11" y2="9" stroke="#FFFFFF" strokeWidth="1.5" />
          <line x1="11" y1="0" x2="0" y2="9" stroke="#FFFFFF" strokeWidth="1.5" />
          <line x1="5.5" y1="0" x2="5.5" y2="9" stroke="#FFFFFF" strokeWidth="2.4" />
          <line x1="0" y1="4.5" x2="11" y2="4.5" stroke="#FFFFFF" strokeWidth="2.4" />
          <line x1="5.5" y1="0" x2="5.5" y2="9" stroke="#C8102E" strokeWidth="1.3" />
          <line x1="0" y1="4.5" x2="11" y2="4.5" stroke="#C8102E" strokeWidth="1.3" />
          <circle cx="5.5" cy="13.5" r="1.4" fill="#FFFFFF" />
          <circle cx="17" cy="5" r="1" fill="#FFFFFF" />
          <circle cx="20" cy="8.5" r="1" fill="#FFFFFF" />
          <circle cx="17.5" cy="12" r="1" fill="#FFFFFF" />
          <circle cx="15" cy="9" r="0.8" fill="#FFFFFF" />
        </>
      );
    case 'de':
      return (
        <>
          <rect width="24" height="6" y="0" fill="#111827" />
          <rect width="24" height="6" y="6" fill="#DD0000" />
          <rect width="24" height="6" y="12" fill="#FFCE00" />
        </>
      );
    case 'es':
      return (
        <>
          <rect width="24" height="4.5" y="0" fill="#AA151B" />
          <rect width="24" height="9" y="4.5" fill="#F1BF00" />
          <rect width="24" height="4.5" y="13.5" fill="#AA151B" />
          <rect width="3.2" height="4.2" x="5.5" y="6.8" rx="0.8" fill="#AA151B" />
        </>
      );
    case 'it':
      return (
        <>
          <rect width="8" height="18" x="0" fill="#009246" />
          <rect width="8" height="18" x="8" fill="#FFFFFF" />
          <rect width="8" height="18" x="16" fill="#CE2B37" />
        </>
      );
    case 'ae':
      return (
        <>
          <rect width="18" height="6" x="6" y="0" fill="#00732F" />
          <rect width="18" height="6" x="6" y="6" fill="#FFFFFF" />
          <rect width="18" height="6" x="6" y="12" fill="#111827" />
          <rect width="6" height="18" x="0" y="0" fill="#FF0000" />
        </>
      );
    case 'cn':
      return (
        <>
          <rect width="24" height="18" fill="#DE2910" />
          <polygon points="5.5,2.6 6.2,4.7 8.4,4.7 6.6,6 7.3,8.1 5.5,6.8 3.7,8.1 4.4,6 2.6,4.7 4.8,4.7" fill="#FFDE00" />
          <circle cx="10" cy="3" r="0.8" fill="#FFDE00" />
          <circle cx="11.5" cy="5" r="0.8" fill="#FFDE00" />
          <circle cx="11.5" cy="7.5" r="0.8" fill="#FFDE00" />
          <circle cx="10" cy="9.5" r="0.8" fill="#FFDE00" />
        </>
      );
    case 'fr':
      return (
        <>
          <rect width="8" height="18" x="0" fill="#0055A4" />
          <rect width="8" height="18" x="8" fill="#FFFFFF" />
          <rect width="8" height="18" x="16" fill="#EF4135" />
        </>
      );
    case 'hk':
      return (
        <>
          <rect width="24" height="18" fill="#DE2910" />
          <circle cx="12" cy="9" r="3.6" fill="none" stroke="#FFFFFF" strokeWidth="1.4" strokeDasharray="2.1 1.3" />
          <circle cx="12" cy="9" r="1.2" fill="#FFFFFF" />
        </>
      );
    case 'sg':
      return (
        <>
          <rect width="24" height="9" y="0" fill="#EF3340" />
          <rect width="24" height="9" y="9" fill="#FFFFFF" />
          <circle cx="5.5" cy="4.5" r="2.7" fill="#FFFFFF" />
          <circle cx="6.7" cy="4.5" r="2.3" fill="#EF3340" />
          <circle cx="9.2" cy="3.2" r="0.65" fill="#FFFFFF" />
          <circle cx="10.7" cy="4.5" r="0.65" fill="#FFFFFF" />
          <circle cx="9.2" cy="5.8" r="0.65" fill="#FFFFFF" />
        </>
      );
    case 'gb':
      return (
        <>
          <rect width="24" height="18" fill="#012169" />
          <line x1="0" y1="0" x2="24" y2="18" stroke="#FFFFFF" strokeWidth="3.4" />
          <line x1="24" y1="0" x2="0" y2="18" stroke="#FFFFFF" strokeWidth="3.4" />
          <line x1="0" y1="0" x2="24" y2="18" stroke="#C8102E" strokeWidth="1.6" />
          <line x1="24" y1="0" x2="0" y2="18" stroke="#C8102E" strokeWidth="1.6" />
          <line x1="12" y1="0" x2="12" y2="18" stroke="#FFFFFF" strokeWidth="5.2" />
          <line x1="0" y1="9" x2="24" y2="9" stroke="#FFFFFF" strokeWidth="5.2" />
          <line x1="12" y1="0" x2="12" y2="18" stroke="#C8102E" strokeWidth="3" />
          <line x1="0" y1="9" x2="24" y2="9" stroke="#C8102E" strokeWidth="3" />
        </>
      );
    case 'us':
      return (
        <>
          <rect width="24" height="18" fill="#FFFFFF" />
          <rect width="24" height="2.6" y="0" fill="#B22234" />
          <rect width="24" height="2.6" y="5.1" fill="#B22234" />
          <rect width="24" height="2.6" y="10.3" fill="#B22234" />
          <rect width="24" height="2.6" y="15.4" fill="#B22234" />
          <rect width="11" height="10.3" x="0" y="0" fill="#3C3B6E" />
          <circle cx="3" cy="2.6" r="0.7" fill="#FFFFFF" />
          <circle cx="6" cy="2.6" r="0.7" fill="#FFFFFF" />
          <circle cx="9" cy="2.6" r="0.7" fill="#FFFFFF" />
          <circle cx="4.5" cy="5.2" r="0.7" fill="#FFFFFF" />
          <circle cx="7.5" cy="5.2" r="0.7" fill="#FFFFFF" />
          <circle cx="3" cy="7.8" r="0.7" fill="#FFFFFF" />
          <circle cx="6" cy="7.8" r="0.7" fill="#FFFFFF" />
          <circle cx="9" cy="7.8" r="0.7" fill="#FFFFFF" />
        </>
      );
  }
}

export function CountryFlag({
  code,
  className = 'w-5 h-3.5',
}: {
  code: FlagCode;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 18"
      aria-label={COUNTRY_NAMES[code]}
      role="img"
      className={`shrink-0 overflow-hidden rounded-[2.5px] border border-white/40 shadow-[0_1px_4px_rgba(0,0,0,0.45)] ${className}`}
    >
      <FlagArt code={code} />
    </svg>
  );
}
