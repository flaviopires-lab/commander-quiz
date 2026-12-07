import { useEffect, useState } from 'react';
import { loadIndex, loadRate, brl } from '../lib/data.js';
import { useFavs } from '../lib/favorites.js';
import { commanderArt, Identity, Difficulty, Loading, FavButton } from '../components/ui.jsx';

export default function Favorites() {
  const favs = useFavs();
  const [index, setIndex] = useState(null);
  const [rate, setRate] = useState(5.4);
  useEffect(() => {
    loadIndex().then((i) => setIndex(new Map(i.map((c) => [c.slug, c]))));
    loadRate().then((r) => setRate(r.value));
  }, []);
  if (!index) return <Loading />;
  const list = favs.map((f) => index.get(f.slug)).filter(Boolean);
  if (!list.length) return (
    <div className="empty">
      <h1>Nenhum favorito ainda</h1>
      <p>Toque em Favoritar no resultado do teste ou na página de um comandante para guardar ele aqui. Os favoritos ficam salvos só neste navegador.</p>
      <a className="btn btn-primary" href="#/quiz">Fazer o teste</a>
    </div>
  );
  return (
    <div className="favs">
      <div className="favs-head">
        <h1>Favoritos</h1>
        <p className="muted">{list.length} {list.length === 1 ? 'comandante guardado' : 'comandantes guardados'} neste navegador.</p>
      </div>
      <ul className="fav-grid">
        {list.map((c) => (
          <li key={c.slug} className="fav-card">
            <a className="fav-link" href={`#/c/${c.slug}`}>
              <span className="fav-art" style={{ backgroundImage: `url(${commanderArt(c)})` }} aria-hidden="true" />
              <span className="fav-body">
                <span className="fav-name">{c.name.split(' // ')[0]} <Identity colors={c.colors} size={16} /></span>
                <span className="fav-summary">{c.summary}</span>
                <span className="fav-meta">
                  <Difficulty level={c.complexity} />
                  {c.budgetUSD ? <span className="muted">Versão barata {brl(c.budgetUSD, rate)}</span> : null}
                </span>
              </span>
            </a>
            <FavButton slug={c.slug} name={c.name} compact className="fav-remove" />
          </li>
        ))}
      </ul>
    </div>
  );
}
