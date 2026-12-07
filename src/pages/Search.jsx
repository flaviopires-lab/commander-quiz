import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { scry, loadRate, loadIndex, brl, ligaMagic, storeName } from '../lib/data.js';
import { L, EN, LOCALE } from '../lib/i18n.js';
import { COLORS } from '../lib/questions.js';
import { CardImg, Select } from '../components/ui.jsx';

const CMCS = [['', L('Qualquer custo', 'Any mana value')], ...[0, 1, 2, 3, 4, 5, 6].map((n) => [String(n), L(`Custo ${n}`, `Mana value ${n}`)]), ['7', L('Custo 7 ou mais', 'Mana value 7+')]];
const TYPES = [['', L('Todos os tipos', 'All types')], ['creature', L('Criatura', 'Creature')], ['instant', L('Mágica instantânea', 'Instant')], ['sorcery', L('Feitiço', 'Sorcery')], ['artifact', L('Artefato', 'Artifact')], ['enchantment', L('Encantamento', 'Enchantment')], ['planeswalker', 'Planeswalker'], ['land', L('Terreno', 'Land')], ['legendary', L('Lendária', 'Legendary')]];
const face = (c) => c.image_uris || c.card_faces?.[0]?.image_uris || {};
const usd = (c) => { const v = parseFloat(c.prices?.usd ?? c.prices?.usd_foil ?? ''); return Number.isFinite(v) ? v : null; };

