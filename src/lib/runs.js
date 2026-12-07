// Histórico de rodadas no navegador.
const KEY = 'qc.runs';
export const loadRuns = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
export function saveRun(run) {
  const runs = loadRuns().filter((r) => r.id !== run.id);
  runs.unshift(run);
  try { localStorage.setItem(KEY, JSON.stringify(runs.slice(0, 30))); } catch {}
  return run;
}
export const getRun = (id) => loadRuns().find((r) => r.id === id);
export function deleteRun(id) { try { localStorage.setItem(KEY, JSON.stringify(loadRuns().filter((r) => r.id !== id))); } catch {} }
