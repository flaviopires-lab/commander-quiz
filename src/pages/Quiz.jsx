import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion, useMotionValue, useTransform } from 'motion/react';
import { COLORS, COLOR_OPTIONS, COUNT_OPTIONS, SCALES, BROAD, STATEMENTS, DIM_LABEL, PAIR_ROUNDS, SPECIFIC_COUNT, buildProfile } from '../lib/questions.js';
import { recommend, reasons, attention, colorShare, packProfile, colorHint } from '../lib/engine.js';
import { pickSpecific, pickPair, applyPair, topSlugs } from '../lib/quiz.js';
import { loadIndex, loadRate, store, cardImg } from '../lib/data.js';
import { saveRun } from '../lib/runs.js';
import { commanderArt, Loading, CardImg, Identity } from '../components/ui.jsx';
import { DimIcon, dimStyle } from '../components/dims.jsx';
import { L } from '../lib/i18n.js';
import { go } from '../App.jsx';

const BLOCKS = L(['Básico', 'Escalas', 'O que é divertido', 'Afinando', 'Isso ou aquilo', 'Revisão'], ['Basics', 'Scales', "What's fun", 'Fine-tuning', 'This or that', 'Review']);
const ANSWERS = [[-1, L('Não curto', 'Dislike')], [0, L('Tanto faz', 'Neutral')], [1, L('Curto', 'Like')]];

// Metade das pessoas vê o palpite já marcado na última rodada do "isso ou aquilo", metade não (teste A/B)
function abGroup() {
  let g = store.get('qc.ab');
  if (!g) { g = Math.random() < 0.5 ? 'palpite' : 'controle'; store.set('qc.ab', g); }
  return g;
}

const emptyAnswers = () => ({ cores: [], ncores: null, escalas: {}, afirmacoes: {} });

