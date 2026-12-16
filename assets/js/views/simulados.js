import { loadIndex, loadExam, loadSubjects, SUBJECTS, AREAS, SUBJ } from '../data.js';
import { P } from '../store.js';
import { $, $$, fmt, shuffle, modal } from '../ui.js';
import { esc } from '../md.js';

export const PKEY = 'cds:prova';
export const current = () => { try { return JSON.parse(localStorage.getItem(PKEY)); } catch (_) { return null; } };

function areasOf(qs) { return [...new Set(qs.map(q => q.area || SUBJ[q.s].area))]; }

// Prova oficial: um dia completo do ENEM de um ano
export async function officialDay(year, d) {
  const p = P();
  let qs = await loadExam(year, d);
  qs = qs.filter(q => !SUBJ[q.s]?.foreign || q.s === p.lang);
  const areas = areasOf(qs);
  const hasLing = areas.includes('linguagens');
  const min = hasLing ? 330 : (year <= 2016 ? 270 : 300);
  const names = areas.map(a => AREAS[a].name).join(' + ');
  return { kind: 'oficial', title: `ENEM ${year} · ${d}º dia`, sub: names + (hasLing ? ' (redação à parte)' : ''), ids: qs.map(q => q.id), min };
}

async function sample(subjects, n) {
  const p = P();
  const ids = subjects.filter(s => !SUBJ[s].foreign || s === p.lang);
  const all = await loadSubjects(ids);
  // prioriza questões ainda não respondidas
  const fresh = shuffle(all.filter(q => !p.ans[q.id])), seen = shuffle(all.filter(q => p.ans[q.id]));
  return [...fresh, ...seen].slice(0, n);
}
export async function areaSim(area, n, min) {
  const subs = SUBJECTS.filter(s => s.area === area).map(s => s.id);
  let qs = await sample(subs, n);
  if (area === 'linguagens') {
    // 5 de língua estrangeira, como na prova
    const p = P();
    const f = qs.filter(q => q.s === p.lang).slice(0, Math.round(n / 9));
    const rest = qs.filter(q => q.s !== p.lang).slice(0, n - f.length);
    qs = [...f, ...rest];
  }
  qs.sort((a, b) => a.s.localeCompare(b.s));
  return { kind: n >= 45 ? 'area' : 'mini', title: `${n >= 45 ? 'Simulado' : 'Mini-simulado'} de ${AREAS[area].name}`, sub: `${n} questões · ${min} min`, ids: qs.map(q => q.id), min };
}
export async function mixedMini() {
  const per = { linguagens: 4, humanas: 4, natureza: 4, matematica: 3 };
  const out = [];
  for (const [a, n] of Object.entries(per)) out.push(...(await sample(SUBJECTS.filter(s => s.area === a).map(s => s.id), n)));
  return { kind: 'mini', title: 'Mini-simulado misto', sub: '15 questões · 40 min', ids: out.map(q => q.id), min: 40 };
}

export function begin(cfg) {
  const st = { ...cfg, id: 'sim' + Date.now().toString(36), picks: {}, flags: [], i: 0, start: Date.now() };
  localStorage.setItem(PKEY, JSON.stringify(st));
  location.hash = '#/prova';
}

