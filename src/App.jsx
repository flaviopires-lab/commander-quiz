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
          <a href="#/quiz" aria-current={page === 'quiz' ? 'page' : undefined}>Fazer o teste</a>
          <a href="#/historico" aria-current={['historico', 'comparar'].includes(page) ? 'page' : undefined}>Minhas rodadas</a>
          <a href="#/favoritos" aria-current={page === 'favoritos' ? 'page' : undefined}>Favoritos{favCount > 0 && <span className="nav-count">{favCount}</span>}</a>
          <a href="#/buscar" aria-current={page === 'buscar' ? 'page' : undefined}>Buscar cartas</a>
        </nav>
      </header>
      <main>{view}</main>
      <footer className="foot">
        <p>Dados de cartas e imagens: <a href="https://scryfall.com">Scryfall</a>. Popularidade, listas e sinergia: <a href="https://edhrec.com">EDHREC</a>. Combos: <a href="https://commanderspellbook.com">Commander Spellbook</a>.</p>
        <p>Projeto de fã, sem fins lucrativos. Magic: The Gathering é marca da Wizards of the Coast; este site não é afiliado nem endossado por ela.</p>
      </footer>
    </>
  );
}