export default function Quiz() {
  const [index, setIndex] = useState(null);
  const [rate, setRate] = useState(5.4);
  const [ans, setAns] = useState(emptyAnswers);
  const [specific, setSpecific] = useState(null);
  const [pairs, setPairs] = useState([]);      // { a, b, guess, flip, choice, preselected }
  const [skipPairs, setSkipPairs] = useState(false);
  const [edits, setEdits] = useState({});      // ajustes da revisão: { 's.tokens': 0.4, complexity: 3 }
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const reduce = useReducedMotion();
  const timer = useRef();
  const keyHandler = useRef();
  const nextRef = useRef();
  const group = useMemo(abGroup, []);

  useEffect(() => { loadIndex().then(setIndex); loadRate().then((r) => setRate(r.value)); }, []);
  useEffect(() => {
    const on = (e) => keyHandler.current?.(e);
    window.addEventListener('keydown', on);
    return () => { window.removeEventListener('keydown', on); clearTimeout(timer.current); };
  }, []);

  // perfil = respostas → pares do "isso ou aquilo", na ordem
  const baseP = useMemo(() => buildProfile(ans), [ans]);
  const pairedP = useMemo(() => pairs.reduce((P, p) => (p.choice ? applyPair(P, p, p.choice) : P), baseP), [baseP, pairs]);

  if (!index) return <Loading />;

  const steps = [
    { block: 0, type: 'cores' }, { block: 0, type: 'ncores' },
    ...SCALES.map((s) => ({ block: 1, type: 'scale', id: s.id })),
    ...BROAD.map((b) => ({ block: 2, type: 'stmt', id: b.id })),
    ...Array.from({ length: SPECIFIC_COUNT }, (_, i) => ({ block: 3, type: 'stmt', id: specific?.[i] ?? null, slot: i })),
    ...(skipPairs ? pairs.map((_, i) => ({ block: 4, type: 'pair', round: i })) : Array.from({ length: PAIR_ROUNDS }, (_, i) => ({ block: 4, type: 'pair', round: i }))),
    { block: 5, type: 'review' },
  ];
  // posição da revisão quando o "isso ou aquilo" para antes da última rodada
  const reviewAt = (nPairs) => 2 + SCALES.length + BROAD.length + SPECIFIC_COUNT + nPairs;
  const cur = steps[step];
  const blockSteps = steps.filter((s) => s.block === cur.block);
  const posInBlock = blockSteps.indexOf(cur);

  function goTo(i, d = 1) {
    clearTimeout(timer.current);
    const next = steps[i];
    if (!next) return;
    // entrando no bloco 4: escolhe as afirmações específicas pela nota atual
    if (next.block === 3 && !specific) setSpecific(pickSpecific(baseP, ans.afirmacoes, index, rate));
    // entrando numa rodada de "isso ou aquilo": monta o par
    if (next.type === 'pair' && !pairs[next.round]) {
      const shown = pairs.flatMap((p) => [p.a.slug, p.b.slug]);
      const pair = pickPair(pairedP, index, rate, shown);
      if (!pair) { setSkipPairs(true); setDir(1); setStep(reviewAt(pairs.length)); return; }
      const preselected = next.round === PAIR_ROUNDS - 1 && group === 'palpite';
      setPairs([...pairs, { ...pair, flip: Math.random() < 0.5, choice: null, preselected }]);
    }
    setDir(d); setStep(i);
  }
  const next = () => goTo(step + 1);
  nextRef.current = next; // os avanços com atraso usam sempre a versão mais nova (com as respostas atualizadas)
  const back = () => { if (step > 0) { setDir(-1); setStep(step - 1); } };
  // espera o React aplicar a resposta antes de avançar (o próximo passo depende dela)
  const advance = () => { clearTimeout(timer.current); timer.current = setTimeout(() => nextRef.current(), 30); };

  // mudar uma resposta antiga refaz o que dependia dela
  function update(nextAns, { broad } = {}) {
    setAns(nextAns);
    if (pairs.length) { setPairs([]); setSkipPairs(false); }
    if (broad && specific) setSpecific(null);
  }

  function answerStmt(id, v) {
    update({ ...ans, afirmacoes: { ...ans.afirmacoes, [id]: v } }, { broad: BROAD.some((b) => b.id === id) && ans.afirmacoes[id] !== v });
  }

  function choosePair(round, choice) {
    // parada antecipada: se o top 5 não mudou em 2 rodadas seguidas, vai direto para a revisão
    const before = topSlugs(pairedP, index, rate).join();
    const after = topSlugs(applyPair(pairedP, pairs[round], choice), index, rate).join();
    const list = pairs.map((p, i) => (i === round ? { ...p, choice, stable: before === after } : p)).slice(0, round + 1);
    setPairs(list);
    if (round < PAIR_ROUNDS - 1 && round > 0 && list[round].stable && list[round - 1].stable) {
      setSkipPairs(true);
      setDir(1); setStep(reviewAt(list.length));
      return;
    }
    advance();
  }

  function finalProfile() {
    const P = { ...pairedP, s: { ...pairedP.s }, m: { ...pairedP.m }, t: { ...pairedP.t } };
    for (const [key, v] of Object.entries(edits)) {
      if (key === 'complexity') P.complexity = v;
      else { const [g, k] = key.split('.'); if (Math.abs(v) < 0.01) delete P[g][k]; else P[g][k] = v; }
    }
    return P;
  }

  function finish() {
    const P = finalProfile();
    const { picks, relaxed } = recommend(index, P, rate);
    const run = saveRun({
      id: Date.now().toString(36), date: new Date().toISOString(), v: 2,
      answers: { ...ans, especificas: specific }, P: packProfile(P), colors: colorShare(P), relaxed,
      top: picks.map((p) => ({ slug: p.c.slug, role: p.role, pct: p.pct, label: p.label, reasons: reasons(p.c, P, p.price), attention: attention(p.c, P, p.price) })),
      // registro para calibrar depois: só fica neste navegador
      log: {
        ab: group,
        pares: pairs.map((p) => ({ a: p.a.slug, b: p.b.slug, palpite: p.guess, escolha: p.choice === 'a' ? p.a.slug : p.choice === 'b' ? p.b.slug : null, marcado: !!p.preselected })),
        ajustes: Object.entries(edits).map(([k, v]) => ({ k, de: k === 'complexity' ? pairedP.complexity : (pairedP[k.split('.')[0]][k.split('.')[1]] || 0), para: v })),
      },
    });
    go(`resultado/${run.id}`);
  }

  // já respondeu este passo? (o botão Continuar só libera depois)
  const answered = cur.type === 'ncores' ? !!ans.ncores : cur.type === 'scale' ? !!ans.escalas[cur.id]
    : cur.type === 'stmt' ? cur.id != null && ans.afirmacoes[cur.id] != null : true;

  // atalhos: 1–3 nas afirmações, 1–5 nas escalas, ← volta, Enter avança
  keyHandler.current = (e) => {
    if (e.target.closest?.('input, textarea, button') && e.key === 'Enter') return;
    if (e.metaKey || e.ctrlKey || e.target.closest?.('input[type=range]')) return;
    const n = parseInt(e.key, 10);
    if (e.key === 'ArrowLeft' && step > 0) { back(); return; }
    if (e.key === 'Enter' && answered && ['ncores', 'scale', 'stmt'].includes(cur.type)) { next(); return; }
    if (cur.type === 'stmt' && cur.id && n >= 1 && n <= 3) answerStmt(cur.id, ANSWERS[n - 1][0]);
    if (cur.type === 'ncores' && n >= 1 && n <= COUNT_OPTIONS.length) update({ ...ans, ncores: COUNT_OPTIONS[n - 1].id });
    if (cur.type === 'scale' && n >= 1 && n <= 5) update({ ...ans, escalas: { ...ans.escalas, [cur.id]: n } });
  };
  const nextBar = ['ncores', 'scale', 'stmt'].includes(cur.type) && (
    <div className={`actions ${cur.type === 'stmt' ? 'center' : ''}`}>
      <button className="btn btn-primary" disabled={!answered} onClick={next}>{L('Continuar', 'Continue')}</button>
    </div>
  );

  let body;
  if (cur.type === 'cores') body = <StepColors ans={ans} onChange={(cores) => update({ ...ans, cores })} onNext={() => nextRef.current()} />;
  else if (cur.type === 'ncores') body = <StepCount ans={ans} onPick={(id) => update({ ...ans, ncores: id })} />;
  else if (cur.type === 'scale') {
    const sc = SCALES.find((s) => s.id === cur.id);
    body = <StepScale sc={sc} value={ans.escalas[sc.id]} onPick={(v) => update({ ...ans, escalas: { ...ans.escalas, [sc.id]: v } })} />;
  } else if (cur.type === 'stmt') {
    body = cur.id ? <StepStatement key={cur.id} s={STATEMENTS[cur.id]} value={ans.afirmacoes[cur.id]} reduce={reduce} onPick={(v) => answerStmt(cur.id, v)} specific={cur.block === 3} /> : <Loading />;
  } else if (cur.type === 'pair') {
    const p = pairs[cur.round];
    body = p ? <StepPair key={cur.round} pair={p} round={cur.round} onPick={(choice) => choosePair(cur.round, choice)} /> : <Loading />;
  } else body = <StepReview P={pairedP} edits={edits} setEdits={setEdits} onFinish={finish} />;

  return (
    <div className="quiz">
      <div className="quiz-progress">
        <button className="btn-ghost" onClick={back} disabled={step === 0} aria-label={L('Voltar para a pergunta anterior', 'Back to the previous question')}>{L('Voltar', 'Back')}</button>
        <span className="counter">{BLOCKS[cur.block]}{blockSteps.length > 1 ? ` · ${posInBlock + 1} ${L('de', 'of')} ${blockSteps.length}` : ''}</span>
        <div className="blocks" aria-label={L(`Bloco ${cur.block + 1} de ${BLOCKS.length}`, `Section ${cur.block + 1} of ${BLOCKS.length}`)}>
          {BLOCKS.map((b, i) => (
            <span key={b} className={`block-seg ${i < cur.block ? 'is-done' : i === cur.block ? 'is-on' : ''}`} title={b}>
              <span style={{ width: i < cur.block ? '100%' : i === cur.block ? `${((posInBlock + 1) / blockSteps.length) * 100}%` : 0 }} />
            </span>
          ))}
        </div>
      </div>
      <AnimatePresence mode="wait" custom={dir}>
        <motion.section key={`${cur.type}-${cur.id ?? cur.round ?? cur.slot ?? ''}-${step}`} className="question" custom={dir}
          initial={reduce ? false : { opacity: 0, x: 40 * dir }} animate={{ opacity: 1, x: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, x: -40 * dir }} transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}>
          {body}
          {nextBar}
        </motion.section>
      </AnimatePresence>
    </div>
  );
}

