import { P, today } from '../store.js';
import { SUBJECTS, AREAS } from '../data.js';
import { subjectStats, totals, levelOf } from '../game.js';
import { fmt, pct } from '../ui.js';
import { esc } from '../md.js';

export default async function (el) {
  const p = P(), st = subjectStats(p), T = totals(p);
  el.dataset.title = 'Desempenho';
  const days = [];
  for (let i = 29; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = today(d); days.push([k, p.days[k] || { q: 0, ok: 0 }]); }
  const max = Math.max(10, ...days.map(d => d[1].q));
  const W = 600, H = 140, bw = W / days.length;
  const bars = days.map(([k, d], i) => {
    const h = (d.q / max) * (H - 20), ho = (d.ok / max) * (H - 20);
    return `<g><title>${k.split('-').reverse().join('/')}: ${d.q} questões, ${d.ok} certas</title>
      <rect x="${i * bw + 2}" y="${H - h}" width="${bw - 4}" height="${h}" rx="2" fill="var(--track)"/>
      <rect x="${i * bw + 2}" y="${H - ho}" width="${bw - 4}" height="${ho}" rx="2" fill="var(--navy)"/></g>`;
  }).join('');
  const sims = p.sims.filter(s => Object.keys(s.score || {}).length).slice(-12);
  const line = area => {
    const pts = sims.map((s, i) => [i, s.score[area]]).filter(x => x[1]);
    if (pts.length < 2) return '';
    const X = i => 20 + i * (560 / Math.max(1, sims.length - 1)), Y = v => 150 - ((v - 300) / 600) * 140;
    return `<polyline fill="none" stroke-width="2" points="${pts.map(([i, v]) => `${X(i)},${Y(v)}`).join(' ')}" data-a="${area}"/>` + pts.map(([i, v]) => `<circle cx="${X(i)}" cy="${Y(v)}" r="3"><title>${AREAS[area].name}: ${v}</title></circle>`).join('');
  };
  const COL = { linguagens: 'var(--navy)', humanas: 'var(--accent)', natureza: 'var(--ok)', matematica: 'var(--fg)' };
  el.innerHTML = `
    <div class="head"><div><p class="meta">DESEMPENHO E NOTAS</p><h1 class="h1" style="margin-top:6px">${fmt(T.n)} questões, <em>${T.n ? pct(T.pct) : '0%'}</em> de acertos.</h1></div></div>
    <div class="grid g4">
      <div class="card stat"><b>${levelOf(p.xp).level}</b><span>nível · ${fmt(p.xp)} XP</span></div>
      <div class="card stat"><b>${fmt(p.sims.length)}</b><span>simulados feitos</span></div>
      <div class="card stat"><b>${fmt(p.streakBest || 0)}</b><span>maior sequência (dias)</span></div>
      <div class="card stat"><b>${fmt(p.runBest || 0)}</b><span>acertos seguidos (recorde)</span></div>
    </div>
    <section class="card" style="margin-top:22px"><div class="between"><h2 class="h2">Últimos 30 dias</h2><span class="meta">cinza: feitas · azul: certas</span></div>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;margin-top:12px" role="img" aria-label="Questões por dia nos últimos 30 dias">${bars}</svg></section>
    <section class="card" style="margin-top:22px"><div class="between wrap"><h2 class="h2">Evolução da nota estimada</h2>
      <span class="row wrap" style="gap:14px">${Object.entries(AREAS).map(([a, A]) => `<span class="meta row" style="gap:6px"><i style="width:12px;height:3px;background:${COL[a]};display:inline-block"></i>${A.name}</span>`).join('')}</span></div>
      ${sims.length >= 2 ? `<svg viewBox="0 0 600 160" style="width:100%;height:auto;margin-top:12px" role="img" aria-label="Evolução das notas nos simulados">
        ${[300, 500, 700, 900].map(v => `<line x1="20" x2="580" y1="${150 - ((v - 300) / 600) * 140}" y2="${150 - ((v - 300) / 600) * 140}" stroke="var(--border)"/><text x="0" y="${154 - ((v - 300) / 600) * 140}" font-size="10" fill="var(--muted)" font-family="var(--fm)">${v}</text>`).join('')}
        ${Object.keys(AREAS).map(a => `<g stroke="${COL[a]}" fill="${COL[a]}">${line(a)}</g>`).join('')}</svg>`
      : '<p class="muted">Faça pelo menos dois simulados para ver sua evolução.</p>'}</section>
    <section class="card" style="margin-top:22px"><h2 class="h2">Por matéria</h2>
      <table class="table" style="margin-top:8px"><thead><tr><th>Matéria</th><th>Área</th><th style="text-align:right">Feitas</th><th style="text-align:right">Certas</th><th style="text-align:right">Aproveitamento</th></tr></thead><tbody>
      ${SUBJECTS.map(s => { const x = st[s.id]; return `<tr><td><a href="#/materia/${s.id}">${s.name}</a></td><td class="muted">${AREAS[s.area].name}</td><td class="n">${fmt(x.n)}</td><td class="n">${fmt(x.ok)}</td><td class="n">${x.n ? pct(x.ok / x.n) : '–'}</td></tr>`; }).join('')}
      </tbody></table></section>`;
}
