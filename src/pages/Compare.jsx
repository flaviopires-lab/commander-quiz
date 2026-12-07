import { useEffect, useState } from 'react';
import { resolveRun } from '../lib/resolve.js';
import { visibleQuestions, optionsFor } from '../lib/v1/questions.js';
import { tribeOptionsFactory } from '../lib/v1/engine.js';
import { profileSentence } from '../lib/engine.js';
import { DIM_LABEL } from '../lib/questions.js';
import { loadIndex } from '../lib/data.js';
import { commanderCard, Identity, Loading } from '../components/ui.jsx';
import ColorBar from '../components/ColorBar.jsx';
import { L, LOCALE } from '../lib/i18n.js';

export default function Compare({ a, b }) {
  const [runs, setRuns] = useState(null);
  const [extra, setExtra] = useState(null);
  useEffect(() => {
    Promise.all([resolveRun(a), resolveRun(b), loadIndex()]).then(([ra, rb, idx]) => { setRuns([ra, rb]); setExtra({ tribeOptions: tribeOptionsFactory(idx) }); });
  }, [a, b]);
  if (!runs) return <Loading />;
  if (!runs[0] || !runs[1]) return <div className="empty"><h1>{L('Não deu pra abrir as duas rodadas', "Couldn't open both runs")}</h1><a className="btn" href="#/historico">{L('Voltar às rodadas', 'Back to my runs')}</a></div>;
  const [A, B] = runs;
  const sa = new Set(A.picks.map((p) => p.c.slug)), sb = new Set(B.picks.map((p) => p.c.slug));
  const entered = B.picks.filter((p) => !sa.has(p.c.slug)).map((p) => p.c.name);
  const left = A.picks.filter((p) => !sb.has(p.c.slug)).map((p) => p.c.name);
  // rodadas novas (v2) comparam o perfil; as antigas, as respostas do quiz antigo
  const v2 = A.v === 2 || B.v === 2;
  const dims = (r) => r.v === 2 ? Object.fromEntries(['s', 'm', 't'].flatMap((g) => Object.entries(r.P[g]).map(([k, v]) => [DIM_LABEL[g][k], v]))) : {};
  const word = (v) => (v == null ? '—' : v <= -0.6 ? L('Não curto', 'Dislike') : v < -0.15 ? L('Pouco', 'Not much') : v <= 0.15 ? L('Tanto faz', 'Neutral') : v < 0.6 ? L('Curto', 'Like') : L('Adoro', 'Love'));
  const label = (r, q) => {
    const ids = r.answers[q.id];
    if (!ids?.length || (q.when && !q.when(r.answers))) return '—';
    const opts = optionsFor(q, r.answers, extra);
    return ids.map((id) => opts.find((o) => o.id === id)?.label || id).join(' + ');
  };
  const qs = v2 ? [] : [...new Map([...visibleQuestions(A.answers), ...visibleQuestions(B.answers)].map((q) => [q.id, q])).values()];
  const diffs = qs.filter((q) => label(A, q) !== label(B, q));
  const da = dims(A), db = dims(B);
  const dimDiffs = v2 ? [...new Set([...Object.keys(da), ...Object.keys(db)])].filter((k) => word(da[k]) !== word(db[k])) : [];
  const title = (r, n) => r.shared ? L('Rodada compartilhada', 'Shared run') : `${L('Rodada', 'Run')} ${n}, ${new Date(r.date).toLocaleDateString(LOCALE)}`;

  return (
    <div className="compare">
      <h1>{L('O que mudou entre as rodadas', 'What changed between runs')}</h1>
      <div className="compare-summary">
        {entered.length === 0 ? <p>{L('Os mesmos cinco comandantes apareceram nas duas rodadas.', 'The same five commanders showed up in both runs.')}</p> : (
          <>
            <p><strong>{L('Entraram:', 'Added:')}</strong> {entered.join(', ')}</p>
            <p><strong>{L('Saíram:', 'Removed:')}</strong> {left.join(', ')}</p>
          </>
        )}
      </div>
      <div className="compare-cols">
        {[A, B].map((r, i) => (
          <section key={i} className="compare-col">
            <h2>{title(r, i === 0 ? 'A' : 'B')}</h2>
            {r.v === 2 && <p className="profile-line">{profileSentence(r.P)}</p>}
            <ColorBar share={r.colors} />
            <ol className="compare-picks">
              {r.picks.map((p) => {
                const isNew = i === 1 ? !sa.has(p.c.slug) : !sb.has(p.c.slug);
                return (
                  <li key={p.c.slug} className={isNew ? 'is-diff' : ''}>
                    <a href={`#/c/${p.c.slug}`}><img src={commanderCard(p.c)} alt="" loading="lazy" /></a>
                    <div><a href={`#/c/${p.c.slug}`}>{p.c.name}</a><Identity colors={p.c.colors} />{isNew && <span className="chip">{i === 1 ? L('Novo', 'New') : L('Saiu', 'Gone')}</span>}</div>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
      {dimDiffs.length > 0 && (
        <section className="compare-answers">
          <h2>{L('O que mudou no perfil', 'What changed in the profile')}</h2>
          <table>
            <thead><tr><th>{L('Gosto', 'Preference')}</th><th>{L('Rodada', 'Run')} A</th><th>{L('Rodada', 'Run')} B</th></tr></thead>
            <tbody>{dimDiffs.map((k) => <tr key={k}><td>{k}</td><td>{A.v === 2 ? word(da[k]) : '—'}</td><td>{B.v === 2 ? word(db[k]) : '—'}</td></tr>)}</tbody>
          </table>
        </section>
      )}
      {diffs.length > 0 && (
        <section className="compare-answers">
          <h2>{L('Respostas diferentes', 'Different answers')}</h2>
          <table>
            <thead><tr><th>{L('Pergunta', 'Question')}</th><th>{L('Rodada', 'Run')} A</th><th>{L('Rodada', 'Run')} B</th></tr></thead>
            <tbody>{diffs.map((q) => <tr key={q.id}><td>{q.title}</td><td>{label(A, q)}</td><td>{label(B, q)}</td></tr>)}</tbody>
          </table>
        </section>
      )}
    </div>
  );
}
