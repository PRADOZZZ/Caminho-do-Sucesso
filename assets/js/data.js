// Matérias, áreas e carregamento do banco de questões (JSON por matéria)
export const AREAS = {
  linguagens: { name: 'Linguagens', full: 'Linguagens, Códigos e suas Tecnologias' },
  humanas: { name: 'Humanas', full: 'Ciências Humanas e suas Tecnologias' },
  natureza: { name: 'Natureza', full: 'Ciências da Natureza e suas Tecnologias' },
  matematica: { name: 'Matemática', full: 'Matemática e suas Tecnologias' },
};

// Ícones de traço desenhados à mão (24x24)
const G = {
  portugues: 'M5 19V5h9a4 4 0 0 1 0 8H5m9 0 5 6',
  literatura: 'M4 5c3-1 6-1 8 1v13c-2-2-5-2-8-1zM20 5c-3-1-6-1-8 1v13c2-2 5-2 8-1z',
  ingles: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  espanhol: 'M4 7h16M4 12h16M4 17h16M7 4v16',
  artes: 'M12 3a9 9 0 0 0 0 18c1.5 0 2-1 1.5-2s0-2 1.5-2H18a3 3 0 0 0 3-3c0-6-4-11-9-11zM7.5 11h.01M10 7h.01M15 7.5h.01',
  edfisica: 'M13 4a2 2 0 1 0 0 .1M9 21l2-6 3 2v4M7 12l4-4 3 3 3 1M11 15l-3-1',
  historia: 'M4 21h16M6 21V10M10 21V10M14 21V10M18 21V10M3 10l9-6 9 6z',
  geografia: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  filosofia: 'M12 3a6 6 0 0 0-4 10.5V17h8v-3.5A6 6 0 0 0 12 3zM9 21h6',
  sociologia: 'M8 11a3 3 0 1 0 0-.1M16 11a3 3 0 1 0 0-.1M3 20c0-3 2-5 5-5s5 2 5 5M11 20c0-3 2-5 5-5s5 2 5 5',
  biologia: 'M7 3c0 6 10 6 10 12s-10 6-10 6M17 3c0 6-10 6-10 12M8 7h8M8 17h8',
  quimica: 'M9 3h6M10 3v6L4 19a1.5 1.5 0 0 0 1.3 2h13.4A1.5 1.5 0 0 0 20 19l-6-10V3M7 14h10',
  fisica: 'M12 12m-1.5 0a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0M12 3c4 0 8 4 8 9s-4 9-8 9-8-4-8-9 4-9 8-9M4 8c4-3 12 5 16 8M4 16c4 3 12-5 16-8',
  matematica: 'M5 5h14v14H5zM9 9v6M6 12h6M14 10h3M14 14h3',
  redacao: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
};
export const glyph = id => `<svg viewBox="0 0 24 24" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><path d="${G[id] || G.portugues}"/></svg>`;

export const SUBJECTS = [
  { id: 'portugues', name: 'Língua Portuguesa', short: 'Português', area: 'linguagens' },
  { id: 'literatura', name: 'Literatura', short: 'Literatura', area: 'linguagens' },
  { id: 'ingles', name: 'Inglês', short: 'Inglês', area: 'linguagens', foreign: true },
  { id: 'espanhol', name: 'Espanhol', short: 'Espanhol', area: 'linguagens', foreign: true },
  { id: 'artes', name: 'Artes', short: 'Artes', area: 'linguagens' },
  { id: 'edfisica', name: 'Educação Física', short: 'Ed. Física', area: 'linguagens' },
  { id: 'historia', name: 'História', short: 'História', area: 'humanas' },
  { id: 'geografia', name: 'Geografia', short: 'Geografia', area: 'humanas' },
  { id: 'filosofia', name: 'Filosofia', short: 'Filosofia', area: 'humanas' },
  { id: 'sociologia', name: 'Sociologia', short: 'Sociologia', area: 'humanas' },
  { id: 'biologia', name: 'Biologia', short: 'Biologia', area: 'natureza' },
  { id: 'quimica', name: 'Química', short: 'Química', area: 'natureza' },
  { id: 'fisica', name: 'Física', short: 'Física', area: 'natureza' },
  { id: 'matematica', name: 'Matemática', short: 'Matemática', area: 'matematica' },
];
export const SUBJ = Object.fromEntries(SUBJECTS.map(s => [s.id, s]));
export const DIFF = { 1: 'Fácil', 2: 'Média', 3: 'Difícil' };

let INDEX = null;
const banks = new Map();
const byId = new Map();

export async function loadIndex() {
  if (!INDEX) INDEX = await fetch('data/index.json').then(r => r.json());
  return INDEX;
}
export const index = () => INDEX;

export async function loadSubject(id) {
  if (banks.has(id)) return banks.get(id);
  const p = fetch(`data/q/${id}.json`).then(r => {
    if (!r.ok) throw new Error('Falha ao carregar ' + id);
    return r.json();
  }).then(list => {
    for (const q of list) byId.set(q.id, q);
    return list;
  });
  banks.set(id, p);
  try { return await p; } catch (e) { banks.delete(id); throw e; }
}
export async function loadSubjects(ids) {
  const lists = await Promise.all(ids.map(loadSubject));
  return lists.flat();
}
export function getQ(id) { return byId.get(id); }
export async function getQuestions(ids) {
  const idx = await loadIndex();
  const need = new Set();
  for (const id of ids) if (!byId.has(id) && idx.where[id]) need.add(idx.where[id]);
  if (need.size) await loadSubjects([...need]);
  return ids.map(id => byId.get(id)).filter(Boolean);
}
export async function loadExam(year, day) {
  return fetch(`data/provas/${year}-d${day}.json`).then(r => r.json());
}
