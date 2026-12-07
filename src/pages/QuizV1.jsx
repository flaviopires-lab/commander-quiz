import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { QUESTIONS, visibleQuestions, optionsFor, COLORS, TRIBES } from '../lib/v1/questions.js';
import { buildProfile, colorShare, recommend, reasons, tribeOptionsFactory } from '../lib/v1/engine.js';
import { loadIndex, loadRate } from '../lib/data.js';
import { saveRun } from '../lib/runs.js';
import { commanderArt, Loading } from '../components/ui.jsx';
import { go } from '../App.jsx';

const DEPENDENTS = { familia: ['tribo'], estilo: ['vitoria'] };
const PREREQ = { tribo: 'familia', vitoria: 'estilo' };

// Quiz antigo, mantido para comparar com o novo: abra o site com ?engine=v1
export default function QuizV1() {
  const [index, setIndex] = useState(null);
  const [rate, setRate] = useState(5.4);
  const [answers, setAnswers] = useState({});
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const reduce = useReducedMotion();
  const advanceTimer = useRef();
  const keyHandler = useRef();
  useEffect(() => {
    const on = (e) => keyHandler.current?.(e);
    window.addEventListener('keydown', on);
    return () => { window.removeEventListener('keydown', on); clearTimeout(advanceTimer.current); };
  }, []);

  useEffect(() => { loadIndex().then(setIndex); loadRate().then((r) => setRate(r.value)); }, []);
  const extra = useMemo(() => index && { tribeOptions: tribeOptionsFactory(index) }, [index]);
  // Arte das opções de família: os comandantes mais populares de tipos diferentes daquela família
  const familyArt = useMemo(() => {
    if (!index) return {};
    const byPop = [...index].sort((a, b) => b.popularity - a.popularity);
    const out = {}, used = new Set();
    for (const fam of new Set(Object.values(TRIBES).map(([f]) => f))) {
      const seen = new Set(), list = [];
      for (const c of byPop) {
        const t = Object.entries(c.tribes).find(([k, w]) => w >= 0.5 && TRIBES[k]?.[0] === fam && !seen.has(k));
        if (t && !used.has(c)) { seen.add(t[0]); used.add(c); list.push(c); if (list.length === 3) break; }
      }
      out[fam] = list;
    }
    out.nenhuma = byPop.filter((c) => !Object.values(c.tribes).some((w) => w >= 0.5)).slice(0, 3);
    return out;
  }, [index]);

  if (!index) return <Loading />;
  const qs = visibleQuestions(answers);
  const q = qs[step];
  const opts = optionsFor(q, answers, extra);
  const chosen = answers[q.id] || [];
  const profile = buildProfile(answers, extra);
  const share = colorShare(profile);
  const isLast = step === qs.length - 1;
  // total estimado: conta as perguntas condicionais enquanto a resposta que decide ainda não veio
  const total = QUESTIONS.filter((x) => !x.when || x.when(answers) || !answers[PREREQ[x.id]]?.length).length;

  function finish(final) {
    const P = buildProfile(final, extra);
    const picks = recommend(index, P, rate);
    const run = saveRun({
      id: Date.now().toString(36), date: new Date().toISOString(), v: 1, answers: final, colors: colorShare(P),
      top: picks.map((p) => ({ slug: p.c.slug, match: p.match, reasons: reasons(p.c, P, p.price) })),
    });
    go(`resultado/${run.id}`);
  }
  function next(final = answers) {
    const vis = visibleQuestions(final);
    if (step >= vis.length - 1) return finish(final);
    setDir(1); setStep(step + 1);
  }
  function choose(id) {
    clearTimeout(advanceTimer.current);
    let list;
    if (q.max > 1) {
      list = chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id].slice(-q.max);
    } else list = [id];
    const nextAnswers = { ...answers, [q.id]: list };
    for (const d of DEPENDENTS[q.id] || []) if (answers[q.id]?.[0] !== id) delete nextAnswers[d];
    setAnswers(nextAnswers);
    if (!(q.max > 1)) advanceTimer.current = setTimeout(() => next(nextAnswers), reduce ? 60 : 320);
  }
  function back() { if (step > 0) { setDir(-1); setStep(step - 1); } }

  // atalhos de teclado: 1–9 escolhe, Enter avança, ← volta
  keyHandler.current = (e) => {
    if (e.target.closest?.('input, textarea') || e.metaKey || e.ctrlKey) return;
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= opts.length) choose(opts[n - 1].id);
    else if (e.key === 'Enter' && chosen.length && q.max > 1) next();
    else if (e.key === 'ArrowLeft') back();
  };

  return (
    <div className="quiz">
      <div className="quiz-progress">
        <button className="btn-ghost" onClick={back} disabled={step === 0} aria-label="Voltar para a pergunta anterior">Voltar</button>
        <div className="pips" aria-label="Seu perfil de cores até agora">
          {Object.entries(COLORS).map(([k, c]) => (
            <span key={k} className="pip" title={c.name} style={{ '--c': c.hex, '--lvl': Math.min(1, share[k] * 2.2) }}>
              <img src={`https://svgs.scryfall.io/card-symbols/${k}.svg`} alt="" width="22" height="22" />
            </span>
          ))}
        </div>
        <span className="counter">{step + 1} de {total}</span>
        <div className="bar" aria-hidden="true"><span style={{ width: `${((step + (chosen.length ? 1 : 0)) / total) * 100}%` }} /></div>
      </div>

      <AnimatePresence mode="wait" custom={dir}>
        <motion.section key={q.id} className="question"
          custom={dir}
          initial={reduce ? false : { opacity: 0, x: 40 * dir }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, x: -40 * dir }}
          transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}>
          <h1>{q.title}</h1>
          {q.hint && <p className="hint">{q.hint}</p>}
          <div className={`options ${opts.some((o) => o.artOf) || q.id === 'familia' ? 'with-art' : ''}`} role={q.max > 1 ? 'group' : 'radiogroup'} aria-label={q.title}>
            {opts.map((o, i) => {
              const sel = chosen.includes(o.id);
              const arts = o.artOf ? [o.artOf] : q.id === 'familia' ? familyArt[o.id] || [] : [];
              return (
                <motion.button key={o.id} type="button" className={`option ${sel ? 'is-selected' : ''}`}
                  role={q.max > 1 ? 'checkbox' : 'radio'} aria-checked={sel}
                  onClick={() => choose(o.id)} whileTap={reduce ? undefined : { scale: 0.97 }}>
                  {arts.length > 0 && <span className="option-art" aria-hidden="true">{arts.map((a) => <span key={a.slug} style={{ backgroundImage: `url(${commanderArt(a)})` }} />)}</span>}
                  <span className="option-key" aria-hidden="true">{i + 1}</span>
                  <span className="option-label">{o.label}</span>
                  {o.sub && <span className="option-sub">{o.sub}</span>}
                </motion.button>
              );
            })}
          </div>
          {q.max > 1 && (
            <div className="actions">
              <button className="btn btn-primary" disabled={!chosen.length} onClick={() => next()}>{isLast ? 'Ver meus comandantes' : 'Continuar'}</button>
              <span className="muted">{chosen.length} de {q.max} escolhidas</span>
            </div>
          )}
        </motion.section>
      </AnimatePresence>
    </div>
  );
}
