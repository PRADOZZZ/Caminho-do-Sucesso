// Perfis e progresso salvos no navegador (localStorage).
// Estrutura pensada para migrar depois para Supabase sem mudar as telas.
const KEY = 'cds:v1';
const uid = () => Math.random().toString(36).slice(2, 10);
export const today = (d = new Date()) => {
  const z = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};

function blankProfile(name = 'Estudante', extra = {}) {
  return {
    id: uid(), name, goal: 750, course: '', lang: 'ingles', daily: 20, created: Date.now(),
    xp: 0, ans: {}, srs: {}, sims: [], days: {}, ach: {}, note: [], essays: [], streakBest: 0, runBest: 0, run: 0,
    reviews: 0, plan: null, ...extra,
  };
}

let root = load();
function load() {
  try {
    const r = JSON.parse(localStorage.getItem(KEY));
    if (r && r.profiles) return r;
  } catch (_) {}
  return { profiles: {}, current: null };
}
let t = null;
export function save(now = false) {
  clearTimeout(t);
  const run = () => { try { localStorage.setItem(KEY, JSON.stringify(root)); } catch (e) { console.warn('Não foi possível salvar', e); } };
  now ? run() : (t = setTimeout(run, 250));
}
addEventListener('pagehide', () => save(true));

export const hasProfile = () => !!(root.current && root.profiles[root.current]);
export const P = () => root.profiles[root.current];
export const profiles = () => Object.values(root.profiles);
export function createProfile(name, extra) {
  const p = blankProfile(name, extra);
  root.profiles[p.id] = p; root.current = p.id; save(true);
  return p;
}
export function switchProfile(id) { if (root.profiles[id]) { root.current = id; save(true); } }
export function deleteProfile(id) {
  delete root.profiles[id];
  if (root.current === id) root.current = Object.keys(root.profiles)[0] || null;
  save(true);
}
export function resetProgress(id) {
  const old = root.profiles[id];
  root.profiles[id] = blankProfile(old.name, { id: old.id, goal: old.goal, course: old.course, lang: old.lang, daily: old.daily, created: old.created });
  save(true);
}
export function exportData() {
  return JSON.stringify({ app: 'caminho-do-sucesso', v: 1, exported: new Date().toISOString(), profile: P() });
}
export function importData(text) {
  const d = JSON.parse(text);
  if (d.app !== 'caminho-do-sucesso' || !d.profile || !d.profile.id) throw new Error('Arquivo não reconhecido');
  const p = { ...blankProfile(d.profile.name), ...d.profile };
  root.profiles[p.id] = p; root.current = p.id; save(true);
  return p;
}
export function day(p = P(), d = today()) {
  return (p.days[d] ||= { q: 0, ok: 0, xp: 0, goal: false });
}
export function streak(p = P()) {
  let n = 0; const d = new Date();
  if (!p.days[today(d)]?.q) d.setDate(d.getDate() - 1); // hoje ainda não contou
  while (p.days[today(d)]?.q) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
