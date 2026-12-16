// Componente de questão: texto-base, enunciado, alternativas e comentário
import { render, text, img, esc } from '../md.js';
import { SUBJ, DIFF } from '../data.js';

export const LET = ['A', 'B', 'C', 'D', 'E'];

export function tags(q) {
  const s = SUBJ[q.s];
  return `<div class="qtags">
    ${q.id.startsWith('e') ? `<span class="tag">ENEM ${q.y} · Questão ${q.n}</span>` : `<span class="tag">Questão original</span>`}
    <span class="tag">${s ? s.short : ''}</span>
    ${q.t ? `<span class="tag">${esc(q.t)}</span>` : ''}
    ${q.d ? `<span class="tag">${DIFF[q.d]}</span>` : ''}
    ${q.id.startsWith('e') ? '<span class="meta">· fonte: INEP/MEC</span>' : ''}
  </div>`;
}

export function body(q, { pick = null, reveal = false, locked = false } = {}) {
  const alts = q.alts.map((a, i) => {
    let cls = '';
    if (reveal) { if (i === q.ans) cls = 'ok'; else if (i === pick) cls = 'bad'; }
    return `<button class="alt ${cls}" data-i="${i}" aria-pressed="${!reveal && pick === i}" ${reveal || locked ? 'disabled' : ''} aria-label="Alternativa ${LET[i]}">
      <span class="L">${LET[i]}</span><span>${a.img ? img(a.img, 'Alternativa ' + LET[i]) : ''}${text(a.t)}</span></button>`;
  }).join('');
  return `${tags(q)}
    ${q.ctx ? `<div class="qtext">${render(q.ctx)}</div>` : ''}
    <p class="qstem">${text(q.stem)}</p>
    <div class="alts" role="group" aria-label="Alternativas">${alts}</div>`;
}

export function explain(q, pick) {
  const ok = pick === q.ans;
  const head = pick == null ? `<p class="meta">Gabarito: ${LET[q.ans]}</p>`
    : `<p class="meta" style="color:var(--${ok ? 'ok' : 'bad'})">${ok ? 'Você acertou' : `Você marcou ${LET[pick]}`} · gabarito ${LET[q.ans]}</p>`;
  if (q.exp) {
    return `${head}<h3 class="h2" style="margin-top:6px">Por que é a ${LET[q.ans]}</h3>
      <p class="why">${text(q.exp)}</p>
      ${q.trap && !ok ? `<p class="trap">${text(q.trap)}</p>` : q.trap ? `<p class="trap">${text(q.trap)}</p>` : ''}`;
  }
  return `${head}<h3 class="h2" style="margin-top:6px">Gabarito oficial: ${LET[q.ans]}</h3>
    <p class="trap" style="border:0;padding:0;margin-top:8px">O comentário desta questão está sendo escrito. Enquanto isso, releia o texto-base e procure no enunciado a palavra que decide a resposta.</p>`;
}
