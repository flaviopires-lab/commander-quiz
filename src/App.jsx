import { useEffect, useState } from 'react';
import Home from './pages/Home.jsx';
import Quiz from './pages/Quiz.jsx';
import QuizV1 from './pages/QuizV1.jsx';
import Results from './pages/Results.jsx';
import Commander from './pages/Commander.jsx';
import History from './pages/History.jsx';
import Compare from './pages/Compare.jsx';
import Search from './pages/Search.jsx';
import Favorites from './pages/Favorites.jsx';
import { useFavs } from './lib/favorites.js';
import { L, LANG, setLang } from './lib/i18n.js';

const parse = () => (location.hash.replace(/^#\/?/, '') || '').split('/').map(decodeURIComponent);

export const go = (path) => { location.hash = '/' + path; };

export default function App() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => { setRoute(parse()); window.scrollTo({ top: 0 }); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const [page, a, b] = route;
  const favCount = useFavs().length;
  let view;
  // ?engine=v1 abre o quiz antigo, para comparar com o novo
  if (page === 'quiz') view = new URLSearchParams(location.search).get('engine') === 'v1' ? <QuizV1 /> : <Quiz />;
  else if (page === 'resultado') view = <Results runId={a} />;
  else if (page === 'r') view = <Results code={a} />;
  else if (page === 'c') view = <Commander slug={a} runId={b} />;
  else if (page === 'historico') view = <History />;
  else if (page === 'comparar') view = <Compare a={a} b={b} />;
  else if (page === 'buscar') view = <Search initial={a} />;
  else if (page === 'favoritos') view = <Favorites />;
  else view = <Home />;
  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/">Commanderly</a>
        <nav>
          <a href="#/quiz" aria-current={page === 'quiz' ? 'page' : undefined}>{L('Fazer o teste', 'Take the quiz')}</a>
          <a href="#/historico" aria-current={['historico', 'comparar'].includes(page) ? 'page' : undefined}>{L('Minhas rodadas', 'My runs')}</a>
          <a href="#/favoritos" aria-current={page === 'favoritos' ? 'page' : undefined}>{L('Favoritos', 'Favorites')}{favCount > 0 && <span className="nav-count">{favCount}</span>}</a>
          <a href="#/buscar" aria-current={page === 'buscar' ? 'page' : undefined}>{L('Buscar cartas', 'Card search')}</a>
        </nav>
        <div className="lang-switch" role="radiogroup" aria-label={L('Idioma', 'Language')}>
          {[['pt', 'PT', 'Português'], ['en', 'EN', 'English']].map(([id, short, name]) => (
            <button key={id} type="button" role="radio" aria-checked={LANG === id} aria-label={name} className={LANG === id ? 'is-on' : ''} onClick={() => setLang(id)}>{short}</button>
          ))}
        </div>
      </header>
      <main>{view}</main>
      <footer className="foot">
        <p>{L('Dados de cartas e imagens', 'Card data and images')}: <a href="https://scryfall.com">Scryfall</a>. {L('Popularidade, listas e sinergia', 'Popularity, decklists and synergy')}: <a href="https://edhrec.com">EDHREC</a>. Combos: <a href="https://commanderspellbook.com">Commander Spellbook</a>.</p>
        <p>{L('Projeto de fã, sem fins lucrativos. Magic: The Gathering é marca da Wizards of the Coast; este site não é afiliado nem endossado por ela.', 'Non-profit fan project. Magic: The Gathering is a trademark of Wizards of the Coast; this site is not affiliated with or endorsed by it.')}</p>
      </footer>
    </>
  );
}
