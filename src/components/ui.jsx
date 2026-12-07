import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Heart } from 'lucide-react';
import { COLORS } from '../lib/questions.js';
import { useFavs, toggleFav } from '../lib/favorites.js';
import { L } from '../lib/i18n.js';

// Guarda quais endereços já carregaram; o ref cobre imagens que vêm do cache antes do onLoad
export function useImgLoaded(src) {
  const [done, setDone] = useState(null);
  const onLoad = useCallback((e) => setDone(e.currentTarget.getAttribute('src')), []);
  const ref = useCallback((el) => { if (el?.complete && el.naturalWidth) setDone(el.getAttribute('src')); }, []);
  return { loaded: done === src, onLoad, onError: onLoad, ref };
}

// Imagem com espaço reservado: a proporção fica fixa e um brilho aparece até a imagem chegar,
// então a página não pula enquanto carrega
export function CardImg({ src, alt = '', ratio = '488 / 680', className = '', loading }) {
  const { loaded, ...img } = useImgLoaded(src);
  return (
    <span className={`skel ${loaded ? 'is-loaded' : ''} ${className}`} style={{ aspectRatio: ratio }}>
      {src && <img key={src} src={src} alt={alt} loading={loading} {...img} />}
    </span>
  );
}

// Símbolos de mana oficiais servidos pela Scryfall
export function ManaCost({ cost, size = 18 }) {
  const syms = (cost || '').match(/\{[^}]+\}/g) || [];
  return (
    <span className="mana-cost" aria-label={`Custo ${cost}`}>
      {syms.map((s, i) => {
        const code = s.slice(1, -1).replace('/', '');
        return <img key={i} src={`https://svgs.scryfall.io/card-symbols/${code}.svg`} alt={code} width={size} height={size} />;
      })}
    </span>
  );
}

export function Identity({ colors, size = 16 }) {
  const list = colors.length ? colors : ['C'];
  return (
    <span className="identity" aria-label={`${L('Cores', 'Colors')}: ${list.map((c) => COLORS[c].name).join(', ')}`}>
      {list.map((c) => <img key={c} src={`https://svgs.scryfall.io/card-symbols/${c}.svg`} alt="" width={size} height={size} />)}
    </span>
  );
}

export const UNIVERSE_LABEL = { avatar: 'Avatar', 'final-fantasy': 'Final Fantasy' };
export function UniverseBadge({ u }) {
  if (!UNIVERSE_LABEL[u]) return null;
  return <span className={`badge badge-${u}`}>{UNIVERSE_LABEL[u]}</span>;
}

export const commanderArt = (c) => c.featured?.img?.art || c.img?.art;
export const commanderCard = (c) => c.featured?.img?.normal || c.img?.normal;

// Dificuldade em 4 graus: triângulo retângulo crescente, com o ângulo reto na ponta mais difícil.
// Os graus até o nível do deck ficam todos na cor desse nível; os de cima ficam translúcidos.
export const LEVELS = {
  1: { label: L('Simples', 'Simple'), color: '#3ecf8e' },
  2: { label: L('Moderado', 'Moderate'), color: '#f5c542' },
  3: { label: L('Avançado', 'Advanced'), color: '#f2884b' },
  4: { label: L('Complexo', 'Complex'), color: '#ef4f5a' },
};
export function Difficulty({ level, label = true }) {
  // pad: metade do traço que arredonda os cantos, pra nada ser cortado nas bordas do SVG
  const W = 88, H = 24, gap = 4, pad = 1.5, step = (W - 2 * pad + gap) / 4;
  // a ponta fácil começa com uma altura mínima, pra o 1º grau não sumir
  const y = (x) => H - pad - (H - 2 * pad) * (0.18 + (0.82 * (x - pad)) / (W - 2 * pad));
  const lv = LEVELS[level] || LEVELS[1];
  return (
    <span className="difficulty" role="img" aria-label={L(`Dificuldade: ${lv.label} (${level} de 4)`, `Difficulty: ${lv.label} (${level} of 4)`)}>
      {label && <span className="difficulty-label" style={{ color: lv.color }}>{lv.label}</span>}
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
        {[0, 1, 2, 3].map((i) => {
          const x0 = pad + i * step, x1 = x0 + step - gap;
          // traço da mesma cor com junção redonda: arredonda os cantos sem mudar o desenho
          const fill = i < level ? lv.color : '#2b2b2b';
          return <polygon key={i} points={`${x0},${H - pad} ${x1},${H - pad} ${x1},${y(x1)} ${x0},${y(x0)}`}
            fill={fill} stroke={fill} strokeWidth={pad * 2} strokeLinejoin="round" />;
        })}
      </svg>
    </span>
  );
}

