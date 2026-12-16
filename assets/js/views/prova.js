import { getQuestions, SUBJ, AREAS } from '../data.js';
import { P, save } from '../store.js';
import { answer, addXP, checkAchievements } from '../game.js';
import { estimate } from '../score.js';
import { body, LET } from './qcard.js';
import { $, $$, modal } from '../ui.js';
import { PKEY, current } from './simulados.js';
import { esc } from '../md.js';
import { refreshNav } from '../app.js';

const persist = st => localStorage.setItem(PKEY, JSON.stringify(st));
const mmss = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0'); };

export default async function (el) {
  const st = current();
  if (!st) { location.hash = '#/simulados'; return; }
  el.dataset.title = st.title;
  el.innerHTML = '<p class="meta">Carregando prova…</p>';
  const qs = await getQuestions(st.ids);
  const byId = Object.fromEntries(qs.map(q => [q.id, q]));
  let timer;

  function draw() {
    const q = byId[st.ids[st.i]];
    const pick = st.picks[q.id] ?? null;
    el.innerHTML = `
      <div class="qhead"><div><p class="meta">${esc(st.title.toUpperCase())}</p><p class="h3" style="margin:2px 0 0">Questão ${st.i + 1} de ${st.ids.length}</p></div>
        <div class="row"><span class="timer" id="tm" aria-live="off"></span><button class="btn sm" id="fin">Entregar prova</button></div></div>
      <div class="qwrap"><article>${body(q, { pick })}
        <div class="actions" style="max-width:560px"><button class="btn" id="prev" ${st.i ? '' : 'disabled'}>Anterior</button>
        <button class="btn" id="flag" aria-pressed="${st.flags.includes(q.id)}">${st.flags.includes(q.id) ? 'Desmarcar revisão' : 'Marcar para revisar'}</button>
        <button class="btn p" id="next">${st.i + 1 < st.ids.length ? 'Próxima' : 'Revisar e entregar'}</button></div></article>
      <aside class="aside"><div class="card"><div class="between"><h2 class="h2">Folha de respostas</h2><span class="meta">${Object.keys(st.picks).length}/${st.ids.length}</span></div>
        <div class="grid-nav" style="margin-top:12px">${st.ids.map((id, i) => `<button class="${st.picks[id] != null ? 'ans' : ''} ${st.flags.includes(id) ? 'flag' : ''} ${i === st.i ? 'cur' : ''}" data-j="${i}" aria-label="Questão ${i + 1}${st.picks[id] != null ? ', respondida ' + LET[st.picks[id]] : ''}">${i + 1}</button>`).join('')}</div>
        <p class="meta" style="margin-top:12px">Faixa âmbar: marcada para revisar.</p></div></aside></div>`;
    $$('.alt', el).forEach(b => b.onclick = () => { const i = +b.dataset.i; st.picks[q.id] === i ? delete st.picks[q.id] : (st.picks[q.id] = i); persist(st); draw(); });
    $('#prev', el).onclick = () => go(st.i - 1);
    $('#next', el).onclick = () => st.i + 1 < st.ids.length ? go(st.i + 1) : finish();
    $('#flag', el).onclick = () => { const k = st.flags.indexOf(q.id); k >= 0 ? st.flags.splice(k, 1) : st.flags.push(q.id); persist(st); draw(); };
    $$('.grid-nav button', el).forEach(b => b.onclick = () => go(+b.dataset.j));
    $('#fin', el).onclick = finish;
    tick();
  }
  function go(i) { st.i = Math.max(0, Math.min(st.ids.length - 1, i)); persist(st); draw(); window.scrollTo({ top: 0 }); }
  function tick() {
    const left = st.min * 60 - (Date.now() - st.start) / 1000;
    const t = $('#tm', el); if (!t) return;
    t.textContent = left > 0 ? mmss(left) : 'Tempo esgotado';
    t.classList.toggle('low', left < 600);
    if (left <= 0 && !st.over) { st.over = true; persist(st); modal(`<h2 class="h2">O tempo acabou</h2><p class="muted">Na prova real, você entregaria agora. Pode entregar ou continuar fora do tempo (fica registrado).</p><div class="actions"><button class="btn" data-close>Continuar</button><button class="btn p" id="end">Entregar</button></div>`).el.querySelector('#end').onclick = () => { document.querySelector('#dlg').close(); grade(); }; }
  }
  function finish() {
    const blank = st.ids.length - Object.keys(st.picks).length;
    const m = modal(`<h2 class="h2">Entregar a prova?</h2><p class="muted">${blank ? `Você deixou <strong>${blank}</strong> em branco. No ENEM não há desconto por erro: vale chutar.` : 'Todas as questões estão respondidas.'}${st.flags.length ? ` Há ${st.flags.length} marcada(s) para revisar.` : ''}</p>
      <div class="actions"><button class="btn" data-close>Voltar à prova</button><button class="btn p" id="ok">Entregar</button></div>`);
    m.el.querySelector('#ok').onclick = () => { m.close(); grade(); };
  }
  function grade() {
    const p = P();
    const items = st.ids.map(id => { const q = byId[id], pk = st.picks[id]; return { q: id, s: q.s, a: q.area || SUBJ[q.s].area, d: q.d || 2, pick: pk ?? null, ok: pk === q.ans }; });
    for (const it of items) if (it.pick != null) answer(byId[it.q], it.pick, 'simulado');
    const byArea = {};
    for (const it of items) (byArea[it.a] ||= []).push(it);
    const score = {};
    for (const [a, list] of Object.entries(byArea)) if (list.length >= 10) score[a] = estimate(list);
    if (!Object.keys(score).length && items.length >= 10) score.geral = estimate(items);
    const dur = Math.round((Date.now() - st.start) / 1000);
    const sim = { id: st.id, kind: st.kind, title: st.title, date: Date.now(), dur, limit: st.min * 60, items: items.map(({ q, s, a, d, pick, ok }) => ({ q, s, a, d, pick, ok })), score };
    p.sims.push(sim);
    const ok = items.filter(i => i.ok).length;
    addXP(30 + Math.round(ok * 1.5), 'Simulado concluído');
    checkAchievements(); save(true);
    localStorage.removeItem(PKEY);
    refreshNav();
    location.hash = '#/resultado/' + st.id;
  }
  timer = setInterval(tick, 1000);
  draw();
  return () => clearInterval(timer);
}
