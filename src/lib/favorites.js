// Comandantes favoritos, guardados neste navegador. Mais recentes primeiro.
import { useEffect, useState } from 'react';

const KEY = 'qc.favs';
const EVENT = 'qc-favs';

export const loadFavs = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const saveFavs = (list) => {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {}
  window.dispatchEvent(new Event(EVENT));
};
export const isFav = (slug) => loadFavs().some((f) => f.slug === slug);
export function toggleFav(slug) {
  const list = loadFavs();
  saveFavs(list.some((f) => f.slug === slug) ? list.filter((f) => f.slug !== slug) : [{ slug, date: new Date().toISOString() }, ...list]);
}

// Lista sempre atualizada: muda junto quando outro botão (ou outra aba) favorita
export function useFavs() {
  const [favs, setFavs] = useState(loadFavs);
  useEffect(() => {
    const on = () => setFavs(loadFavs());
    window.addEventListener(EVENT, on);
    window.addEventListener('storage', on);
    return () => { window.removeEventListener(EVENT, on); window.removeEventListener('storage', on); };
  }, []);
  return favs;
}
