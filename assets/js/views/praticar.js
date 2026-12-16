import { SUBJECTS, SUBJ, AREAS, loadIndex, DIFF } from '../data.js';
import { buildPractice, start } from '../session.js';
import { P } from '../store.js';
import { $, $$, fmt, toast } from '../ui.js';

export default async function (el, r) {
  const p = P(), idx = await loadIndex();
  const pre = r.q;
  const sel = {
    s: new Set((pre.get('s') || '').split(',').filter(Boolean)),
    y: new Set((pre.get('y') || '').split(',').filter(Boolean).map(Number)),
    st: new Set((pre.get('st') || '').split(',').filter(Boolean)),
    d: new Set((pre.get('d') || '').split(',').filter(Boolean).map(Number)),
    n: +(pre.get('n') || 20), t: pre.get('t') || '',
  };
  if (pre.get('go')) {
    const ids = await buildPractice({ subjects: [...sel.s], years: [...sel.y], status: [...sel.st], n: sel.n, diff: [...sel.d], topic: sel.t, order: pre.get('ord') === 'year' ? 'year' : 'random' });
    if (!ids.length) { toast('Nenhuma questão com esses filtros. Ajuste e tente de novo.'); pre.delete('go'); location.replace('#/praticar?' + pre); return; }
    const name = sel.s.size === 1 ? SUBJ[[...sel.s][0]].name : 'Treino misto';
    start({ ids, title: name + (sel.t ? ' · ' + sel.t : ''), back: '#/praticar?' + new URLSearchParams({ s: [...sel.s].join(',') }) });
    return;
  }
  el.dataset.title = 'Banco de questões';
  const subjChips = Object.entries(AREAS).map(([a, A]) => `<div style="margin-top:14px"><p class="meta" style="margin:0 0 8px">${A.name.toUpperCase()}</p><div class="chips">${SUBJECTS.filter(s => s.area === a).map(s => `<button class="chip" data-k="s" data-v="${s.id}" aria-pressed="${sel.s.has(s.id)}">${s.short} <span class="meta">${fmt(idx.subjects[s.id]?.n || 0)}</span></button>`).join('')}</div></div>`).join('');
  el.innerHTML = `
    <div class="head"><div><p class="meta">BANCO DE QUESTÕES</p><h1 class="h1" style="margin-top:6px">${fmt(idx.total)} questões <em>reais</em> do ENEM.</h1>
    <p class="lead">Provas de 2009 a 2023, com gabarito oficial do INEP. Monte o treino do jeito que precisar.</p></div></div>
    <div class="grid g2">
      <section class="card">
        <div class="between"><h2 class="h2">Matérias</h2><button class="btn ghost sm" id="clr">Limpar</button></div>
        <p class="muted" style="margin:4px 0 0;font-size:14px">Sem nenhuma marcada, o treino mistura todas.</p>
        ${subjChips}
      </section>
      <section class="card stack">
        <div><h2 class="h2">Filtros</h2></div>
        <div><p class="meta" style="margin:0 0 8px">SITUAÇÃO</p><div class="chips">
          ${[['novas', 'Nunca respondidas'], ['erradas', 'Que errei'], ['acertadas', 'Que acertei']].map(([v, t]) => `<button class="chip" data-k="st" data-v="${v}" aria-pressed="${sel.st.has(v)}">${t}</button>`).join('')}</div></div>
        <div><p class="meta" style="margin:0 0 8px">DIFICULDADE</p><div class="chips">
          ${[1, 2, 3].map(v => `<button class="chip" data-k="d" data-v="${v}" aria-pressed="${sel.d.has(v)}">${DIFF[v]}</button>`).join('')}</div></div>
        <div><p class="meta" style="margin:0 0 8px">ANO DA PROVA</p><div class="chips">
          ${idx.years.map(y => `<button class="chip" data-k="y" data-v="${y}" aria-pressed="${sel.y.has(y)}">${y}</button>`).join('')}</div></div>
        <div class="row wrap"><label class="field" style="flex:1">Quantidade<select id="n">${[5, 10, 20, 30, 45].map(v => `<option ${v === sel.n ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="field" style="flex:1">Ordem<select id="ord"><option value="random">Embaralhada</option><option value="year">Mais recentes primeiro</option></select></label></div>
        <button class="btn p" id="go">Começar treino</button>
        <p class="meta" id="hint"></p>
      </section>
    </div>`;
  $$('.chip', el).forEach(c => c.onclick = () => {
    const k = c.dataset.k, v = k === 'y' || k === 'd' ? +c.dataset.v : c.dataset.v;
    sel[k].has(v) ? sel[k].delete(v) : sel[k].add(v);
    c.setAttribute('aria-pressed', String(sel[k].has(v)));
  });
  $('#clr', el).onclick = () => { sel.s.clear(); $$('.chip[data-k=s]', el).forEach(c => c.setAttribute('aria-pressed', 'false')); };
  $('#go', el).onclick = async () => {
    const b = $('#go', el); b.disabled = true; b.textContent = 'Montando…';
    const ids = await buildPractice({ subjects: [...sel.s], years: [...sel.y], status: [...sel.st], diff: [...sel.d], n: +$('#n', el).value, order: $('#ord', el).value });
    if (!ids.length) { b.disabled = false; b.textContent = 'Começar treino'; $('#hint', el).textContent = 'Nenhuma questão com esses filtros.'; return; }
    start({ ids, title: sel.s.size === 1 ? SUBJ[[...sel.s][0]].name : 'Treino misto', back: '#/praticar' });
  };
}
