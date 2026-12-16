// Montagem de listas de estudo (treino, revisão, caderno)
import { loadSubjects, getQuestions, SUBJECTS } from './data.js';
import { P } from './store.js';
import { shuffle } from './ui.js';

const KEY = 'cds:sess';
export const getSession = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (_) { return null; } };
export const setSession = s => sessionStorage.setItem(KEY, JSON.stringify(s));

export async function buildPractice({ subjects, years = [], status = [], n = 20, diff = [], topic = '', order = 'random' }) {
  const p = P();
  const ids = subjects?.length ? subjects : SUBJECTS.filter(s => !s.foreign || s.id === p.lang).map(s => s.id);
  let qs = await loadSubjects(ids);
  if (years.length) qs = qs.filter(q => years.includes(q.y));
  if (diff.length) qs = qs.filter(q => diff.includes(q.d || 2));
  if (topic) qs = qs.filter(q => q.t === topic);
  if (status.length) qs = qs.filter(q => {
    const a = p.ans[q.id];
    return (status.includes('novas') && !a) || (status.includes('erradas') && a && !a[0]) || (status.includes('acertadas') && a && a[0]);
  });
  qs = order === 'random' ? shuffle(qs.slice()) : qs.slice().sort((a, b) => b.y - a.y || a.n - b.n);
  return qs.slice(0, n).map(q => q.id);
}

export function start({ ids, title, mode = 'treino', back = '#/praticar' }) {
  setSession({ ids, i: 0, res: {}, title, mode, back, t0: Date.now() });
  location.hash = '#/sessao';
}
export { getQuestions };
