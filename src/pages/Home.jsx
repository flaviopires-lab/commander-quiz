import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { loadIndex } from '../lib/data.js';
import { loadRuns } from '../lib/runs.js';
import { commanderCard } from '../components/ui.jsx';

export default function Home() {
  const [hand, setHand] = useState([]);
  const reduce = useReducedMotion();
  const last = loadRuns()[0];
  useEffect(() => {
    loadIndex().then((idx) => {
      const pretty = idx.filter((c) => c.featured?.kind === 'borderless').sort((a, b) => b.popularity - a.popularity).slice(0, 40);
      const pick = [];
      while (pick.length < 5 && pretty.length) pick.push(pretty.splice(Math.floor(Math.random() * pretty.length), 1)[0]);
      setHand(pick);
    });
  }, []);
  return (
    <div className="home">
      <section className="home-hero">
        <div className="home-copy">
          <h1>Qual comandante é você?</h1>
          <p className="lede">Responda umas dez perguntas sobre seu estilo de jogo e jeitos de vencer. No fim, você recebe cinco comandantes de Magic com o deck mais barato, a curva de mana e as cartas pra melhorar depois.</p>
          <div className="actions">
            <a className="btn btn-primary" href="#/quiz">Começar o teste</a>
            {last && <a className="btn" href={`#/resultado/${last.id}`}>Ver minha última rodada</a>}
          </div>
        </div>
        <div className="home-hand" aria-hidden="true">
          {hand.map((c, i) => (
            <motion.img key={c.slug} src={commanderCard(c)} alt="" className="hand-card"
              initial={reduce ? false : { y: 120, rotate: 0, opacity: 0 }}
              animate={{ y: Math.abs(i - 2) * 14, rotate: (i - 2) * 8, x: (i - 2) * 58, opacity: 1 }}
              transition={{ delay: 0.15 + i * 0.09, type: 'spring', stiffness: 140, damping: 18 }} />
          ))}
        </div>
      </section>

      <section className="primer" aria-labelledby="primer-title">
        <h2 id="primer-title">Commander em trinta segundos</h2>
        <dl>
          <div><dt>Um líder lendário</dt><dd>Seu deck gira em torno de uma criatura lendária, o comandante. Ele fica fora do baralho e pode ser conjurado de novo sempre que morrer.</dd></div>
          <div><dt>100 cartas, nenhuma repetida</dt><dd>Fora os terrenos básicos, cada carta aparece uma vez só. As cores do comandante definem as cartas que você pode usar.</dd></div>
          <div><dt>Quatro pessoas, 40 de vida</dt><dd>Todo mundo joga contra todo mundo. Partidas longas, cheias de alianças e reviravoltas.</dd></div>
        </dl>
      </section>
    </div>
  );
}
