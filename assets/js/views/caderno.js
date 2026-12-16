import { P, save } from '../store.js';
import { getQuestions, start } from '../session.js';
import { SUBJ } from '../data.js';
import { LET } from './qcard.js';
import { esc } from '../md.js';
import { fmt } from '../ui.js';

export default async function (el) {
  const p = P();
  el.dataset.title = 'Caderno de erros';
  const qs = (await getQuestions(p.note.slice(-300))).reverse();
  const still = qs.filter(q => !p.ans[q.id]?.[0]);
  el.innerHTML = `
    <div class="head"><div><p class="meta">CADERNO DE ERROS</p><h1 class="h1" style="margin-top:6px">${fmt(still.length)} questões para <em>refazer</em>.</h1>
    <p class="lead">Toda questão que você erra entra aqui. Quando você acerta na nova tentativa, ela sai da lista.</p></div>
    <button class="btn p" id="redo" ${still.length ? '' : 'disabled'}>Refazer ${fmt(Math.min(20, still.length))}</button></div>
    <section class="card">${still.length ? `<table class="table"><thead><tr><th>Questão</th><th>Matéria</th><th>Enunciado</th><th>Você marcou</th></tr></thead><tbody>
      ${still.map(q => `<tr><td class="mono" style="white-space:nowrap">${q.id.startsWith('e') ? `ENEM ${q.y} · Q${q.n}` : 'Original'}</td><td>${SUBJ[q.s]?.short || ''}</td><td class="muted">${esc(q.stem.slice(0, 110))}${q.stem.length > 110 ? '…' : ''}</td><td class="n">${LET[p.ans[q.id]?.[1]] ?? '–'}</td></tr>`).join('')}
    </tbody></table>` : '<div class="empty">Seu caderno está limpo.</div>'}</section>`;
  el.querySelector('#redo').onclick = () => start({ ids: still.slice(0, 20).map(q => q.id), title: 'Caderno de erros', mode: 'revisao', back: '#/caderno' });
  // limpa do caderno o que já foi acertado
  const keep = p.note.filter(id => !p.ans[id]?.[0]);
  if (keep.length !== p.note.length) { p.note = keep; save(); }
}
