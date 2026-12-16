import { SUBJ, AREAS, glyph, loadIndex, loadSubject, DIFF } from '../data.js';
import { subjectStats } from '../game.js';
import { P } from '../store.js';
import { fmt, pct } from '../ui.js';
import { esc } from '../md.js';

export default async function (el, r) {
  const id = r.args[0], s = SUBJ[id];
  if (!s) { location.hash = '#/materias'; return; }
  const p = P(), idx = await loadIndex(), info = idx.subjects[id], x = subjectStats(p)[id];
  const qs = await loadSubject(id);
  const done = qs.filter(q => p.ans[q.id]).length;
  // trilha (aulas) — carregada se existir
  let trail = null;
  try { const res = await fetch(`data/trilhas/${id}.json`); if (res.ok) trail = await res.json(); } catch (_) {}
  const topics = Object.entries(info.topics || {});
  const tStats = {};
  for (const q of qs) if (q.t) { const t = (tStats[q.t] ||= { n: 0, done: 0, ok: 0 }); t.n++; const a = p.ans[q.id]; if (a) { t.done++; t.ok += a[0]; } }
  el.dataset.title = s.name;
  el.innerHTML = `
    <div class="head"><div class="row" style="align-items:flex-start;gap:18px"><span class="glyph" style="width:56px;height:56px;border-radius:14px;display:grid;place-items:center;border:1px solid var(--border);background:var(--surface)"><span style="width:28px;height:28px;display:block;stroke:var(--fg);fill:none;stroke-width:1.6">${glyph(id)}</span></span>
      <div><p class="meta">${AREAS[s.area].full.toUpperCase()}</p><h1 class="h1" style="margin-top:6px">${s.name}</h1></div></div>
      <a class="btn p" href="#/praticar?s=${id}&n=10&go=1">Treinar 10 questões</a></div>
    <div class="grid g4">
      <div class="card stat"><b>${fmt(info.n)}</b><span>questões no banco</span></div>
      <div class="card stat"><b>${fmt(done)}</b><span>você já fez</span></div>
      <div class="card stat"><b>${x.n ? pct(x.ok / x.n) : '–'}</b><span>de acertos</span></div>
      <div class="card stat"><b>${fmt(qs.filter(q => p.ans[q.id] && !p.ans[q.id][0]).length)}</b><span>para refazer</span></div>
    </div>
    <div class="grid g2" style="margin-top:22px">
      <section class="card">
        <h2 class="h2">Trilha de estudo</h2>
        ${trail ? `<ol class="todo">${trail.lessons.map((l, i) => `<li><span class="chk ${p.lessons?.[id + '/' + l.id] ? 'on' : ''}" aria-hidden="true"></span><a href="#/aula/${id}/${l.id}">${i + 1}. ${esc(l.title)}</a><small class="meta">${l.min || 10} min</small></li>`).join('')}</ol>`
        : `<p class="muted">As aulas desta matéria estão sendo escritas. Por enquanto, treine pelos assuntos e revise com os comentários das questões.</p>`}
      </section>
      <section class="card">
        <h2 class="h2">${topics.length ? 'Assuntos' : 'Questões por ano'}</h2>
        ${topics.length ? `<ul class="topics" style="columns:1;margin-top:8px">${topics.map(([t, n]) => { const v = tStats[t] || { n, done: 0, ok: 0 }; return `<li><a href="#/praticar?s=${id}&t=${encodeURIComponent(t)}&n=10&go=1">${esc(t)}</a><span class="meta">${v.done}/${n}${v.done ? ' · ' + pct(v.ok / v.done) : ''}</span></li>`; }).join('')}</ul>`
        : `<ul class="topics" style="margin-top:8px">${Object.entries(info.years).reverse().map(([y, n]) => `<li><a href="#/praticar?s=${id}&y=${y}&n=${n}&go=1&ord=year">ENEM ${y}</a><span class="meta">${n}</span></li>`).join('')}</ul>`}
        <div class="actions"><a class="btn" href="#/praticar?s=${id}&st=novas&n=20&go=1">20 inéditas</a><a class="btn" href="#/praticar?s=${id}&d=3&n=10&go=1">10 difíceis</a></div>
      </section>
    </div>`;
}
