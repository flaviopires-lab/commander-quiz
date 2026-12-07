// Resolve uma rodada salva (id) ou compartilhada (r-<código>).
// Rodadas novas (v2) guardam o perfil; as antigas (v1) guardam as respostas do quiz antigo e usam o motor antigo.
import { loadIndex, loadRate } from './data.js';
import { getRun } from './runs.js';
import * as V1 from './v1/engine.js';
import { decodeAnswers, unpackProfile, recommend, colorShare } from './engine.js';

export async function resolveRun(ref) {
  const [index, rate] = await Promise.all([loadIndex(), loadRate()]);
  const bySlug = new Map(index.map((c) => [c.slug, c]));
  if (ref && !ref.startsWith('r-')) {
    const run = getRun(ref);
    if (!run) return null;
    const base = { ...run, shared: false, rate: rate.value, index };
    if (run.v === 2) return { ...base, P: unpackProfile(run.P), picks: run.top.map((t) => ({ ...t, c: bySlug.get(t.slug) })).filter((p) => p.c) };
    const P = V1.buildProfile(run.answers, { tribeOptions: V1.tribeOptionsFactory(index) });
    return { ...base, v: 1, P, picks: run.top.map((t) => ({ c: bySlug.get(t.slug), match: t.match, reasons: t.reasons })).filter((p) => p.c) };
  }
  const data = decodeAnswers(ref.slice(2));
  if (!data) return null;
  if (data.v === 2) {
    const P = unpackProfile(data.P);
    return { id: ref, v: 2, P, colors: colorShare(P), picks: recommend(index, P, rate.value).picks, shared: true, rate: rate.value, index };
  }
  // link antigo: respostas do quiz v1
  const extra = { tribeOptions: V1.tribeOptionsFactory(index) };
  const P = V1.buildProfile(data, extra);
  const picks = V1.recommend(index, P, rate.value).map((p) => ({ c: p.c, match: p.match, reasons: V1.reasons(p.c, P, p.price) }));
  return { id: ref, v: 1, answers: data, P, colors: V1.colorShare(P), picks, shared: true, rate: rate.value, index };
}
