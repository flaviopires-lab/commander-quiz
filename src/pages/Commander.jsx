import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { loadIndex, loadDetail, loadRate, livePrices, brl, cardImg, ligaMagic, storeName } from '../lib/data.js';
import { getRun } from '../lib/runs.js';
import { reasons as reasonsFor, unpackProfile, priceOf } from '../lib/engine.js';
import { L, EN } from '../lib/i18n.js';
import { ManaCost, Identity, UniverseBadge, Loading, Difficulty, CardImg, useImgLoaded, FavButton } from '../components/ui.jsx';

const CAT_ORDER = ['Criaturas', 'Mágicas instantâneas', 'Feitiços', 'Artefatos', 'Encantamentos', 'Planeswalkers', 'Batalhas', 'Terrenos'];
// os tipos de carta vêm em português nos dados
const CAT_EN = { Criaturas: 'Creatures', 'Mágicas instantâneas': 'Instants', Feitiços: 'Sorceries', Artefatos: 'Artifacts', Encantamentos: 'Enchantments', Planeswalkers: 'Planeswalkers', Batalhas: 'Battles', Terrenos: 'Lands' };
const catName = (k) => (EN ? CAT_EN[k] || k : k);
const PRINT_EN = { borderless: 'Borderless', fullart: 'Full art', showcase: 'Showcase', extended: 'Extended art', retro: 'Retro frame', normal: 'Standard' };
const printLabel = (p) => (EN ? PRINT_EN[p.kind] || p.label : p.label);

