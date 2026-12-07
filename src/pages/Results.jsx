import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { resolveRun } from '../lib/resolve.js';
import { encodeAnswers, recommend, reasons, attention, colorShare, profileSentence, thumb, REFINE, ROLES, tribeChoices, packProfile } from '../lib/engine.js';
import { loadRuns, saveRun } from '../lib/runs.js';
import { brl, ligaMagic, cardImg, storeName } from '../lib/data.js';
import { L, EN, LOCALE } from '../lib/i18n.js';
import { Identity, UniverseBadge, commanderCard, Loading, Difficulty, MatchRing, CardImg, Select, FavButton } from '../components/ui.jsx';
import { ProfileSliders } from './Quiz.jsx';
import ColorBar from '../components/ColorBar.jsx';

// Posição no leque: o 1º no centro, o 2º à esquerda, o 3º à direita e assim por diante
const fanOrder = (n) => { const o = []; for (let i = 0; i < n; i++) i % 2 ? o.unshift(i) : o.push(i); return o; };

const RELAX_TEXT = {
  price: L('Ampliamos o orçamento para achar opções que combinam com você.', 'We stretched the budget to find options that fit you.'),
  cx: L('Incluímos comandantes um pouco mais complexos do que o limite que você deu.', 'We included commanders a bit more complex than the limit you set.'),
  colors: L('Abrimos o número de cores em uma para achar opções suficientes.', 'We allowed one more color to find enough options.'),
};
// O orçamento fica guardado em reais; no site em inglês as faixas são em dólar
const budgetOptions = (rate) => EN
  ? [[0, 'No limit'], ...[30, 60, 100, 200].map((usd) => [Math.round(usd * rate), `Up to $${usd}`])]
  : [[0, 'Sem limite'], [150, 'Até R$ 150'], [300, 'Até R$ 300'], [500, 'Até R$ 500'], [1000, 'Até R$ 1.000']];

export default function Results({ runId, code }) {
  const ref = runId || (code ? `r-${code}` : null);
  const [run, setRun] = useState(undefined);
  const [P, setP] = useState(null);
  useEffect(() => { setRun(undefined); resolveRun(ref).then((r) => { setRun(r); setP(r?.v === 2 ? r.P : null); }); }, [ref]);

  if (run === undefined) return <Loading text={L('Distribuindo as cartas…', 'Dealing the cards…')} />;
  if (!run) return <div className="empty"><h1>{L('Não achamos essa rodada', "We couldn't find this run")}</h1><p>{L('Ela pode ter sido apagada deste navegador. Faça o teste de novo pra gerar uma nova.', 'It may have been deleted from this browser. Take the quiz again to get a new one.')}</p><a className="btn btn-primary" href="#/quiz">{L('Fazer o teste', 'Take the quiz')}</a></div>;
  if (run.v !== 2) return <ResultsView run={run} picks={run.picks} colors={run.colors} shareUrl={`#/r/${encodeAnswers(run.answers)}`} />;
  return <ResultsV2 run={run} P={P} setP={setP} />;
}

