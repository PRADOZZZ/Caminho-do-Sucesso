import { getSession, setSession, getQuestions } from '../session.js';
import { answer } from '../game.js';
import { P } from '../store.js';
import { body, explain, LET } from './qcard.js';
import { $, $$, fmt, pct } from '../ui.js';
import { refreshNav } from '../app.js';
import { esc } from '../md.js';
import { SUBJ } from '../data.js';

export default async function (el) {
  const S = getSession();
  if (!S || !S.ids?.length) { location.hash = '#/praticar'; return; }
  el.dataset.title = S.title || 'Treino';
  el.innerHTML = '<p class="meta">Carregando questões…</p>';
  const qs = await getQuestions(S.ids);
  const byId = Object.fromEntries(qs.map(q => [q.id, q]));
  let pick = null;

  const dots = () => S.ids.map((id, i) => {
    const r = S.res[id];
    return `<i class="${r ? (r.ok ? 'ok' : 'bad') : i === S.i ? 'cur' : ''}"></i>`;
  }).join('');

  function draw() {
    if (S.i >= S.ids.length) return summary();
    const q = byId[S.ids[S.i]];
    if (!q) { S.i++; return draw(); }
    const r = S.res[q.id];
    pick = r ? r.pick : null;
    el.innerHTML = `
      <div class="qhead"><div class="dots" aria-hidden="true">${dots()}</div>
      <p class="meta">${esc(S.title || 'Treino')} · ${S.i + 1} de ${S.ids.length}</p></div>
      <div class="qwrap"><article id="q">${body(q, { pick, reveal: !!r })}</article>
      <aside class="aside"><div class="card" id="qside">${r ? feedback(q, r) : pending()}</div></aside></div>`;
    bind(q);
  }
  const pending = () => `<p class="meta">Escolha uma alternativa</p>
    <p class="muted" style="font-size:15px;margin:8px 0 0">Atalhos: teclas <span class="mono">A–E</span> para marcar e <span class="mono">Enter</span> para responder.</p>
    <div class="actions"><button class="btn" id="skip">Pular</button><button class="btn p" id="go" disabled>Responder</button></div>`;
  const feedback = (q, r) => `${explain(q, r.pick)}
    <div class="xpline">${r.ok ? 'Acerto registrado' : 'Essa questão volta na sua revisão'} <b>+${r.xp} XP</b></div>
    <div class="actions"><a class="btn" href="#/praticar?s=${q.s}&n=10&go=1" id="more">Mais de ${esc(SUBJ[q.s]?.short || '')}</a>
    <button class="btn p" id="next">${S.i + 1 < S.ids.length ? 'Próxima' : 'Ver resultado'}</button></div>`;

  function bind(q) {
    $$('.alt', el).forEach(b => b.onclick = () => select(+b.dataset.i));
    $('#go', el)?.addEventListener('click', confirm);
    $('#skip', el)?.addEventListener('click', () => { S.ids.push(S.ids.splice(S.i, 1)[0]); setSession(S); draw(); });
    $('#next', el)?.addEventListener('click', next);
    $('#more', el)?.addEventListener('click', e => { if (S.i + 1 < S.ids.length) { e.preventDefault(); next(); } });
    function select(i) {
      if (S.res[q.id]) return;
      pick = i;
      $$('.alt', el).forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.i === i)));
      const g = $('#go', el); if (g) g.disabled = false;
    }
    bind.select = select;
  }
  function confirm() {
    const q = byId[S.ids[S.i]];
    if (pick == null || S.res[q.id]) return;
    const r = answer(q, pick, S.mode === 'revisao' ? 'revisao' : 'treino');
    S.res[q.id] = { pick, ok: r.ok, xp: r.xp };
    setSession(S); refreshNav();
    $$('.alt', el).forEach(b => {
      const i = +b.dataset.i; b.disabled = true; b.setAttribute('aria-pressed', 'false');
      if (i === q.ans) b.classList.add('ok'); else if (i === pick) b.classList.add('bad');
    });
    $('#qside', el).innerHTML = feedback(q, S.res[q.id]);
    $('.dots', el).innerHTML = dots();
    bind(q);
    if (matchMedia('(max-width:1100px)').matches) $('#qside', el).scrollIntoView?.call($('#qside', el), { block: 'nearest', behavior: 'smooth' });
  }
  function next() { S.i++; setSession(S); draw(); window.scrollTo({ top: 0 }); }

  function summary() {
    const rs = Object.values(S.res), ok = rs.filter(r => r.ok).length, xp = rs.reduce((a, r) => a + r.xp, 0);
    const wrong = S.ids.filter(id => S.res[id] && !S.res[id].ok);
    el.innerHTML = `<div class="head"><div><p class="meta">FIM DO TREINO</p><h1 class="h1" style="margin-top:6px">${ok} de ${rs.length} <em>certas</em>.</h1></div></div>
      <div class="grid g3">
        <div class="card stat"><b>${rs.length ? pct(ok / rs.length) : '–'}</b><span>aproveitamento</span></div>
        <div class="card stat"><b>+${fmt(xp)}</b><span>XP ganhos</span></div>
        <div class="card stat"><b>${Math.round((Date.now() - S.t0) / 60000)} min</b><span>de estudo</span></div>
      </div>
      <section class="card" style="margin-top:22px"><h2 class="h2">Revise o que errou</h2>
      ${wrong.length ? `<table class="table" style="margin-top:10px"><tbody>${wrong.map(id => { const q = byId[id]; return `<tr><td>${q.id.startsWith('e') ? `ENEM ${q.y} · Q${q.n}` : 'Original'}</td><td class="muted">${esc(q.stem.slice(0, 90))}…</td><td class="n">marcou ${LET[S.res[id].pick]} · era ${LET[q.ans]}</td></tr>`; }).join('')}</tbody></table>` : '<p class="muted">Nenhum erro. Hora de aumentar a dificuldade.</p>'}
      <div class="actions" style="max-width:520px"><a class="btn" href="${S.back || '#/praticar'}">Novo treino</a><a class="btn p" href="#/">Voltar ao painel</a></div></section>`;
  }

  const key = e => {
    if (e.target.closest('input,textarea,select')) return;
    const k = e.key.toUpperCase(), i = LET.indexOf(k);
    if (i >= 0 && bind.select) bind.select(i);
    else if (e.key === 'Enter') { const n = $('#next', el), g = $('#go', el); if (n) n.click(); else if (g && !g.disabled) g.click(); }
  };
  addEventListener('keydown', key);
  draw();
  return () => removeEventListener('keydown', key);
}
