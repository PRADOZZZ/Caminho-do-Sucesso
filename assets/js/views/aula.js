import { SUBJ } from '../data.js';
import { P, save } from '../store.js';
import { addXP } from '../game.js';
import { render, esc } from '../md.js';

export default async function (el, r) {
  const [sid, lid] = r.args;
  const s = SUBJ[sid];
  const trail = await fetch(`data/trilhas/${sid}.json`).then(x => x.json());
  const i = trail.lessons.findIndex(l => l.id === lid), L = trail.lessons[i];
  if (!L) { location.hash = '#/materia/' + sid; return; }
  const p = P(); p.lessons ||= {};
  el.dataset.title = L.title;
  const nx = trail.lessons[i + 1];
  el.innerHTML = `<article style="max-width:760px;margin:0 auto">
    <p class="meta"><a href="#/materia/${sid}">${s.name.toUpperCase()}</a> · AULA ${i + 1} DE ${trail.lessons.length} · ${L.min || 10} MIN</p>
    <h1 class="h1" style="margin:8px 0 18px">${esc(L.title)}</h1>
    <div class="qtext lesson">${render(L.body)}</div>
    <div class="actions"><button class="btn" id="done">${p.lessons[sid + '/' + lid] ? 'Aula concluída' : 'Marcar como estudada (+20 XP)'}</button>
    ${L.t ? `<a class="btn p" href="#/praticar?s=${sid}&t=${encodeURIComponent(L.t)}&n=10&go=1">Praticar ${esc(L.t)}</a>` : `<a class="btn p" href="#/praticar?s=${sid}&n=10&go=1">Praticar ${s.short}</a>`}</div>
    ${nx ? `<p style="margin-top:28px"><a class="btn ghost" href="#/aula/${sid}/${nx.id}">Próxima aula: ${esc(nx.title)} →</a></p>` : ''}
  </article>`;
  el.querySelector('#done').onclick = e => {
    if (p.lessons[sid + '/' + lid]) return;
    p.lessons[sid + '/' + lid] = Date.now(); save(); addXP(20, 'Aula estudada');
    e.target.textContent = 'Aula concluída';
  };
}