function ResultsV2({ run, P, setP }) {
  const { index, rate } = run;
  const [edits, setEdits] = useState({});
  const [showTribes, setShowTribes] = useState(!!P.tribe);
  const result = useMemo(() => recommend(index, P, rate), [index, P, rate]);
  const picks = result.picks.map((p) => ({ ...p, reasons: reasons(p.c, P, p.price), attention: attention(p.c, P, p.price) }));
  const tribes = useMemo(() => tribeChoices(index), [index]);
  const dirty = useRef(false);

  // cada ajuste fica salvo na rodada (só neste navegador)
  useEffect(() => {
    if (run.shared || !dirty.current) return;
    saveRun({ ...loadRuns().find((r) => r.id === run.id), P: packProfile(P), colors: colorShare(P),
      top: picks.map((p) => ({ slug: p.c.slug, role: p.role, pct: p.pct, label: p.label, reasons: p.reasons, attention: p.attention })) });
  }, [P]); // eslint-disable-line react-hooks/exhaustive-deps

  function change(next, logEntry) {
    dirty.current = true;
    setP(next);
    if (!run.shared && logEntry) {
      const r = loadRuns().find((x) => x.id === run.id);
      if (r) saveRun({ ...r, log: { ...(r.log || {}), resultado: [...(r.log?.resultado || []), logEntry] } });
    }
  }
  // sliders: aplica direto no perfil
  function onEdits(next) {
    setEdits(next);
    const Q = { ...P, s: { ...P.s }, m: { ...P.m }, t: { ...P.t } };
    for (const [key, v] of Object.entries(next)) { const [g, k] = key.split('.'); if (Math.abs(v) < 0.01) delete Q[g][k]; else Q[g][k] = v; }
    change(Q);
  }
  const keys = useMemo(() => ['s', 'm', 't'].flatMap((g) => Object.entries(run.P[g]).map(([k, v]) => [`${g}.${k}`, v])).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 6).map(([k]) => k), [run.P]);
  const avgPrice = picks.reduce((a, p) => a + p.price, 0) / Math.max(1, picks.length);

  const panel = (
    <section className="adjust">
      <h2>{L('Ajustar o resultado', 'Adjust the result')}</h2>
      <p className="muted small">{L('Tudo recalcula na hora.', 'Everything updates instantly.')}</p>
      <div className="refine">
        {Object.entries(REFINE).map(([k, r]) => (
          <button key={k} className="btn btn-small" onClick={() => change(r.apply(P, { picks, avgPrice }), { refino: k })}>{r.label}</button>
        ))}
        <button className={`btn btn-small ${showTribes ? 'btn-primary' : ''}`} onClick={() => { if (showTribes && P.tribe) change({ ...P, tribe: null }); setShowTribes(!showTribes); }}>{L('Quero um tipo de criatura', 'I want a creature type')}</button>
      </div>
      <div className="adjust-row">
        {showTribes && (
          <div><h3>{L('Tipo de criatura', 'Creature type')}</h3>
            <Select label={L('Tipo de criatura', 'Creature type')} value={P.tribe || ''} onChange={(t) => change({ ...P, tribe: t || null }, { tipo: t })}
              options={[['', L('Nenhum', 'None')], ...tribes.map((t) => [t.id, `${t.label} (${t.n})`])]} />
          </div>
        )}
        <div><h3>{L('Orçamento da versão barata', 'Budget deck price')}</h3>
          <Select label={L('Orçamento', 'Budget')} value={Number.isFinite(P.budget[1]) ? P.budget[1] : 0} onChange={(v) => change({ ...P, budget: [0, v || Infinity] }, { orcamento: v })}
            options={(() => { const B = budgetOptions(rate); return B.some(([v]) => v === P.budget[1]) || !Number.isFinite(P.budget[1]) ? B : [...B, [P.budget[1], `${L('Até', 'Up to')} ${brl(P.budget[1] / rate, rate)}`]]; })()} />
        </div>
      </div>
      <ProfileSliders P={P} edits={edits} setEdits={onEdits} keys={keys} />
    </section>
  );

  return (
    <ResultsView run={run} picks={picks} colors={colorShare(P)} sentence={profileSentence(P)} relaxed={result.relaxed} panel={panel}
      shareUrl={`#/r/${encodeAnswers({ v: 2, P: packProfile(P) })}`}
      onThumb={(p, up) => change(thumb(P, p.c, picks.filter((x) => x !== p).map((x) => x.c), up), { [up ? 'gostei' : 'nao_gostei']: p.c.slug })} />
  );
}

