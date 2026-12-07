// Resolve uma rodada salva (id) ou compartilhada (r-<código>) em {answers, picks, colors}
import { loadIndex, loadRate } from './data.js';
import { getRun } from './runs.js';
import { buildProfile, recommend, reasons, colorShare, tribeOptionsFactory, decodeAnswers } from './engine.js';

export async function resolveRun(ref) {
  const [index, rate] = await Promise.all([loadIndex(), loadRate()]);
  const bySlug = new Map(index.map((c) => [c.slug, c]));
  const extra = { tribeOptions: tribeOptionsFactory(index) };
  if (ref && !ref.startsWith('r-')) {
    const run = getRun(ref);
    if (!run) return null;
    const P = buildProfile(run.answers, extra);
    return { ...run, P, shared: false, picks: run.top.map((t) => ({ c: bySlug.get(t.slug), match: t.match, reasons: t.reasons })).filter((p) => p.c), rate: rate.value };
  }
  const answers = decodeAnswers(ref.slice(2));
  if (!answers) return null;
  const P = buildProfile(answers, extra);
  const picks = recommend(index, P, rate.value).map((p) => ({ c: p.c, match: p.match, reasons: reasons(p.c, P, p.price) }));
  return { id: ref, answers, P, colors: colorShare(P), picks, shared: true, rate: rate.value };
}