// ── Bloco 1 ───────────────────────────────────────────────────────────────

function StepColors({ ans, onChange, onNext }) {
  const dunno = ans.cores === 'nao-sei';
  const list = Array.isArray(ans.cores) ? ans.cores : [];
  const toggle = (id) => onChange(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  return (
    <>
      <h1>{L('Quais cores você quer no deck?', 'Which colors do you want in your deck?')}</h1>
      <p className="hint">{L('Escolha quantas quiser. Cada cor de Magic é boa em coisas diferentes.', 'Pick as many as you like. Each Magic color is good at different things.')}</p>
      <div className="options" role="group" aria-label="Cores">
        {COLOR_OPTIONS.map((o) => {
          const sel = list.includes(o.id);
          return (
            <button key={o.id} type="button" className={`option option-color ${sel ? 'is-selected' : ''}`} role="checkbox" aria-checked={sel} onClick={() => toggle(o.id)}>
              <img className="option-symbol" src={`https://svgs.scryfall.io/card-symbols/${o.id}.svg`} alt="" width="26" height="26" />
              <span className="option-label">{o.label}</span>
              <span className="option-sub">{o.sub}</span>
            </button>
          );
        })}
        <button type="button" className={`option ${dunno ? 'is-selected' : ''}`} role="checkbox" aria-checked={dunno} onClick={() => onChange(dunno ? [] : 'nao-sei')}>
          <span className="option-label">{L('Não sei, me sugira', "I don't know, suggest some")}</span>
          <span className="option-sub">{L('As cores saem do seu jeito de jogar', 'Colors will come from how you like to play')}</span>
        </button>
      </div>
      <div className="actions">
        <button className="btn btn-primary" disabled={!list.length && !dunno} onClick={onNext}>{L('Continuar', 'Continue')}</button>
        <span className="muted">{dunno ? L('Vamos sugerir as cores', "We'll suggest colors") : `${list.length} ${list.length === 1 ? L('cor escolhida', 'color picked') : L('cores escolhidas', 'colors picked')}`}</span>
      </div>
    </>
  );
}

function StepCount({ ans, onPick }) {
  return (
    <>
      <h1>{L('Quantas cores no deck?', 'How many colors in your deck?')}</h1>
      <p className="hint">{L('O comandante define as cores que o deck pode usar.', 'Your commander decides which colors the deck can use.')}</p>
      <div className="options" role="radiogroup" aria-label={L('Número de cores', 'Number of colors')}>
        {COUNT_OPTIONS.map((o, i) => (
          <button key={o.id} type="button" className={`option ${ans.ncores === o.id ? 'is-selected' : ''}`} role="radio" aria-checked={ans.ncores === o.id} onClick={() => onPick(o.id)}>
            <span className="option-key" aria-hidden="true">{i + 1}</span>
            <span className="option-label">{o.label}</span>
            <span className="option-sub">{o.sub}</span>
          </button>
        ))}
      </div>
    </>
  );
}

// ── Bloco 2 ───────────────────────────────────────────────────────────────

function StepScale({ sc, value, onPick }) {
  return (
    <>
      <h1>{sc.title}</h1>
      <div className="scale">
        <span className="scale-end">{sc.low}</span>
        <span className="scale-end is-high">{sc.high}</span>
        <div className="scale-row" role="radiogroup" aria-label={sc.title}>
          {[1, 2, 3, 4, 5].map((v) => (
            <button key={v} type="button" role="radio" aria-checked={value === v} aria-label={v === 1 ? sc.low : v === 5 ? sc.high : `${v} de 5`}
              className={`scale-dot ${value === v ? 'is-on' : ''}`} onClick={() => onPick(v)}>{v}</button>
          ))}
        </div>
      </div>
    </>
  );
}

// ── Blocos 3 e 4 ──────────────────────────────────────────────────────────

function StepStatement({ s, value, onPick, reduce, specific }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-8, 8]);
  const likeO = useTransform(x, [20, 110], [0, 1]);
  const nopeO = useTransform(x, [-110, -20], [1, 0]);
  return (
    <>
      <p className="eyebrow">{specific ? L('Afinando o seu gosto', 'Fine-tuning your taste') : L('Concorda?', 'Agree?')}</p>
      <motion.div className="stmt-card" style={{ x, rotate }} drag={reduce ? false : 'x'} dragSnapToOrigin dragElastic={0.6}
        onDragEnd={(e, info) => { if (info.offset.x > 110) onPick(1); else if (info.offset.x < -110) onPick(-1); }}>
        <motion.span className="stmt-stamp is-like" style={{ opacity: likeO }} aria-hidden="true">{L('Curto', 'Like')}</motion.span>
        <motion.span className="stmt-stamp is-nope" style={{ opacity: nopeO }} aria-hidden="true">{L('Não curto', 'Dislike')}</motion.span>
        <h1>{s.text}</h1>
      </motion.div>
      <div className="stmt-actions" role="radiogroup" aria-label={s.text}>
        {ANSWERS.map(([v, label], i) => (
          <button key={v} type="button" role="radio" aria-checked={value === v} className={`btn ${value === v ? 'btn-primary' : ''}`} onClick={() => onPick(v)}>
            <span className="key-hint" aria-hidden="true">{i + 1}</span>{label}
          </button>
        ))}
      </div>
    </>
  );
}