export default function Commander({ slug, runId }) {
  const [d, setD] = useState(undefined);
  const [rate, setRate] = useState({ value: 5.4, live: false });
  const [prices, setPrices] = useState(null);
  const [printing, setPrinting] = useState(0);
  const [face, setFace] = useState(0);
  const [openList, setOpenList] = useState(false);
  const reduce = useReducedMotion();
  const run = runId ? getRun(runId) : null;
  // rodadas novas: recalcula os motivos no idioma atual (os salvos ficam no idioma da rodada)
  const [entry, setEntry] = useState(null);
  useEffect(() => { if (run?.v === 2) loadIndex().then((i) => setEntry(i.find((c) => c.slug === slug) || null)); }, [slug, run?.v]);
  const reasons = run?.v === 2 && entry ? reasonsFor(entry, unpackProfile(run.P), priceOf(entry, rate.value)) : run?.top.find((t) => t.slug === slug)?.reasons;

  useEffect(() => {
    setD(undefined); setPrices(null); setPrinting(0); setFace(0);
    loadDetail(slug).then((det) => {
      setD(det);
      if (!det) return;
      const names = [...det.budget.cards.filter((c) => c.usd !== 0).map((c) => c.name), ...det.upgrades.map((u) => u.name)];
      livePrices([...new Set(names)], `qc.p.${slug}`).then(setPrices).catch(() => setPrices(null));
    });
    loadRate().then(setRate);
  }, [slug]);

  const totals = useMemo(() => {
    if (!d) return null;
    let usd = 0, missing = 0;
    for (const c of d.budget.cards) {
      const p = c.usd === 0 ? 0 : prices?.[c.name] ?? c.usd;
      if (p == null) missing++; else usd += p * c.qty;
    }
    return { usd, missing };
  }, [d, prices]);

  const cardSrc = d ? (() => { const ps = d.printings?.length ? d.printings : null; const f = ps ? ps[printing]?.img[face] : { large: d.img.normal }; return f?.large || f?.normal; })() : null;
  const card = useImgLoaded(cardSrc);
  if (d === undefined) return <Loading />;
  if (!d) return <div className="empty"><h1>{L('Comandante não encontrado', 'Commander not found')}</h1><a className="btn" href="#/">{L('Voltar ao início', 'Back to home')}</a></div>;

  const printings = d.printings?.length ? d.printings : [{ kind: 'normal', label: L('Padrão', 'Standard'), set: '', img: [{ large: d.img.normal, normal: d.img.normal }] }];
  const pr = printings[printing];
  const faces = pr.img;
  const maxCurve = Math.max(1, ...d.budget.curve);
  const groups = CAT_ORDER.map((cat) => [cat, d.budget.cards.filter((c) => c.cat === cat)]).filter(([, l]) => l.length);
  const price = (c) => (c.usd === 0 ? 0 : prices?.[c.name] ?? c.usd);

  return (
    <article className="cmd">
      <section className="cmd-hero">
        <div className="cmd-visual">
          {/* moldura com a proporção da carta: o brilho fica atrás até a nova arte carregar */}
          <div className={`cmd-frame skel ${card.loaded ? 'is-loaded' : ''}`}>
          <AnimatePresence initial={false}>
            <motion.img key={printing + '-' + face} className={`cmd-card ${card.loaded ? '' : 'is-pending'}`} src={cardSrc} alt={`${d.name}, ${L('versão', 'version')} ${printLabel(pr)}`}
              ref={card.ref} onLoad={card.onLoad} onError={card.onError}
              initial={reduce ? false : { opacity: 0, rotateY: -25, scale: 0.97 }} animate={{ opacity: 1, rotateY: 0, scale: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }} />
          </AnimatePresence>
          </div>
          {faces.length > 1 && <button className="btn btn-small" onClick={() => setFace(1 - face)}>{L('Virar a carta', 'Flip the card')}</button>}
          {printings.length > 1 && (
            <div className="printings" role="radiogroup" aria-label={L('Versões da carta', 'Card versions')}>
              {printings.map((p, i) => (
                <button key={i} role="radio" aria-checked={i === printing} className={`printing ${i === printing ? 'is-on' : ''}`} onClick={() => { setPrinting(i); setFace(0); }}>
                  <CardImg src={p.img[0].art || p.img[0].normal} ratio="4 / 3" className="skel-flat" loading="lazy" />
                  <span>{printLabel(p)}</span>
                  {p.usd ? <span className="printing-price">{brl(p.usd, rate.value)}</span> : null}
                </button>
              ))}
            </div>
          )}
          <p className="muted small">{printLabel(pr)}{pr.set ? `, ${pr.set}` : ''}</p>
        </div>

        <div className="cmd-info">
          <div className="cmd-title">
            <h1>{d.name}</h1>
            <ManaCost cost={d.manaCost} size={22} />
            <FavButton slug={slug} name={d.name} className="btn-small cmd-fav" />
          </div>
          <p className="muted">{d.type}</p>
          <div className="chips"><Identity colors={d.colors} size={20} /><UniverseBadge u={d.universe} /><Difficulty level={d.complexity} /></div>
          <p className="cmd-summary">{d.about?.summary}</p>
          {reasons && (
            <div className="why"><h2>{L('Por que combina com você', 'Why it fits you')}</h2><ul className="reasons">{reasons.map((r) => <li key={r}>{r}</li>)}</ul></div>
          )}
          {d.about?.ability ? (
            <>
              <h2>O que o comandante faz</h2>
              <p className="ability">{d.about.ability.does}</p>
              <p className="ability-use"><strong>Como aproveitar</strong>{d.about.ability.use}</p>
            </>
          ) : (
            EN ? (
            <><h2>What the commander does</h2><p className="ability oracle-text">{d.oracle}</p></>
          ) : (
            <details className="oracle"><summary>Texto da carta (em inglês)</summary><p>{d.oracle}</p></details>
          )
          )}
          {(d.about?.strengths?.length > 0 || d.about?.weaknesses?.length > 0) && (
            <div className="traits">
              {[['good', L('Pontos fortes', 'Strengths'), d.about.strengths], ['bad', L('Pontos fracos', 'Weaknesses'), d.about.weaknesses]].map(([kind, title, list]) => list?.length > 0 && (
                <div key={kind} className={`traits-col is-${kind}`}>
                  <h3>{title}</h3>
                  <ul>{list.map((t) => <li key={t.id}><strong>{t.title}</strong><span>{t.text}</span></li>)}</ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="cmd-section budget">
        <div className="budget-head">
          <h2>{L('A versão barata', 'The budget deck')}</h2>
          <p className="price-big">{brl(totals.usd, rate.value)}</p>
          <p className="muted small">{EN
            ? `${prices ? "Today's price on Scryfall" : 'Approximate price from when the data was generated'}. Prices vary by store; check TCGplayer.`
            : `${prices ? 'Preço de hoje na Scryfall' : 'Preço aproximado de quando os dados foram gerados'}, convertido de US$ ${Math.round(totals.usd)} ${rate.live ? 'pela cotação do dia' : 'por uma cotação aproximada'}. Os preços no Brasil variam; confira na LigaMagic.`}</p>
        </div>
        <div className="budget-body">
          <figure className="curve">
            <figcaption>{L('Curva de mana', 'Mana curve')} <span className="muted">{L('(cartas que não são terreno, por custo)', '(nonland cards, by mana value)')}</span></figcaption>
            <div className="curve-bars">
              {d.budget.curve.map((n, i) => (
                <div key={i} className="curve-col">
                  <span className="curve-n">{n || ''}</span>
                  <span className="curve-bar" style={{ height: `${(n / maxCurve) * 100}%` }} />
                  <span className="curve-x">{i === 7 ? '7+' : i}</span>
                </div>
              ))}
            </div>
          </figure>
          <ul className="types">
            {CAT_ORDER.filter((k) => d.budget.typeCounts[k]).map((k) => <li key={k}><span>{catName(k)}</span><b>{d.budget.typeCounts[k]}</b></li>)}
          </ul>
        </div>
        <button className="btn" aria-expanded={openList} onClick={() => setOpenList(!openList)}>{openList ? L('Esconder a lista', 'Hide the list') : L('Ver as 100 cartas', 'See all 100 cards')}</button>
        {openList && (
          <div className="decklist">
            {groups.map(([cat, list]) => (
              <div key={cat}>
                <h3>{catName(cat)} <span className="muted">({list.reduce((a, c) => a + c.qty, 0)})</span></h3>
                <ul>{list.map((c) => <li key={c.name}><span>{c.qty > 1 ? `${c.qty} ` : ''}{c.name}</span><span className="muted">{price(c) == null ? '—' : brl(price(c) * c.qty, rate.value)}</span></li>)}</ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="cmd-section">
        <h2>{L('Pra melhorar depois', 'Upgrades for later')}</h2>
        <p className="muted">{L(`Cartas muito usadas com ${d.name.split(',')[0]} que ficaram fora da versão barata.`, `Popular cards with ${d.name.split(',')[0]} that didn't make the budget deck.`)}</p>
        <div className="upgrades">
          {d.upgrades.map((u) => (
            <a key={u.name} className="upgrade" href={`https://scryfall.com/search?q=${encodeURIComponent(`!"${u.name}"`)}`} target="_blank" rel="noreferrer">
              <CardImg src={cardImg(u.id)} alt={u.name} loading="lazy" />
              <span className="up-name">{u.name}</span>
              <span className="up-meta">{brl(prices?.[u.name] ?? u.usd, rate.value)}, {L(`em ${Math.round(u.inclusion * 100)}% dos decks`, `in ${Math.round(u.inclusion * 100)}% of decks`)}</span>
              {u.gameChanger && <span className="chip chip-warn">{L('Muito forte: combine com a mesa', 'Very strong: check with your table')}</span>}
            </a>
          ))}
        </div>
      </section>

      {d.combos?.length > 0 && (
        <section className="cmd-section">
          <h2>{L('Combos conhecidos', 'Known combos')}</h2>
          <p className="muted">{L('Combinações de cartas que vencem ou geram recursos sem fim. Combine com a mesa antes de usar.', 'Card combinations that win or make endless resources. Check with your table before using them.')}</p>
          <ul className="combos">
            {d.combos.map((cb) => (
              <li key={cb.id}><a href={`https://commanderspellbook.com/combo/${cb.id}/`} target="_blank" rel="noreferrer">{cb.cards.join(' + ')}</a><span className="muted">{cb.results.join('; ')}</span></li>
            ))}
          </ul>
        </section>
      )}

      <section className="cmd-section links">
        <a className="btn" href={d.edhrec} target="_blank" rel="noreferrer">{L('Ver no EDHREC', 'See on EDHREC')}</a>
        <a className="btn" href={d.scryfall} target="_blank" rel="noreferrer">{L('Ver na Scryfall', 'See on Scryfall')}</a>
        <a className="btn" href={ligaMagic(d.name)} target="_blank" rel="noreferrer">{L('Preço na', 'Price on')} {storeName}</a>
        {runId && <a className="btn" href={`#/resultado/${runId}`}>{L('Voltar ao resultado', 'Back to results')}</a>}
      </section>
    </article>
  );
}
