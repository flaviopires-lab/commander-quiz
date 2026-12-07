import { useEffect, useState } from 'react';
import { resolveRun } from '../lib/resolve.js';
import { visibleQuestions, optionsFor } from '../lib/questions.js';
import { tribeOptionsFactory } from '../lib/engine.js';
import { loadIndex } from '../lib/data.js';
import { commanderCard, Identity, Loading } from '../components/ui.jsx';
import ColorBar from '../components/ColorBar.jsx';

export default function Compare({ a, b }) {
  const [runs, setRuns] = useState(null);
  const [extra, setExtra] = useState(null);
  useEffect(() => {
    Promise.all([resolveRun(a), resolveRun(b), loadIndex()]).then(([ra, rb, idx]) => { setRuns([ra, rb]); setExtra({ tribeOptions: tribeOptionsFactory(idx) }); });
  }, [a, b]);
  if (!runs) return <Loading />;
  if (!runs[0] || !runs[1]) return <div className="empty"><h1>Não deu pra abrir as duas rodadas</h1><a className="btn" href="#/historico">Voltar às rodadas</a></div>;
  const [A, B] = runs;
  const sa = new Set(A.picks.map((p) => p.c.slug)), sb = new Set(B.picks.map((p) => p.c.slug));
  const entered = B.picks.filter((p) => !sa.has(p.c.slug)).map((p) => p.c.name);
  const left = A.picks.filter((p) => !sb.has(p.c.slug)).map((p) => p.c.name);
  const label = (r, q) => {
    const ids = r.answers[q.id];
    if (!ids?.length || (q.when && !q.when(r.answers))) return '—';
    const opts = optionsFor(q, r.answers, extra);
    return ids.map((id) => opts.find((o) => o.id === id)?.label || id).join(' + ');
  };
  const qs = [...new Map([...visibleQuestions(A.answers), ...visibleQuestions(B.answers)].map((q) => [q.id, q])).values()];
  const diffs = qs.filter((q) => label(A, q) !== label(B, q));
  const title = (r, n) => r.shared ? `Rodada compartilhada` : `Rodada ${n}, ${new Date(r.date).toLocaleDateString('pt-BR')}`;

  return (
    <div className="compare">
      <h1>O que mudou entre as rodadas</h1>
      <div className="compare-summary">
        {entered.length === 0 ? <p>Os mesmos cinco comandantes apareceram nas duas rodadas.</p> : (
          <>
            <p><strong>Entraram:</strong> {entered.join(', ')}</p>
            <p><strong>Saíram:</strong> {left.join(', ')}</p>
          </>
        )}
      </div>
      <div className="compare-cols">
        {[A, B].map((r, i) => (
          <section key={i} className="compare-col">
            <h2>{title(r, i === 0 ? 'A' : 'B')}</h2>
            <ColorBar share={r.colors} />
            <ol className="compare-picks">
              {r.picks.map((p) => {
                const isNew = i === 1 ? !sa.has(p.c.slug) : !sb.has(p.c.slug);
                return (
                  <li key={p.c.slug} className={isNew ? 'is-diff' : ''}>
                    <a href={`#/c/${p.c.slug}`}><img src={commanderCard(p.c)} alt="" loading="lazy" /></a>
                    <div><a href={`#/c/${p.c.slug}`}>{p.c.name}</a><Identity colors={p.c.colors} />{isNew && <span className="chip">{i === 1 ? 'Novo' : 'Saiu'}</span>}</div>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
      {diffs.length > 0 && (
        <section className="compare-answers">
          <h2>Respostas diferentes</h2>
          <table>
            <thead><tr><th>Pergunta</th><th>Rodada A</th><th>Rodada B</th></tr></thead>
            <tbody>{diffs.map((q) => <tr key={q.id}><td>{q.title}</td><td>{label(A, q)}</td><td>{label(B, q)}</td></tr>)}</tbody>
          </table>
        </section>
      )}
    </div>
  );
}