// ── Bloco 5 ───────────────────────────────────────────────────────────────

function PairCard({ c, on, onPick, guess }) {
  return (
    <button type="button" className={`pair-card ${on ? 'is-on' : ''}`} onClick={onPick} aria-pressed={on}>
      <span className="pair-art" style={{ backgroundImage: `url(${commanderArt(c)})` }} aria-hidden="true" />
      {guess && <span className="chip pair-guess">{L('Nosso palpite', 'Our guess')}</span>}
      <span className="pair-name">{c.name.split(' // ')[0]} <Identity colors={c.colors} size={16} /></span>
      <span className="pair-summary">{c.summary}</span>
      {c.sig?.length > 0 && (
        <span className="pair-cards" aria-label={`${L('Cartas típicas', 'Signature cards')}: ${c.sig.map((s) => s.name).join(', ')}`}>
          {c.sig.map((s) => <CardImg key={s.id} src={cardImg(s.id, 'small')} alt={s.name} loading="lazy" />)}
        </span>
      )}
    </button>
  );
}

function StepPair({ pair, round, onPick }) {
  const [left, right] = pair.flip ? [['b', pair.b], ['a', pair.a]] : [['a', pair.a], ['b', pair.b]];
  const pre = pair.preselected && !pair.choice ? (pair.guess === pair.a.slug ? 'a' : 'b') : null;
  const [sel, setSel] = useState(pair.choice || pre);
  return (
    <>
      <p className="eyebrow">{L(`Rodada ${round + 1} de ${PAIR_ROUNDS}`, `Round ${round + 1} of ${PAIR_ROUNDS}`)}</p>
      <h1>{L('Qual destes você jogaria?', 'Which of these would you play?')}</h1>
      <p className="hint">{pre ? L('Marcamos o que achamos que você vai escolher. É só um palpite: troque se não for.', "We marked the one we think you'll pick. It's just a guess: switch if it's wrong.") : L('Escolha pelo jeito de jogar, não pela arte.', 'Pick by how it plays, not by the art.')}</p>
      <div className="pair">
        {[left, right].map(([k, c]) => (
          <PairCard key={k} c={c} on={sel === k} guess={pre === k} onPick={() => setSel(k)} />
        ))}
      </div>
      <div className="actions center">
        <button className={`btn ${sel === 'none' ? 'btn-primary' : ''}`} aria-pressed={sel === 'none'} onClick={() => setSel('none')}>{L('Nenhum dos dois', 'Neither')}</button>
        <button className="btn btn-primary" disabled={!sel} onClick={() => onPick(sel)}>{L('Continuar', 'Continue')}</button>
      </div>
    </>
  );
}

