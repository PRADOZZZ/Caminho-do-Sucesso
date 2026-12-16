import { P } from '../store.js';
import { getQuestions, AREAS, SUBJ } from '../data.js';
import { body, explain, LET } from './qcard.js';
import { $, $$, fmt, pct } from '../ui.js';
import { esc } from '../md.js';

export default async function (el, r) {
  const p = P(), sim = p.sims.find(s => s.id === r.args[0]);
  if (!sim) { location.hash = '#/simulados'; return; }
  el.dataset.title = 'Resultado';
  const qs = await getQuestions(sim.items.map(i => i.q));
  const byId = Object.fromEntries(qs.map(q => [q.id, q]));
  const ok = sim.items.filter(i => i.ok).length;
  const areas = {};
  for (const it of sim.items) { const a = (areas[it.a] ||= { n: 0, ok: 0 }); a.n++; a.ok += it.ok; }
  const subj = {};
  for (const it of sim.items) { const s = (subj[it.s] ||= { n: 0, ok: 0 }); s.n++; s.ok += it.ok; }
  const scores = Object.values(sim.score || {});
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b) / scores.length) : null;
  el.innerHTML = `
    <div class="head"><div><p class="meta">RESULTADO · ${esc(sim.title.toUpperCase())}</p><h1 class="h1" style="margin-top:6px">${ok} de ${sim.items.length} <em>certas</em>.</h1>
    <p class="lead">Tempo: ${Math.round(sim.dur / 60)} de ${Math.round(sim.limit / 60)} minutos${sim.dur > sim.limit ? ' (passou do tempo)' : ''}.</p></div>
    ${avg ? `<div style="text-align:right"><div class="score">${avg}</div><p class="meta">${sim.score.geral ? 'nota geral estimada' : 'nota média estimada'} · meta ${p.goal}</p></div>` : ''}</div>
    <div class="grid ${Object.keys(areas).length > 2 ? 'g4' : 'g2'}">${Object.entries(areas).map(([a, v]) => `<div class="card"><p class="meta">${AREAS[a].name.toUpperCase()}</p>
      <div class="score" style="font-size:52px;margin:8px 0">${sim.score?.[a] ?? '–'}</div><p class="muted" style="margin:0;font-size:14px">${v.ok}/${v.n} acertos · ${pct(v.ok / v.n)}</p></div>`).join('')}</div>
    <p class="meta" style="margin:12px 0 0">Nota estimada com modelo de TRI (3 parâmetros) a partir da dificuldade de cada questão. A nota oficial do INEP usa parâmetros que não são públicos por questão; use como termômetro, não como nota final. Áreas com menos de 10 questões não recebem estimativa.</p>
    <section class="card" style="margin-top:22px"><h2 class="h2">Por matéria</h2>
      <div class="areas" style="margin-top:8px">${Object.entries(subj).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n).map(([s, v]) => `<div class="a" style="grid-template-columns:120px 1fr 80px"><span>${SUBJ[s]?.short}</span><span class="bar navy"><i style="transform:scaleX(${(v.ok / v.n).toFixed(3)})"></i></span><span class="n">${v.ok}/${v.n}</span></div>`).join('')}</div></section>
    <section class="card" style="margin-top:22px"><div class="between wrap"><h2 class="h2">Correção questão a questão</h2>
      <div class="chips"><button class="chip" data-f="all" aria-pressed="true">Todas</button><button class="chip" data-f="bad" aria-pressed="false">Erradas</button><button class="chip" data-f="blank" aria-pressed="false">Em branco</button></div></div>
      <div class="grid-nav" style="margin-top:14px" id="gn">${sim.items.map((it, i) => `<button class="${it.ok ? 'ok' : it.pick == null ? '' : 'bad'}" data-j="${i}" aria-label="Questão ${i + 1}">${i + 1}</button>`).join('')}</div>
      <div id="det" style="margin-top:20px"></div></section>`;
  const show = j => {
    const it = sim.items[j], q = byId[it.q];
    $('#det', el).innerHTML = `<div class="qwrap"><article>${body(q, { pick: it.pick, reveal: true })}</article><aside class="aside"><div class="card">${explain(q, it.pick)}</div></aside></div>`;
    $$('#gn button', el).forEach(b => b.classList.toggle('cur', +b.dataset.j === j));
  };
  $$('#gn button', el).forEach(b => b.onclick = () => show(+b.dataset.j));
  $$('[data-f]', el).forEach(c => c.onclick = () => {
    $$('[data-f]', el).forEach(x => x.setAttribute('aria-pressed', String(x === c)));
    const f = c.dataset.f;
    $$('#gn button', el).forEach(b => { const it = sim.items[+b.dataset.j]; b.hidden = f === 'bad' ? (it.ok || it.pick == null) : f === 'blank' ? it.pick != null : false; });
  });
  const first = sim.items.findIndex(i => !i.ok);
  show(first >= 0 ? first : 0);
}
