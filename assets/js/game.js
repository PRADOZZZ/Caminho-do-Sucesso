// Regras de pontuação, níveis, revisão espaçada e conquistas
import { P, save, day, streak, today } from './store.js';
import { SUBJECTS } from './data.js';

export const MAX_LEVEL = 30;
export const xpFor = L => (L <= 1 ? 0 : Math.round(80 * Math.pow(L - 1, 1.95)));
export const STAGES = [
  [1, 'Ponto de partida'], [3, 'Primeiros passos'], [6, 'Em marcha'], [9, 'Trilha aberta'],
  [12, 'Meio do caminho'], [15, 'Subida firme'], [18, 'Mirante'], [21, 'Travessia'],
  [24, 'Cume à vista'], [27, 'Topo'], [30, 'Mestre do Caminho'],
];
export const stageOf = L => STAGES.filter(s => s[0] <= L).pop()[1];
export function levelOf(xp) {
  let L = 1;
  while (L < MAX_LEVEL && xp >= xpFor(L + 1)) L++;
  const cur = xpFor(L), next = L < MAX_LEVEL ? xpFor(L + 1) : cur;
  return { level: L, name: stageOf(L), cur, next, pct: next > cur ? (xp - cur) / (next - cur) : 1 };
}

// Pontos por questão
export const XP = {
  hit: { 1: 10, 2: 15, 3: 20 }, // acerto na 1ª tentativa, por dificuldade
  miss: 2,                     // errar também conta: você tentou
  again: 5,                    // acerto em revisão / nova tentativa
  dailyGoal: 50,               // meta do dia batida
  streakPerDay: 5,             // por dia de sequência (até 10 dias)
  simBase: 1,                  // por questão respondida em simulado
};

const listeners = new Set();
export const onEvent = fn => (listeners.add(fn), () => listeners.delete(fn));
const emit = e => listeners.forEach(fn => fn(e));

export function addXP(n, why, silent = false) {
  if (!n) return;
  const p = P();
  const before = levelOf(p.xp).level;
  p.xp += n; day(p).xp += n;
  emit({ type: 'xp', n, why, silent });
  const after = levelOf(p.xp).level;
  if (after > before) emit({ type: 'level', level: after, name: stageOf(after) });
  save();
}

function touchDay() {
  const p = P(), d = day(p);
  if (d.q === 0) {
    const s = streak(p) + 1; // contando hoje
    p.streakBest = Math.max(p.streakBest || 0, s);
    if (s > 1) addXP(Math.min(s, 10) * XP.streakPerDay, `Sequência de ${s} dias`);
  }
}

// Caixas de revisão espaçada (Leitner): intervalos em dias
const BOX = [1, 3, 7, 16, 35, 75];
function schedule(p, id, ok) {
  const s = p.srs[id] || { box: 0 };
  s.box = ok ? Math.min(s.box + 1, BOX.length - 1) : 0;
  const d = new Date(); d.setDate(d.getDate() + BOX[s.box]);
  s.due = today(d);
  p.srs[id] = s;
}
export function dueList(p = P()) {
  const t = today();
  return Object.entries(p.srs).filter(([, s]) => s.due <= t).map(([id]) => id);
}

/**
 * Registra uma resposta. mode: 'treino' | 'revisao' | 'simulado'
 * Retorna {ok, xp}
 */
export function answer(q, pick, mode = 'treino') {
  const p = P();
  touchDay();
  const ok = pick === q.ans;
  const prev = p.ans[q.id];
  let xp = 0;
  if (mode === 'simulado') xp = XP.simBase;
  else if (!prev) xp = ok ? XP.hit[q.d || 2] : XP.miss;
  else xp = ok ? XP.again : 0;
  p.ans[q.id] = [ok ? 1 : 0, pick, Date.now(), (prev?.[3] || 0) + 1, q.s];
  const d = day(p); d.q++; if (ok) d.ok++;
  p.run = ok ? (p.run || 0) + 1 : 0; p.runBest = Math.max(p.runBest || 0, p.run);
  if (mode === 'revisao') p.reviews = (p.reviews || 0) + 1;
  if (!ok && !p.note.includes(q.id)) p.note.push(q.id);
  schedule(p, q.id, ok && (mode !== 'treino' || !prev || prev[0]));
  addXP(xp, ok ? 'Acerto' : 'Tentativa');
  if (!d.goal && d.q >= p.daily) { d.goal = true; addXP(XP.dailyGoal, 'Meta do dia'); }
  checkAchievements();
  save();
  return { ok, xp };
}