export default function Search({ initial = '' }) {
  const [text, setText] = useState(initial);
  const [colors, setColors] = useState([]);
  const [type, setType] = useState('');
  const [cmc, setCmc] = useState('');
  const [onlyCmd, setOnlyCmd] = useState(false);
  const [res, setRes] = useState({ status: 'idle', cards: [], total: 0, next: null });
  const [open, setOpen] = useState(null);
  const [rate, setRate] = useState(5.4);
  const [quiz, setQuiz] = useState(new Map());
  const reduce = useReducedMotion();
  const seq = useRef(0);

  useEffect(() => { loadRate().then((r) => setRate(r.value)); loadIndex().then((i) => setQuiz(new Map(i.map((c) => [c.name, c.slug])))); }, []);

  const query = useMemo(() => {
    const parts = ['legal:commander'];
    if (colors.length) parts.push(colors.includes('C') ? 'c:c' : `c>=${colors.join('')}`);
    if (type) parts.push(`t:${type}`);
    if (cmc) parts.push(cmc === '7' ? 'mv>=7' : `mv=${cmc}`);
    if (onlyCmd) parts.push('is:commander');
    return parts.join(' ');
  }, [colors, type, cmc, onlyCmd]);

  useEffect(() => {
    const t = text.trim();
    const hasFilter = query !== 'legal:commander';
    if (!t && !hasFilter) { setRes({ status: 'idle', cards: [], total: 0, next: null }); return; }
    const my = ++seq.current;
    setRes((r) => ({ ...r, status: 'loading' }));
    const timer = setTimeout(async () => {
      try {
        const base = 'https://api.scryfall.com/cards/search?unique=cards&order=edhrec&q=';
        const en = await scry(base + encodeURIComponent(`${query} ${t}`));
        let pt = { data: [] };
        if (t && !EN && my === seq.current) pt = await scry(base + encodeURIComponent(`${query} lang:pt ${t}`) + '&include_multilingual=true');
        if (my !== seq.current) return;
        const seen = new Set();
        const cards = [...(en.data || []), ...(pt.data || [])].filter((c) => (seen.has(c.oracle_id) ? false : seen.add(c.oracle_id)));
        setRes({ status: cards.length ? 'done' : 'empty', cards, total: (en.total_cards || 0) + (pt.total_cards || 0), next: en.has_more ? en.next_page : null });
      } catch {
        if (my === seq.current) setRes({ status: 'error', cards: [], total: 0, next: null });
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [text, query]);

  async function more() {
    const d = await scry(res.next);
    setRes((r) => ({ ...r, cards: [...r.cards, ...(d.data || [])], next: d.has_more ? d.next_page : null }));
  }
  const toggleColor = (k) => setColors((cs) => (k === 'C' ? (cs.includes('C') ? [] : ['C']) : cs.includes(k) ? cs.filter((x) => x !== k) : [...cs.filter((x) => x !== 'C'), k]));

  return (
    <div className="search">
      <h1>{L('Buscar cartas', 'Card search')}</h1>
      <div className="search-bar">
        <label className="sr-only" htmlFor="q">{L('Nome ou texto da carta', 'Card name or text')}</label>
        <input id="q" type="search" autoComplete="off" placeholder={L('Nome em inglês ou português, ou um pedaço do texto', 'Card name or a piece of its text')} value={text} onChange={(e) => setText(e.target.value)} autoFocus />
      </div>
      <div className="filters">
        <div className="color-filter" role="group" aria-label={L('Cores', 'Colors')}>
          {Object.entries(COLORS).map(([k, c]) => (
            <button key={k} type="button" aria-pressed={colors.includes(k)} className="color-btn" onClick={() => toggleColor(k)} title={c.name}>
              <img src={`https://svgs.scryfall.io/card-symbols/${k}.svg`} alt={c.name} width="24" height="24" />
            </button>
          ))}
        </div>
        <Select label={L('Tipo', 'Type')} value={type} onChange={setType} options={TYPES} />
        <Select label={L('Custo de mana', 'Mana value')} value={String(cmc)} onChange={setCmc} options={CMCS} />
        <label className="toggle"><input type="checkbox" checked={onlyCmd} onChange={(e) => setOnlyCmd(e.target.checked)} /> {L('Só comandantes', 'Commanders only')}</label>
      </div>
      <p className="muted small" aria-live="polite">
        {res.status === 'loading' && L('Buscando…', 'Searching…')}
        {res.status === 'done' && L(`${res.total.toLocaleString(LOCALE)} cartas legais em Commander. As mais usadas aparecem primeiro.`, `${res.total.toLocaleString(LOCALE)} Commander-legal cards. Most played first.`)}
        {res.status === 'empty' && L('Nenhuma carta encontrada. Tente outro nome, menos filtros ou o nome em inglês.', 'No cards found. Try another name or fewer filters.')}
        {res.status === 'error' && L('A Scryfall não respondeu. Espere alguns segundos e tente de novo.', "Scryfall didn't respond. Wait a few seconds and try again.")}
      </p>
      {res.status === 'idle' && (
        <div className="search-empty">
          {/* Ilustração em tons de cinza: três cartas em leque e uma lupa */}
          <svg viewBox="0 0 160 124" width="168" height="130" aria-hidden="true">
            <rect x="34" y="20" width="56" height="78" rx="6" fill="#161616" stroke="#333" strokeWidth="1.5" transform="rotate(-14 62 59)" />
            <rect x="62" y="20" width="56" height="78" rx="6" fill="#1a1a1a" stroke="#383838" strokeWidth="1.5" transform="rotate(12 90 59)" />
            <rect x="48" y="14" width="58" height="82" rx="6" fill="#212121" stroke="#4a4a4a" strokeWidth="1.5" />
            <rect x="54" y="21" width="46" height="32" rx="3" fill="#2e2e2e" />
            <path d="M54 53 l12 -12 l8 7 l10 -11 l16 16 z" fill="#3a3a3a" />
            <circle cx="66" cy="31" r="3.5" fill="#3a3a3a" />
            <rect x="54" y="60" width="40" height="3.5" rx="1.75" fill="#3a3a3a" />
            <rect x="54" y="68" width="32" height="3.5" rx="1.75" fill="#333" />
            <rect x="54" y="76" width="36" height="3.5" rx="1.75" fill="#333" />
            <circle cx="112" cy="84" r="17" fill="#0a0a0a" stroke="#9a9a9a" strokeWidth="4" />
            <path d="M103 79 a10 10 0 0 1 8 -6" fill="none" stroke="#5c5c5c" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M124.5 96.5 L138 110" stroke="#9a9a9a" strokeWidth="7" strokeLinecap="round" />
          </svg>
          <h2>{L('Encontre qualquer carta', 'Find any card')}</h2>
          <p className="muted">{L('Digite um nome ou um pedaço do texto, ou escolha um filtro. Cores marcadas mostram cartas que têm todas elas.', 'Type a name or a piece of the text, or pick a filter. Selected colors show cards that have all of them.')}</p>
        </div>
      )}
      <div className="grid" aria-busy={res.status === 'loading'}>
        {res.status === 'loading' && !res.cards.length && Array.from({ length: 12 }, (_, i) => <span key={i} className="grid-card"><span className="skel" style={{ aspectRatio: '488 / 680' }} /></span>)}
        {res.cards.map((c) => (
          <button key={c.id} className="grid-card" onClick={() => setOpen(c)}>
            <CardImg src={face(c).normal} alt={c.printed_name || c.name} loading="lazy" />
          </button>
        ))}
      </div>
      {res.next && <div className="actions center"><button className="btn" onClick={more}>{L('Carregar mais', 'Load more')}</button></div>}

      <AnimatePresence>
        {open && (
          <motion.div className="modal" role="dialog" aria-modal="true" aria-label={open.name} onClick={(e) => e.target === e.currentTarget && setOpen(null)}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onKeyDown={(e) => e.key === 'Escape' && setOpen(null)}>
            <motion.div className="modal-body" initial={reduce ? false : { y: 24, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 12, opacity: 0 }}>
              <CardImg className="modal-card" src={face(open).large || face(open).normal} />
              <div>
                <h2>{open.printed_name || open.name}</h2>
                {open.printed_name && <p className="muted">{open.name}</p>}
                <p className="muted">{open.printed_type_line || open.type_line}</p>
                <p className="oracle-text">{open.printed_text || open.oracle_text || open.card_faces?.map((f) => f.oracle_text).join('\n\n')}</p>
                <p><strong>{brl(usd(open), rate)}</strong> <span className="muted small">{L('aprox., convertido do preço em dólar', 'approx.')}</span></p>
                <div className="actions">
                  {quiz.has(open.name) && <a className="btn btn-primary" href={`#/c/${quiz.get(open.name)}`}>{L('Ver como comandante', 'See as a commander')}</a>}
                  <a className="btn" href={open.scryfall_uri} target="_blank" rel="noreferrer">{L('Ver na Scryfall', 'See on Scryfall')}</a>
                  <a className="btn" href={ligaMagic(open.name)} target="_blank" rel="noreferrer">{L('Preço na', 'Price on')} {storeName}</a>
                  <button className="btn-ghost" onClick={() => setOpen(null)} autoFocus>{L('Fechar', 'Close')}</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
