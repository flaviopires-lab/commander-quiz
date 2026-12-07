import { useEffect, useState } from 'react';
import { loadRuns, deleteRun } from '../lib/runs.js';
import { loadIndex } from '../lib/data.js';
import { commanderArt, Loading } from '../components/ui.jsx';
import ColorBar from '../components/ColorBar.jsx';
import { go } from '../App.jsx';

const fmt = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function History() {
  const [runs, setRuns] = useState(loadRuns);
  const [index, setIndex] = useState(null);
  const [picked, setPicked] = useState([]);
  useEffect(() => { loadIndex().then((i) => setIndex(new Map(i.map((c) => [c.slug, c])))); }, []);
  if (!index) return <Loading />;
  if (!runs.length) return (
    <div className="empty"><h1>Nenhuma rodada ainda</h1><p>Cada vez que você faz o teste, o resultado fica guardado aqui neste navegador pra você comparar depois.</p><a className="btn btn-primary" href="#/quiz">Fazer o teste</a></div>
  );
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-2)));
  return (
    <div className="history">
      <div className="history-head">
        <h1>Minhas rodadas</h1>
        <p className="muted">Marque duas rodadas pra comparar o que mudou. Elas ficam salvas só neste navegador.</p>
        <button className="btn btn-primary" disabled={picked.length !== 2} onClick={() => go(`comparar/${picked[0]}/${picked[1]}`)}>
          {picked.length === 2 ? 'Comparar as duas' : `Marque ${2 - picked.length} ${picked.length ? 'rodada' : 'rodadas'}`}
        </button>
      </div>
      <ul className="runs">
        {runs.map((r) => (
          <li key={r.id} className={`run ${picked.includes(r.id) ? 'is-picked' : ''}`}>
            <label className="run-check"><input type="checkbox" checked={picked.includes(r.id)} onChange={() => toggle(r.id)} /><span className="sr-only">Marcar para comparar</span></label>
            <a className="run-main" href={`#/resultado/${r.id}`}>
              <span className="run-date">{fmt(r.date)}</span>
              <span className="run-arts">{r.top.map((t) => index.get(t.slug)).filter(Boolean).map((c) => <img key={c.slug} src={commanderArt(c)} alt={c.name} title={c.name} />)}</span>
              <ColorBar share={r.colors} />
            </a>
            <button className="btn-ghost" onClick={() => { deleteRun(r.id); setRuns(loadRuns()); setPicked((p) => p.filter((x) => x !== r.id)); }}>Apagar</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
