import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { loadIndex } from '../lib/data.js';
import { loadRuns } from '../lib/runs.js';
import { commanderCard } from '../components/ui.jsx';
import { L } from '../lib/i18n.js';
import { Crown, Layers, Users } from 'lucide-react';

// Ícone de cada bloco do resumo
const PRIMER_ICONS = [Crown, Layers, Users];
function PrimerIcon({ i }) {
  const Icon = PRIMER_ICONS[i];
  return <span className="primer-icon" aria-hidden="true"><Icon size={22} strokeWidth={1.8} /></span>;
}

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
          <h1>{L('Qual comandante é você?', 'Which commander are you?')}</h1>
          <p className="lede">{L('Responda umas dez perguntas sobre seu estilo de jogo e jeitos de vencer. No fim, você recebe cinco comandantes de Magic com o deck mais barato, a curva de mana e as cartas pra melhorar depois.', 'Answer a few questions about how you like to play and win. At the end you get five Magic commanders, each with a budget deck, its mana curve and the cards to upgrade later.')}</p>
          <div className="actions">
            <a className="btn btn-primary" href="#/quiz">{L('Começar o teste', 'Start the quiz')}</a>
            {last && <a className="btn" href={`#/resultado/${last.id}`}>{L('Ver minha última rodada', 'See my last run')}</a>}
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
        <h2 id="primer-title">{L('Commander em trinta segundos', 'Commander in thirty seconds')}</h2>
        <dl>
          <div><PrimerIcon i={0} /><dt>{L('Um líder lendário', 'A legendary leader')}</dt><dd>{L('Seu deck gira em torno de uma criatura lendária, o comandante. Ele fica fora do baralho e pode ser conjurado de novo sempre que morrer.', 'Your deck is built around a legendary creature, the commander. It starts outside the deck and can be cast again every time it dies.')}</dd></div>
          <div><PrimerIcon i={1} /><dt>{L('100 cartas, nenhuma repetida', '100 cards, no duplicates')}</dt><dd>{L('Fora os terrenos básicos, cada carta aparece uma vez só. As cores do comandante definem as cartas que você pode usar.', "Apart from basic lands, every card appears only once. Your commander's colors decide which cards you can play.")}</dd></div>
          <div><PrimerIcon i={2} /><dt>{L('Quatro pessoas, 40 de vida', 'Four players, 40 life')}</dt><dd>{L('Todo mundo joga contra todo mundo. Partidas longas, cheias de alianças e reviravoltas.', 'Everyone plays against everyone. Long games full of alliances and comebacks.')}</dd></div>
        </dl>
      </section>
    </div>
  );
}