export default async function (el) {
  const p = P(), idx = await loadIndex();
  const cur = current();
  el.dataset.title = 'Simulados';
  const hist = [...p.sims].reverse().slice(0, 12);
  el.innerHTML = `
    <div class="head"><div><p class="meta">SIMULADOS</p><h1 class="h1" style="margin-top:6px">Treine como no <em>dia da prova</em>.</h1>
    <p class="lead">Cronômetro, folha de respostas e nota estimada na escala do ENEM. Você só vê o gabarito no final, como na prova real.</p></div></div>
    ${cur ? `<section class="card between wrap" style="margin-bottom:22px;border-color:var(--accent)"><div><h2 class="h2">Simulado em andamento</h2><p class="muted" style="margin:4px 0 0">${esc(cur.title)} · ${Object.keys(cur.picks).length}/${cur.ids.length} respondidas</p></div><a class="btn p" href="#/prova">Continuar</a></section>` : ''}
    <div class="grid g3">
      <section class="card stack">
        <div><h2 class="h2">Prova oficial completa</h2><p class="muted" style="margin:6px 0 0;font-size:15px">Um dia inteiro de ENEM, na ordem original: 90 questões, 5h a 5h30.</p></div>
        <div class="row wrap"><label class="field" style="flex:1">Ano<select id="oy">${idx.years.map(y => `<option>${y}</option>`).join('')}</select></label>
        <label class="field" style="flex:1">Dia<select id="od"><option value="1">1º dia</option><option value="2">2º dia</option></select></label></div>
        <p class="meta" id="odesc"></p>
        <button class="btn d" id="ogo">Começar prova</button>
      </section>
      <section class="card stack">
        <div><h2 class="h2">Simulado por área</h2><p class="muted" style="margin:6px 0 0;font-size:15px">45 questões de vários anos, priorizando as que você ainda não fez. 2h15.</p></div>
        <label class="field">Área<select id="aa">${Object.entries(AREAS).map(([k, a]) => `<option value="${k}">${a.name}</option>`).join('')}</select></label>
        <button class="btn d" id="ago">Começar simulado</button>
      </section>
      <section class="card stack">
        <div><h2 class="h2">Mini-simulado</h2><p class="muted" style="margin:6px 0 0;font-size:15px">15 questões em 40 minutos. Ótimo para o dia a dia.</p></div>
        <label class="field">Conteúdo<select id="ma"><option value="misto">Misto (todas as áreas)</option>${Object.entries(AREAS).map(([k, a]) => `<option value="${k}">${a.name}</option>`).join('')}</select></label>
        <button class="btn p" id="mgo">Começar mini</button>
      </section>
    </div>
    <section class="card" style="margin-top:22px"><h2 class="h2">Seus simulados</h2>
      ${hist.length ? `<table class="table" style="margin-top:8px"><thead><tr><th>Data</th><th>Simulado</th><th>Acertos</th><th>Nota estimada</th><th></th></tr></thead><tbody>
      ${hist.map(s => { const ok = s.items.filter(i => i.ok).length; const sc = Object.entries(s.score || {}).map(([a, v]) => `${AREAS[a]?.name || 'Geral'} ${v}`).join(' · '); return `<tr><td class="mono">${new Date(s.date).toLocaleDateString('pt-BR')}</td><td>${esc(s.title)}</td><td class="n">${ok}/${s.items.length}</td><td class="mono" style="font-size:13px">${sc || '–'}</td><td><a class="btn ghost sm" href="#/resultado/${s.id}">Ver</a></td></tr>`; }).join('')}
      </tbody></table>` : '<p class="muted">Você ainda não fez nenhum simulado. Comece pelo mini: leva 40 minutos.</p>'}
    </section>`;
  const desc = () => {
    const y = +$('#oy', el).value, d = $('#od', el).value;
    const lbl = y >= 2017 ? ['Linguagens + Humanas', 'Natureza + Matemática'] : y === 2009 ? ['Natureza + Humanas', 'Linguagens + Matemática'] : ['Humanas + Natureza', 'Linguagens + Matemática'];
    $('#odesc', el).textContent = `${lbl[+d - 1]} · 90 questões`;
  };
  $('#oy', el).onchange = desc; $('#od', el).onchange = desc; desc();
  const guard = async (fn, btn) => {
    if (cur && !(await confirmReplace())) return;
    btn.disabled = true; btn.textContent = 'Preparando…';
    begin(await fn());
  };
  $('#ogo', el).onclick = e => guard(() => officialDay(+$('#oy', el).value, +$('#od', el).value), e.target);
  $('#ago', el).onclick = e => guard(() => areaSim($('#aa', el).value, 45, 135), e.target);
  $('#mgo', el).onclick = e => guard(() => $('#ma', el).value === 'misto' ? mixedMini() : areaSim($('#ma', el).value, 15, 40), e.target);
}

function confirmReplace() {
  return new Promise(res => {
    const m = modal(`<h2 class="h2">Começar outro simulado?</h2><p class="muted">O simulado em andamento será descartado.</p><div class="actions"><button class="btn" data-close>Cancelar</button><button class="btn p" id="ok">Descartar e começar</button></div>`, { onClose: () => res(false) });
    m.el.querySelector('#ok').onclick = () => { m.el.onclose = null; m.close(); res(true); };
  });
}
