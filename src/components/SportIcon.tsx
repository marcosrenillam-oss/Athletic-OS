import { Bike, Dumbbell, Footprints, House, Leaf, PersonStanding, Sparkles, Trophy, Waves } from 'lucide-react';
import type { SportId } from '@/domain/types';
import { sportById } from '@/data/catalog';
import { cssVar } from '@/ui/ui';

export const FootballIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 7l4 3-1.5 4.5h-5L8 10z" />
    <path d="M12 7V2.5M16 10l4-1.5M14.5 14.5l2.5 3.5M9.5 14.5L7 18M8 10L4 8.5" />
  </svg>
);

export const SportGlyph = ({ sport, size = 20 }: { sport: SportId; size?: number }) => {
  switch (sport) {
    case 'gym':
      return <Dumbbell size={size} />;
    case 'home':
      return <House size={size} />;
    case 'football':
      return <FootballIcon size={size} />;
    case 'running':
      return <Footprints size={size} />;
    case 'swimming':
      return <Waves size={size} />;
    case 'calisthenics':
      return <PersonStanding size={size} />;
    case 'cycling':
      return <Bike size={size} />;
    case 'mobility':
      return <Sparkles size={size} />;
    case 'recovery':
      return <Leaf size={size} />;
    default:
      return <Trophy size={size} />;
  }
};

export const SportBadge = ({ sport, size = 'md' }: { sport: SportId; size?: 'md' | 'lg' }) => (
  <div className={`ico ${size === 'lg' ? 'lg' : ''}`} style={cssVar({ c: sportById(sport).color })}>
    <SportGlyph sport={sport} size={size === 'lg' ? 22 : 18} />
  </div>
);
