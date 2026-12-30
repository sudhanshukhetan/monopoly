import {
  Anchor,
  Briefcase,
  Compass,
  Crown,
  Gem,
  Landmark,
  Rocket,
  Ship,
} from 'lucide-react';
import { TokenIconId } from '../boardData';

export function TokenIcon({
  icon,
  size = 14,
  className = '',
}: {
  icon: TokenIconId;
  size?: number;
  className?: string;
}) {
  const props = { size, strokeWidth: 2.3, className };
  switch (icon) {
    case 'crown':
      return <Crown {...props} />;
    case 'briefcase':
      return <Briefcase {...props} />;
    case 'landmark':
      return <Landmark {...props} />;
    case 'compass':
      return <Compass {...props} />;
    case 'gem':
      return <Gem {...props} />;
    case 'ship':
      return <Ship {...props} />;
    case 'anchor':
      return <Anchor {...props} />;
    case 'rocket':
      return <Rocket {...props} />;
  }
}

export function TokenBadge({
  color,
  icon,
  size = 24,
  active = false,
}: {
  color: string;
  icon: TokenIconId;
  size?: number;
  active?: boolean;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 border-white/90 text-white transition-transform ${
        active ? 'scale-110 ring-2 ring-white/80' : ''
      }`}
      style={{
        background: `linear-gradient(145deg, ${color}, ${color}cc)`,
        width: size,
        height: size,
        boxShadow: active ? `0 0 14px ${color}` : `0 2px 6px rgba(0,0,0,0.45)`,
      }}
    >
      <TokenIcon icon={icon} size={Math.round(size * 0.56)} />
    </span>
  );
}
