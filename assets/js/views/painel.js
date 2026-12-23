import { P, day, streak, today } from '../store.js';
import { levelOf, STAGES, totals, subjectStats, dueList, MAX_LEVEL } from '../game.js';
import { SUBJECTS, SUBJ, AREAS, loadIndex } from '../data.js';
import { fmt, pct, countUp } from '../ui.js';
import { esc } from '../md.js';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DIAS = ['DOMINGO', 'SEGUNDA', 'TERÇA', 'QUARTA', 'QUINTA', 'SEXTA', 'SÁBADO'];

// Próximo ENEM: data aproximada (1º domingo de novembro) até o INEP publicar o edital
function nextEnem() {
  const now = new Date();
  for (let y = now.getFullYear(); ; y++) {
    const d = new Date(y, 10, 1); while (d.getDay() !== 0) d.setDate(d.getDate() + 1);
    if (d > now) return d;
  }
}

function trailSVG(L) {
  // 11 marcos ao longo de uma trilha sinuosa
  const W = 600, H = 250, n = STAGES.length;
  const pts = STAGES.map((s, i) => {
    const t = i / (n - 1);
    return [24 + t * (W - 48), H - 30 - t * (H - 70) + Math.sin(t * Math.PI * 3) * 26];
  });
  const d = pts.map((p, i) => {
    if (!i) return `M${p[0]},${p[1]}`;
    const q = pts[i - 1], mx = (q[0] + p[0]) / 2;
    return `C${mx},${q[1]} ${mx},${p[1]} ${p[0]},${p[1]}`;
  }).join(' ');
  const cur = STAGES.findLastIndex(s => s[0] <= L);
  const segs = d.split(' C');
  const done = segs.slice(0, cur + 1).join(' C');
  const labels = pts.map((p, i) => {
    const reached = i <= cur, here = i === cur;
    const show = here || i === 0 || i === n - 1 || Math.abs(i - cur) === 1;
    const below = i % 2 === 0;
    return `<g class="${here ? 'here' : ''}">
      <circle cx="${p[0]}" cy="${p[1]}" r="${here ? 10 : 6}" fill="${here ? 'var(--accent)' : reached ? 'var(--fg)' : 'var(--surface)'}" stroke="${here ? 'var(--fg)' : reached ? 'var(--fg)' : '#C9C1B0'}" stroke-width="${here ? 3 : 2}"/>
      ${show ? `<text x="${p[0]}" y="${p[1] + (below ? 28 : -18)}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${STAGES[i][1]}</text>` : ''}
    </g>`;
  }).join('');
  return `<svg class="trail" viewBox="0 0 ${W} ${H}" role="img" aria-label="Trilha de níveis: você está em ${STAGES[cur][1]}">
    <path d="${d}" stroke="var(--track)" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="${done}" stroke="var(--fg)" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${labels}</svg>`;
}

export function planOfDay(p, st) {
  const due = dueList(p).length;
  const practiced = SUBJECTS.filter(s => st[s.id].n >= 5 && (!s.foreign || s.id === p.lang));
  const weakest = practiced.sort((a, b) => st[a.id].ok / st[a.id].n - st[b.id].ok / st[b.id].n)[0];
  const pool = SUBJECTS.filter(s => !s.foreign || s.id === p.lang);
  // rodízio diário por matéria para cobrir tudo
  const n = Math.floor(Date.now() / 864e5);
  const rot = pool[n % pool.length], rot2 = pool[(n + 5) % pool.length];
  const d = day(p);
  const tasks = [];
  if (due) tasks.push({ t: `Revisar ${fmt(Math.min(due, 30))} questões que voltaram`, s: 'Revisão', href: '#/revisao', done: false });
  tasks.push({ t: `${Math.ceil(p.daily / 2)} questões de ${rot.short}`, s: AREAS[rot.area].name, href: `#/praticar?s=${rot.id}&n=${Math.ceil(p.daily / 2)}&go=1` });
  if (weakest && weakest.id !== rot.id) tasks.push({ t: `Reforço: ${weakest.short} (seu ponto fraco)`, s: pct(st[weakest.id].ok / st[weakest.id].n), href: `#/praticar?s=${weakest.id}&n=10&st=erradas,novas&go=1` });
  else tasks.push({ t: `${Math.floor(p.daily / 2)} questões de ${rot2.short}`, s: AREAS[rot2.area].name, href: `#/praticar?s=${rot2.id}&n=${Math.floor(p.daily / 2)}&go=1` });
  tasks.push({ t: 'Mini-simulado de 15 questões', s: '40 min', href: '#/simulados' });
  tasks.push({ t: `Meta do dia: ${p.daily} questões`, s: `${Math.min(d.q, p.daily)}/${p.daily}`, href: '#/praticar', done: d.q >= p.daily });
  return tasks;
}

export default async function (el) {
  const p = P();
  const L = levelOf(p.xp), T = totals(p), st = subjectStats(p), s = streak(p);
  const now = new Date(), enem = nextEnem();
  const left = Math.ceil((enem - now) / 864e5);
  const lastSim = [...p.sims].reverse().find(x => x.score && Object.keys(x.score).length);
  // nota por área: média das estimativas dos simulados recentes
  const areaScore = {};
  for (const sim of p.sims.slice(-10)) for (const [a, v] of Object.entries(sim.score || {})) (areaScore[a] ||= []).push(v);
  const est = Object.values(areaScore).length ? Math.round(Object.values(areaScore).map(v => v.reduce((x, y) => x + y) / v.length).reduce((x, y) => x + y) / Object.keys(areaScore).length) : null;
  const plan = planOfDay(p, st);
  const days = [];
  for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push([today(d), i === 0]); }
  const areaRows = Object.entries(AREAS).map(([id, a]) => {
    const subs = SUBJECTS.filter(x => x.area === id);
    const n = subs.reduce((k, x) => k + st[x.id].n, 0), ok = subs.reduce((k, x) => k + st[x.id].ok, 0);
    return `<div class="a"><span>${a.name}</span><span class="bar navy"><i style="transform:scaleX(${n ? (ok / n).toFixed(3) : 0})"></i></span><span class="n">${n ? pct(ok / n) : '–'}</span></div>`;
  }).join('');
  const hour = now.getHours();
  const hello = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  el.dataset.title = 'Painel';
  el.innerHTML = `
  <div class="head">
    <div><p class="meta">${DIAS[now.getDay()]}, ${now.getDate()} ${MESES[now.getMonth()].toUpperCase()} · FALTAM ~${fmt(left)} DIAS PARA O ENEM ${enem.getFullYear()}</p>
    <h1 class="h1" style="margin-top:6px">${hello}, <em>${esc(p.name.split(' ')[0])}</em>.</h1></div>
    <p class="meta">Meta: ${p.goal}+ pts${p.course ? ' · ' + esc(p.course) : ''}</p>
  </div>
  <div class="grid g2">
    <section class="card" style="grid-row:span 2">
      <div class="between"><h2 class="h2">Sua caminhada</h2><a class="btn ghost sm" href="#/conquistas">Conquistas →</a></div>
      <div class="lvl"><b>${L.level}</b><span>${L.name}${L.level < MAX_LEVEL ? ` · ${fmt(p.xp)} / ${fmt(L.next)} XP até o nível ${L.level + 1}` : ' · nível máximo'}</span></div>
      <div class="bar" style="margin:14px 0 4px"><i style="transform:scaleX(0)" data-to="${L.pct.toFixed(3)}"></i></div>
      ${trailSVG(L.level)}
      <div class="stats">
        <div class="stat"><b data-count="${T.n}">0</b><span>questões feitas</span></div>
        <div class="stat"><b>${T.n ? pct(T.pct) : '–'}</b><span>de acertos</span></div>
        <div class="stat"><b>${est ?? '–'}</b><span>${est ? 'nota estimada' : 'faça um simulado para estimar a nota'}</span></div>
      </div>
    </section>
    <section class="card">
      <div class="between"><h2 class="h2">Plano de hoje</h2><a class="btn ghost sm" href="#/cronograma">Semana →</a></div>
      <p class="meta">${fmt(day(p).q)} questões hoje · +${fmt(day(p).xp)} XP</p>
      <ol class="todo">${plan.map(t => `<li><span class="chk ${t.done ? 'on' : ''}" aria-hidden="true"></span><a href="${t.href}">${t.t}</a><small class="meta">${t.s}</small></li>`).join('')}</ol>
      <a class="btn p" style="margin-top:16px" href="${plan[0].href}">${T.n ? 'Continuar estudando' : 'Fazer a primeira questão'}</a>
    </section>
    <section class="card areas">
      <h2 class="h2">Acertos por área</h2>
      <div style="margin-top:8px">${areaRows}</div>
      <p class="meta" style="margin-top:14px">Sequência: ${s} ${s === 1 ? 'dia' : 'dias'} · recorde ${p.streakBest || 0}</p>
      <div class="days" aria-label="Últimos 14 dias de estudo">${days.map(([d, t]) => `<i class="${p.days[d]?.q ? 'on' : ''} ${t ? 'today' : ''}" title="${d.split('-').reverse().join('/')}: ${p.days[d]?.q || 0} questões"></i>`).join('')}</div>
    </section>
  </div>
  ${lastSim ? '' : `<section class="card" style="margin-top:22px;display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap">
    <div><h2 class="h2">Descubra onde você está</h2><p class="muted" style="margin:6px 0 0">Um mini-simulado de 15 questões dá a primeira estimativa da sua nota em cada área.</p></div>
    <a class="btn d" href="#/simulados">Ver simulados</a></section>`}`;
  requestAnimationFrame(() => {
    el.querySelectorAll('[data-to]').forEach(i => i.style.transform = `scaleX(${i.dataset.to})`);
    el.querySelectorAll('[data-count]').forEach(b => countUp(b, +b.dataset.count));
  });
}