function ResultsView({ run, picks, colors, sentence, relaxed = [], panel, shareUrl, onThumb }) {
  const [sel, setSel] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const reduce = useReducedMotion();
  const fanRef = useRef();
  const v2 = run.v === 2;
  // no celular o leque vira uma fileira rolável: traz a carta escolhida pro centro
  useEffect(() => {
    const el = fanRef.current?.children[fanOrder(picks.length).indexOf(sel)];
    if (el && fanRef.current.scrollWidth > fanRef.current.clientWidth) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
  }, [sel, reduce, picks.length]);
  useEffect(() => { const t = setTimeout(() => setRevealed(true), reduce ? 0 : 1300); return () => clearTimeout(t); }, [reduce]);
  useEffect(() => { if (sel >= picks.length) setSel(0); }, [picks.length, sel]);

  if (!picks.length) return (
    <div className="results"><div className="empty"><h1>{L('Nenhum comandante passou nos filtros', 'No commander passed the filters')}</h1><p>{L('Tente afrouxar o orçamento, as cores ou o tipo de criatura.', 'Try loosening the budget, the colors or the creature type.')}</p></div>{panel}</div>
  );
  const pick = picks[Math.min(sel, picks.length - 1)];
  const c = pick.c;
  const others = loadRuns().filter((r) => r.id !== run.id);
  const url = `${location.origin}${location.pathname}${shareUrl}`;
  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2200); } catch { setCopied(false); }
  }
  const pctNum = v2 ? Math.round(pick.pct * 100) : pick.match;

  return (
    <div className="results">
      <div className="results-head">
        <div>
          <h1>{run.shared ? L('Os cinco comandantes desta rodada', 'The five commanders from this run') : L('Seus cinco comandantes', 'Your five commanders')}</h1>
          {sentence && <p className="profile-line">{sentence}</p>}
        </div>
        <ColorBar share={colors} />
      </div>
      {relaxed.length > 0 && <p className="notice">{relaxed.map((k) => RELAX_TEXT[k]).join(' ')}</p>}

      <div className="fan" ref={fanRef} role="tablist" aria-label={L('Comandantes recomendados', 'Recommended commanders')}>
        {fanOrder(picks.length).map((i, pos) => {
          const p = picks[i];
          const n = picks.length, mid = (n - 1) / 2, off = pos - mid;
          const active = i === sel;
          return (
            <div key={p.c.slug} className={`fan-slot ${active ? 'is-active' : ''}`} style={{ '--off': off, '--abs': Math.abs(off), zIndex: active ? 10 : 5 - Math.abs(off) }}>
              <motion.button role="tab" aria-selected={active} aria-label={`${L(`${i + 1}º`, `#${i + 1}`)}: ${p.c.name}${v2 ? `, ${ROLES[p.role] || ''}` : p.match ? `, ${p.match}% ${L('compatível', 'match')}` : ''}`} className="fan-card"
                onClick={() => setSel(i)}
                initial={reduce ? false : { y: -320, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
                transition={{ delay: reduce ? 0 : i * 0.12, type: 'spring', stiffness: 150, damping: 19 }}>
                <motion.span className="flip" initial={false} animate={{ rotateY: revealed ? 0 : 180 }}
                  transition={{ delay: reduce ? 0 : i * 0.14, duration: reduce ? 0 : 0.55, ease: [0.3, 0.7, 0.2, 1] }}>
                  <img className="face" src={commanderCard(p.c)} alt="" />
                  <span className="back" aria-hidden="true" />
                </motion.span>
                <span className="fan-match" aria-hidden="true">{v2 ? L(`${i + 1}º`, `#${i + 1}`) : p.match ? <>{p.match}<small>%</small></> : L(`${i + 1}º`, `#${i + 1}`)}</span>
              </motion.button>
            </div>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.section key={c.slug} className="pick" role="tabpanel"
          initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <div className="pick-head">
            {pctNum ? <MatchRing value={pctNum} label={v2 ? L(`Melhor que ${pctNum}% dos comandantes para você`, `Better than ${pctNum}% of commanders for you`) : undefined} /> : null}
            <div>
              <p className="eyebrow">{v2 ? `${ROLES[pick.role] || L(`${sel + 1}ª opção`, `Option ${sel + 1}`)} · ${pick.label}` : `${sel === 0 ? L('O mais compatível com você', 'Your best match') : L(`${sel + 1}ª opção`, `Option ${sel + 1}`)}${pick.match ? ` · ${pick.match}% ${L('compatível', 'match')}` : ''}`}</p>
              <div className="pick-title">
                <h2>{c.name}</h2>
                <Identity colors={c.colors} size={20} />
                <UniverseBadge u={c.universe} />
              </div>
              {v2 && <p className="muted small">{L(`Melhor que ${pctNum}% dos comandantes para o seu perfil`, `Better than ${pctNum}% of commanders for your profile`)}</p>}
            </div>
          </div>
          <p className="pick-summary">{c.summary}</p>
          <div className="pick-grid">
            <div>
              <h3>{L('Por que combina com você', 'Why it fits you')}</h3>
              <ul className="reasons">{pick.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
              {pick.attention && <p className="attention"><strong>{L('Atenção:', 'Heads up:')}</strong> {pick.attention}</p>}
            </div>
            <dl className="facts">
              <div><dt>{L('Versão barata', 'Budget deck')}</dt><dd>{brl(c.budgetUSD, run.rate)}<small> {L('aprox.', 'approx.')}</small></dd></div>
              <div className="facts-diff"><dt>{L('Dificuldade', 'Difficulty')}</dt><dd><Difficulty level={c.complexity} /></dd></div>
              <div><dt>{L('Decks no EDHREC', 'Decks on EDHREC')}</dt><dd>{(c.decks || c.popularity) ? (c.decks || c.popularity).toLocaleString(LOCALE) : L('Poucos ainda', 'Few so far')}</dd></div>
            </dl>
          </div>
          {v2 && c.sig?.length > 0 && (
            <div className="sig">
              <h3>{L('Cartas típicas', 'Signature cards')}</h3>
              <div className="sig-cards">
                {c.sig.map((s) => <a key={s.id} href={`https://scryfall.com/search?q=${encodeURIComponent(`!"${s.name}"`)}`} target="_blank" rel="noreferrer"><CardImg src={cardImg(s.id)} alt={s.name} loading="lazy" /></a>)}
              </div>
            </div>
          )}
          <div className="actions">
            <a className="btn btn-primary" href={`#/c/${c.slug}/${run.shared ? '' : run.id}`}>{L('Ver o deck completo', 'See the full deck')}</a>
            <a className="btn" href={ligaMagic(c.name)} target="_blank" rel="noreferrer">{L('Preço na', 'Price on')} {storeName}</a>
            <FavButton slug={c.slug} name={c.name} />
            {onThumb && (
              <span className="thumbs">
                <button className="btn btn-small" onClick={() => onThumb(pick, true)} aria-label={L(`Gostei de ${c.name}: mostrar mais parecidos`, `I like ${c.name}: show more like it`)}>👍 {L('Mais assim', 'More like this')}</button>
                <button className="btn btn-small" onClick={() => onThumb(pick, false)} aria-label={L(`Não gostei de ${c.name}: trocar por outro`, `I don't like ${c.name}: swap it`)}>👎 {L('Trocar', 'Swap')}</button>
              </span>
            )}
          </div>
        </motion.section>
      </AnimatePresence>

      {panel}

      <div className="results-foot">
        <a className="btn" href="#/quiz">{L('Refazer o teste', 'Retake the quiz')}</a>
        {others.length > 0 && <a className="btn" href={`#/comparar/${others[0].id}/${run.id}`}>{run.shared ? L('Comparar com a minha última rodada', 'Compare with my last run') : L('Comparar com a rodada anterior', 'Compare with the previous run')}</a>}
        <button className="btn" onClick={copy}>{copied ? L('Link copiado', 'Link copied') : L('Copiar link desta rodada', 'Copy link to this run')}</button>
      </div>
    </div>
  );
}

