// Ícone e cor de cada dimensão do perfil (estratégias, motores e jeito de jogar).
// As cores puxam o tema quando dá (fogo laranja, veneno verde-limão, trancar azul) e
// foram escolhidas para contrastar entre si no fundo escuro.
import {
  Users, Sword, PawPrint, Swords, FlaskConical, Droplets, Flame, BookX, Lock, HandGrab, Infinity as InfinityIcon,
  Sparkles, Ghost, Dices, Trophy, Layers, Mountain, Repeat2, TrendingUp, Gem, Heart, Zap, Cog, ShieldHalf, Handshake,
  Brain, Palette,
} from 'lucide-react';

export const DIM_STYLE = {
  // estratégias
  tokens: [Users, '#4fd18b'], voltron: [Sword, '#cfd8e3'], stompy: [PawPrint, '#d4a373'], combat: [Swords, '#ff5d5d'],
  poison: [FlaskConical, '#b5e655'], aristocrats: [Droplets, '#e86bd6'], burn: [Flame, '#ff8a3d'], mill: [BookX, '#5aa9e6'],
  control: [Lock, '#7b83ff'], theft: [HandGrab, '#a77bff'], combo: [InfinityIcon, '#3dd6c6'], spells: [Sparkles, '#4cc9ff'],
  reanimator: [Ghost, '#9aa0b5'], chaos: [Dices, '#ff7aa8'], altwin: [Trophy, '#f7c04a'],
  // motores
  draw: [Layers, '#6ab7ff'], landfall: [Mountain, '#8bc34a'], blink: [Repeat2, '#c4b5fd'], counters: [TrendingUp, '#7ee0a8'],
  permanents: [Gem, '#ffd166'], lifegain: [Heart, '#ff8fa3'],
  // jeito de jogar
  aggro: [Zap, '#ff6b4a'], engine: [Cog, '#a0aec0'], reactive: [ShieldHalf, '#5eead4'], politics: [Handshake, '#fbbf24'],
  // extras da revisão
  complexity: [Brain, '#c4b5fd'], colors: [Palette, '#f3e6b5'],
};

const FALLBACK = [Sparkles, '#d4d4d4'];
export const dimStyle = (key) => DIM_STYLE[key.includes('.') ? key.split('.')[1] : key] || FALLBACK;

export function DimIcon({ k, size = 16 }) {
  const [Icon, color] = dimStyle(k);
  return (
    <span className="dim-icon" style={{ '--c': color }} aria-hidden="true">
      <Icon size={size} strokeWidth={2} />
    </span>
  );
}