// Compatibilidade em anel: o traço cobre a porcentagem
export function MatchRing({ value, size = 76, label }) {
  const r = 15.5, c = 2 * Math.PI * r;
  return (
    <span className="match-ring" style={{ width: size, height: size }} role="img" aria-label={label || L(`${value}% compatível`, `${value}% match`)}>
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r={r} className="match-track" />
        <circle cx="18" cy="18" r={r} className="match-value" strokeDasharray={`${(c * value) / 100} ${c}`} />
      </svg>
      <span className="match-num">{value}<small>%</small></span>
    </span>
  );
}

export function Loading({ text = L('Embaralhando…', 'Shuffling…') }) {
  return <div className="loading" role="status"><span className="spinner" aria-hidden="true" />{text}</div>;
}

// Seletor próprio (o menu nativo do <select> não aceita estilo). Segue o padrão "listbox" de acessibilidade:
// setas sobem e descem, Enter ou espaço escolhe, Esc fecha, Home e End vão às pontas, letras pulam para a opção.
export function Select({ value, onChange, options, label }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef(), list = useRef(), btn = useRef();
  const id = useId();
  const current = Math.max(0, options.findIndex(([v]) => v === value));

  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!root.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    list.current?.focus();
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);
  useEffect(() => { if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' }); }, [open, active]);

  const show = () => { setActive(current); setOpen(true); };
  const pick = (i) => { onChange(options[i][0]); setOpen(false); btn.current?.focus(); };
  function onListKey(e) {
    const last = options.length - 1;
    const keys = { ArrowDown: () => setActive((a) => Math.min(last, a + 1)), ArrowUp: () => setActive((a) => Math.max(0, a - 1)),
      Home: () => setActive(0), End: () => setActive(last), Enter: () => pick(active), ' ': () => pick(active),
      Escape: () => { setOpen(false); btn.current?.focus(); }, Tab: () => setOpen(false) };
    if (keys[e.key]) { if (e.key !== 'Tab') e.preventDefault(); keys[e.key](); return; }
    if (e.key.length === 1) {
      const k = e.key.toLowerCase();
      const i = options.findIndex(([, l], j) => j > active && l.toLowerCase().startsWith(k));
      const j = i >= 0 ? i : options.findIndex(([, l]) => l.toLowerCase().startsWith(k));
      if (j >= 0) setActive(j);
    }
  }

  return (
    <div className={`select ${open ? 'is-open' : ''}`} ref={root}>
      <button ref={btn} type="button" className="select-btn" aria-haspopup="listbox" aria-expanded={open} aria-label={`${label}: ${options[current][1]}`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => { if (['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); show(); } }}>
        <span>{options[current][1]}</span>
        <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <ul ref={list} className="select-list" role="listbox" tabIndex={-1} aria-label={label}
          aria-activedescendant={`${id}-${active}`} onKeyDown={onListKey}>
          {options.map(([v, l], i) => (
            <li key={v} id={`${id}-${i}`} role="option" aria-selected={i === current}
              className={`select-opt ${i === active ? 'is-active' : ''}`}
              onPointerEnter={() => setActive(i)} onClick={() => pick(i)}>
              {l}
              {i === current && <svg width="12" height="10" viewBox="0 0 12 10" aria-hidden="true"><path d="M1.5 5.2l3 3 6-6.4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Botão de favoritar: com texto (padrão) ou só o coração (compact)
export function FavButton({ slug, name, compact = false, className = '' }) {
  const on = useFavs().some((f) => f.slug === slug);
  const label = on ? L(`Tirar ${name} dos favoritos`, `Remove ${name} from favorites`) : L(`Favoritar ${name}`, `Add ${name} to favorites`);
  return (
    <button type="button" className={`btn ${compact ? 'btn-icon' : ''} fav-btn ${on ? 'is-on' : ''} ${className}`} aria-pressed={on}
      aria-label={label} title={label} onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleFav(slug); }}>
      <Heart size={compact ? 18 : 16} strokeWidth={2} fill={on ? 'currentColor' : 'none'} aria-hidden="true" />
      {!compact && (on ? L('Favoritado', 'Favorited') : L('Favoritar', 'Favorite'))}
    </button>
  );
}
