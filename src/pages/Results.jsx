import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { resolveRun } from '../lib/resolve.js';
import { encodeAnswers } from '../lib/engine.js';
import { loadRuns } from '../lib/runs.js';
import { brl, ligaMagic } from '../lib/data.js';
import { Identity, UniverseBadge, commanderCard, Loading, Difficulty, MatchRing } from '../components/ui.jsx';
import ColorBar from '../components/ColorBar.jsx';

// Posição no leque: o 1º no centro, o 2º à esquerda, o 3º à direita e assim por diante
const fanOrder = (n) => { const o = []; for (let i = 0; i < n; i++) i % 2 ? o.unshift(i) : o.push(i); return o; };

export default function Results({ runId, code }) {
  const ref = runId || (code ? `r-${code}` : null);
  const [run, setRun] = useState(undefined);
  const [sel, setSel] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const reduce = useReducedMotion();
  const fanRef = useRef();
  // no celular o leque vira uma fileira rolável: traz a carta escolhida pro centro
  useEffect(() => {
    const el = fanRef.current?.children[fanOrder(run?.picks.length || 0).indexOf(sel)];
    if (el && fanRef.current.scrollWidth > fanRef.current.clientWidth) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
  }, [sel, reduce, run]);

  useEffect(() => { setRun(undefined); resolveRun(ref).then(setRun); }, [ref]);
  useEffect(() => { if (run) { const t = setTimeout(() => setRevealed(true), reduce ? 0 : 1300); return () => clearTimeout(t); } }, [run, reduce]);

  if (run === undefined) return <Loading text="Distribuindo as cartas…" />;
  if (!run) return <div className="empty"><h1>Não achamos essa rodada</h1><p>Ela pode ter sido apagada deste navegador. Faça o teste de novo pra gerar uma nova.</p><a className="btn btn-primary" href="#/quiz">Fazer o teste</a></div>;

  const pick = run.picks[sel];
  const c = pick.c;
  const others = loadRuns().filter((r) => r.id !== run.id);
  const shareUrl = `${location.origin}${location.pathname}#/r/${encodeAnswers(run.answers)}`;
  async function copy() {
    try { await navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(() => setCopied(false), 2200); } catch { setCopied(false); }
  }

  return (
    <div className="results">
      <div className="results-head">
        <h1>{run.shared ? 'Os cinco comandantes desta rodada' : 'Seus cinco comandantes'}</h1>
        <ColorBar share={run.colors} />
      </div>

      <div className="fan" ref={fanRef} role="tablist" aria-label="Comandantes recomendados">
        {fanOrder(run.picks.length).map((i, pos) => {
          const p = run.picks[i];
          const n = run.picks.length, mid = (n - 1) / 2, off = pos - mid;
          const active = i === sel;
          return (
            <div key={p.c.slug} className={`fan-slot ${active ? 'is-active' : ''}`} style={{ '--off': off, '--abs': Math.abs(off), zIndex: active ? 10 : 5 - Math.abs(off) }}>
              <motion.button role="tab" aria-selected={active} aria-label={`${i + 1}º: ${p.c.name}${p.match ? `, ${p.match}% compatível` : ''}`} className="fan-card"
                onClick={() => setSel(i)}
                initial={reduce ? false : { y: -320, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: reduce ? 0 : i * 0.12, type: 'spring', stiffness: 150, damping: 19 }}>
                <motion.span className="flip" initial={false}
                  animate={{ rotateY: revealed ? 0 : 180 }}
                  transition={{ delay: reduce ? 0 : i * 0.14, duration: reduce ? 0 : 0.55, ease: [0.3, 0.7, 0.2, 1] }}>
                  <img className="face" src={commanderCard(p.c)} alt="" />
                  <span className="back" aria-hidden="true" />
                </motion.span>
                <span className="fan-match" aria-hidden="true">{p.match ? <>{p.match}<small>%</small></> : `${i + 1}º`}</span>
              </motion.button>
            </div>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.section key={c.slug} className="pick" role="tabpanel"
          initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <div className="pick-head">
            {pick.match && <MatchRing value={pick.match} />}
            <div>
              <p className="eyebrow">{sel === 0 ? 'O mais compatível com você' : `${sel + 1}ª opção`}{pick.match ? ` · ${pick.match}% compatível` : ''}</p>
              <div className="pick-title">
                <h2>{c.name}</h2>
                <Identity colors={c.colors} size={20} />
                <UniverseBadge u={c.universe} />
              </div>
            </div>
          </div>
          <p className="pick-summary">{c.summary}</p>
          <div className="pick-grid">
            <div>
              <h3>Por que combina com você</h3>
              <ul className="reasons">{pick.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
            <dl className="facts">
              <div><dt>Versão barata</dt><dd>{brl(c.budgetUSD, run.rate)}<small> aprox.</small></dd></div>
              <div className="facts-diff"><dt>Dificuldade</dt><dd><Difficulty level={c.complexity} /></dd></div>
              <div><dt>Decks no EDHREC</dt><dd>{c.popularity ? c.popularity.toLocaleString('pt-BR') : 'Poucos ainda'}</dd></div>
            </dl>
          </div>
          <div className="actions">
            <a className="btn btn-primary" href={`#/c/${c.slug}/${run.shared ? '' : run.id}`}>Ver o deck completo</a>
            <a className="btn" href={ligaMagic(c.name)} target="_blank" rel="noreferrer">Preço na LigaMagic</a>
          </div>
        </motion.section>
      </AnimatePresence>

      <div className="results-foot">
        <a className="btn" href="#/quiz">Refazer o teste</a>
        {!run.shared && others.length > 0 && <a className="btn" href={`#/comparar/${others[0].id}/${run.id}`}>Comparar com a rodada anterior</a>}
        {run.shared && others.length > 0 && <a className="btn" href={`#/comparar/${others[0].id}/${run.id}`}>Comparar com a minha última rodada</a>}
        <button className="btn" onClick={copy}>{copied ? 'Link copiado' : 'Copiar link desta rodada'}</button>
      </div>
    </div>
  );
}
