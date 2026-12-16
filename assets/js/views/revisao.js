import { dueList } from '../game.js';
import { P } from '../store.js';
import { start } from '../session.js';
import { fmt } from '../ui.js';

export default async function (el) {
  const p = P(), due = dueList(p);
  const total = Object.keys(p.srs).length;
  el.dataset.title = 'Revisão';
  const upcoming = {};
  for (const s of Object.values(p.srs)) upcoming[s.due] = (upcoming[s.due] || 0) + 1;
  const next = Object.entries(upcoming).filter(([d]) => d > new Date().toISOString().slice(0, 10)).sort().slice(0, 7);
  el.innerHTML = `
    <div class="head"><div><p class="meta">REVISÃO ESPAÇADA</p><h1 class="h1" style="margin-top:6px">${due.length ? `${fmt(due.length)} questões <em>voltaram</em>.` : 'Nada vencido <em>hoje</em>.'}</h1>
    <p class="lead">Toda questão que você responde volta depois de um intervalo: errou, volta amanhã; acertou, o intervalo cresce (1, 3, 7, 16, 35, 75 dias). É assim que o conteúdo fixa de verdade.</p></div></div>
    <div class="grid g2">
      <section class="card">
        <h2 class="h2">Revisar agora</h2>
        <p class="muted">${fmt(total)} questões no seu ciclo de revisão.</p>
        <div class="actions" style="max-width:460px">
          <button class="btn p" id="r20" ${due.length ? '' : 'disabled'}>Revisar ${fmt(Math.min(20, due.length))}</button>
          <button class="btn" id="rall" ${due.length > 20 ? '' : 'disabled'}>Revisar todas (${fmt(due.length)})</button>
        </div>
      </section>
      <section class="card"><h2 class="h2">Próximos dias</h2>
        ${next.length ? `<table class="table"><tbody>${next.map(([d, n]) => `<tr><td>${d.split('-').reverse().join('/')}</td><td class="n">${n}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Responda questões para montar seu ciclo.</p>'}
      </section>
    </div>`;
  const go = n => start({ ids: due.sort(() => Math.random() - .5).slice(0, n), title: 'Revisão', mode: 'revisao', back: '#/revisao' });
  el.querySelector('#r20').onclick = () => go(20);
  el.querySelector('#rall').onclick = () => go(due.length);
}