// ── Revisão ───────────────────────────────────────────────────────────────

const strongest = (P, n) => ['s', 'm', 't'].flatMap((g) => Object.entries(P[g]).map(([k, v]) => [`${g}.${k}`, v]))
  .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, n);
const dimLabel = (key) => { const [g, k] = key.split('.'); return DIM_LABEL[g][k]; };
const sliderText = (v) => (v <= -0.6 ? L('Não curto', 'Dislike') : v < -0.15 ? L('Pouco', 'Not much') : v <= 0.15 ? L('Tanto faz', 'Neutral') : v < 0.6 ? L('Curto', 'Like') : L('Adoro', 'Love'));

// Slider com ícone e cor da dimensão. center: a barra pinta do meio até o valor (−1 a +1); sem center, do começo.
function DimSlider({ k, label, text, value, min, max, step, center, ends, onChange }) {
  const pos = ((value - min) / (max - min)) * 100;
  const [from, to] = center ? [Math.min(50, pos), Math.max(50, pos)] : [0, pos];
  const color = dimStyle(k)[1];
  const neg = center && value < -0.15;
  return (
    <label className={`slider dim-slider ${neg ? 'is-neg' : ''}`} style={{ '--c': color, '--from': `${from}%`, '--to': `${to}%` }}>
      <span className="slider-head">
        <span className="dim-name"><DimIcon k={k} />{label}</span>
        <span className="dim-value">{text}</span>
      </span>
      <input type="range" className={center ? 'is-center' : ''} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <span className="slider-ends muted"><span>{ends[0]}</span><span>{ends[1]}</span></span>
    </label>
  );
}