// Estatísticas por matéria (a partir das respostas salvas)
export function subjectStats(p = P()) {
  const st = Object.fromEntries(SUBJECTS.map(s => [s.id, { n: 0, ok: 0 }]));
  for (const a of Object.values(p.ans)) { const s = st[a[4]]; if (s) { s.n++; s.ok += a[0]; } }
  return st;
}
export function totals(p = P()) {
  let n = 0, ok = 0;
  for (const a of Object.values(p.ans)) { n++; ok += a[0]; }
  return { n, ok, pct: n ? ok / n : 0 };
}

// Conquistas
export const ACH = [
  { id: 'q1', name: 'Primeiro passo', desc: 'Responder a primeira questão', xp: 20, test: p => tot(p) >= 1 },
  { id: 'q50', name: 'Aquecendo', desc: 'Responder 50 questões', xp: 50, test: p => tot(p) >= 50 },
  { id: 'q200', name: 'Ritmo de prova', desc: 'Responder 200 questões', xp: 100, test: p => tot(p) >= 200 },
  { id: 'q500', name: 'Meio milhar', desc: 'Responder 500 questões', xp: 200, test: p => tot(p) >= 500 },
  { id: 'q1000', name: 'Mil questões', desc: 'Responder 1.000 questões', xp: 400, test: p => tot(p) >= 1000 },
  { id: 'q2000', name: 'Banco zerado?', desc: 'Responder 2.000 questões', xp: 800, test: p => tot(p) >= 2000 },
  { id: 'run10', name: 'Dez seguidas', desc: 'Acertar 10 questões em sequência', xp: 60, test: p => (p.runBest || 0) >= 10 },
  { id: 'run25', name: 'Mão quente', desc: 'Acertar 25 questões em sequência', xp: 150, test: p => (p.runBest || 0) >= 25 },
  { id: 's3', name: 'Três dias', desc: 'Estudar 3 dias seguidos', xp: 30, test: p => (p.streakBest || 0) >= 3 },
  { id: 's7', name: 'Semana cheia', desc: 'Estudar 7 dias seguidos', xp: 80, test: p => (p.streakBest || 0) >= 7 },
  { id: 's30', name: 'Hábito formado', desc: 'Estudar 30 dias seguidos', xp: 400, test: p => (p.streakBest || 0) >= 30 },
  { id: 'all', name: 'Volta completa', desc: 'Praticar todas as 14 matérias', xp: 120, test: p => Object.values(subjectStats(p)).every(s => s.n > 0) },
  { id: 'sim1', name: 'Primeiro simulado', desc: 'Terminar um simulado', xp: 50, test: p => p.sims.length >= 1 },
  { id: 'sim5', name: 'Rotina de prova', desc: 'Terminar 5 simulados', xp: 150, test: p => p.sims.length >= 5 },
  { id: 'enem', name: 'Dia de ENEM', desc: 'Fazer um dia completo de prova (90 questões)', xp: 300, test: p => p.sims.some(s => s.items.length >= 90) },
  { id: 'n700', name: 'Casa dos 700', desc: 'Nota estimada de 700+ em uma área', xp: 200, test: p => p.sims.some(s => Object.values(s.score || {}).some(v => v >= 700)) },
  { id: 'perf', name: 'Gabaritou', desc: 'Acertar tudo em um simulado de 15+ questões', xp: 150, test: p => p.sims.some(s => s.items.length >= 15 && s.items.every(i => i.ok)) },
  { id: 'rev50', name: 'Memória longa', desc: 'Fazer 50 revisões', xp: 100, test: p => (p.reviews || 0) >= 50 },
  { id: 'red1', name: 'Primeira redação', desc: 'Escrever e avaliar uma redação', xp: 60, test: p => p.essays.length >= 1 },
  { id: 'lv10', name: 'Trilha aberta', desc: 'Chegar ao nível 9', xp: 0, test: p => levelOf(p.xp).level >= 9 },
  { id: 'lv20', name: 'Mirante', desc: 'Chegar ao nível 18', xp: 0, test: p => levelOf(p.xp).level >= 18 },
  { id: 'lv30', name: 'Mestre do Caminho', desc: 'Chegar ao nível 30', xp: 0, test: p => levelOf(p.xp).level >= 30 },
];
const tot = p => Object.keys(p.ans).length;
export function checkAchievements() {
  const p = P();
  for (const a of ACH) {
    if (!p.ach[a.id] && a.test(p)) {
      p.ach[a.id] = Date.now();
      emit({ type: 'ach', a });
      if (a.xp) addXP(a.xp, a.name, true);
    }
  }
}
