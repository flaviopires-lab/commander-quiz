// Idioma do site: português ou inglês.
// Fica salvo no navegador; na primeira visita segue o idioma do navegador.
// Trocar de idioma recarrega a página, então os textos podem ser lidos uma vez só, ao carregar os módulos.
const KEY = 'qc.lang';
const browser = typeof window !== 'undefined';
const saved = (() => { try { return browser ? localStorage.getItem(KEY) : globalThis.process?.env?.QC_LANG; } catch { return null; } })();
// fora do navegador (scripts de avaliação em node) fica em português
export const LANG = saved === 'pt' || saved === 'en' ? saved : !browser || (navigator.language || '').toLowerCase().startsWith('pt') ? 'pt' : 'en';
export const EN = LANG === 'en';

// L('texto em português', 'English text')
export const L = (pt, en) => (EN ? en : pt);
export const LOCALE = EN ? 'en-US' : 'pt-BR';

export function setLang(lang) {
  if (lang === LANG) return;
  try { localStorage.setItem(KEY, lang); } catch {}
  location.reload();
}

if (browser) document.documentElement.lang = LOCALE;
if (browser) document.title = L('Commanderly: qual comandante é você?', 'Commanderly: which commander are you?');