export function ProfileSliders({ P, edits, setEdits, keys }) {
  const value = (key) => (key in edits ? edits[key] : P[key.split('.')[0]][key.split('.')[1]] || 0);
  return (
    <div className="sliders">
      {keys.map((key) => (
        <DimSlider key={key} k={key} label={dimLabel(key)} text={sliderText(value(key))} value={value(key)} min={-1} max={1} step={0.1} center
          ends={[L('Não curto', 'Dislike'), L('Adoro', 'Love')]} onChange={(v) => setEdits({ ...edits, [key]: v })} />
      ))}
    </div>
  );
}

function StepReview({ P, edits, setEdits, onFinish }) {
  const keys = useMemo(() => strongest(P, 6).map(([k]) => k), [P]);
  const cx = edits.complexity ?? P.complexity;
  const hint = colorHint(P);
  const suggestedIds = Object.entries(hint).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k);
  const suggested = suggestedIds.map((k) => COLORS[k].name.toLowerCase());
  return (
    <>
      <h1>{L('Esse é o seu perfil?', 'Is this your profile?')}</h1>
      <p className="hint">{L('Calculamos a partir das suas respostas. Ajuste o que não parecer com você, ou siga direto.', "We worked it out from your answers. Adjust anything that doesn't sound like you, or go straight on.")}</p>
      <ProfileSliders P={P} edits={edits} setEdits={setEdits} keys={keys} />
      <div className="review-extra">
        <div className="review-colors">
          <span className="dim-name"><DimIcon k="colors" />{L('Cores', 'Colors')}</span>
          <p>
            {(P.colors || suggestedIds).map((c) => <span key={c} className="color-pip" style={{ background: COLORS[c].hex }} aria-hidden="true" />)}
            {P.colors ? P.colors.map((c) => COLORS[c].name).join(', ') : suggested.length ? `${L('Sugestão', 'Suggestion')}: ${suggested.join(L(' e ', ' and '))}` : L('Qualquer uma', 'Any')}
          </p>
        </div>
        <DimSlider k="complexity" label={L('Complexidade máxima', 'Maximum complexity')} text={cx >= 5 ? L('Sem limite', 'No limit') : `${cx} ${L('de', 'of')} 4`} value={cx} min={1} max={5} step={1}
          ends={[L('Simples', 'Simple'), L('Sem limite', 'No limit')]} onChange={(v) => setEdits({ ...edits, complexity: v })} />
      </div>
      <div className="actions">
        <button className="btn btn-primary" onClick={onFinish}>{L('Ver meus comandantes', 'See my commanders')}</button>
      </div>
    </>
  );
}
