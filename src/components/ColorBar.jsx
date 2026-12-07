import { COLORS } from '../lib/questions.js';
import { L } from '../lib/i18n.js';
export default function ColorBar({ share, label = L('Seu perfil de cores', 'Your color profile') }) {
  const parts = Object.entries(share).filter(([, v]) => v > 0.02).sort((a, b) => b[1] - a[1]);
  return (
    <div className="colorbar" role="img" aria-label={`${label}: ${parts.map(([k, v]) => `${COLORS[k].name} ${Math.round(v * 100)}%`).join(', ')}`}>
      {parts.map(([k, v]) => <span key={k} style={{ flexGrow: v, background: COLORS[k].hex }} title={`${COLORS[k].name} ${Math.round(v * 100)}%`} />)}
    </div>
  );
}
