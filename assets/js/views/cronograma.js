import { SUBJECTS, SUBJ, AREAS } from '../data.js';
import { subjectStats, dueList } from '../game.js';
import { P, save, today } from '../store.js';
import { $, $$, fmt } from '../ui.js';
import { esc } from '../md.js';

// Peso de cada matéria na semana, proporcional ao número de questões dela no ENEM
const PESO = { matematica: 9, biologia: 3, quimica: 3, fisica: 3, historia: 3, geografia: 3, filosofia: 1.5, sociologia: 1.5, portugues: 4, literatura: 1.5, artes: 1, edfisica: 0.7, lingua: 1 };
const NOMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const CURTO = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const BLOCO = 30; // minutos por bloco de matéria

function semana(ref = new Date()) {
  const d = new Date(ref); d.setHours(12, 0, 0, 0);
  const seg = new Date(d); seg.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return [...Array(7)].map((_, i) => { const x = new Date(seg); x.setDate(seg.getDate() + i); return x; });
}

// sorteio estável dentro da semana: o plano não muda a cada vez que a página abre
function rng(seed) { let s = seed >>> 0; return () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 >>> 0) % 1e6) / 1e6; }

async function proximasAulas(ids, p) {
  const out = {};
  await Promise.all(ids.map(async id => {
    try {
      const t = await fetch(`data/trilhas/${id}.json`).then(r => r.json());
      out[id] = t.lessons.filter(l => !p.lessons?.[id + '/' + l.id]);
    } catch (_) { out[id] = []; }
  }));
  return out;
}

export async function montar(p, dias = semana()) {
  const cfg = p.crono;
  const st = subjectStats(p);
  const pool = SUBJECTS.filter(s => !s.foreign || s.id === p.lang);
  // matérias com menos acerto ganham peso extra
  const peso = s => {
    let w = PESO[s.foreign ? 'lingua' : s.id];
    const x = st[s.id];
    if (x.n >= 8) { const r = x.ok / x.n; if (r < .5) w *= 1.6; else if (r < .65) w *= 1.25; }
    return w;
  };
  const estudo = dias.filter(d => cfg.days.includes(d.getDay()));
  const porDia = Math.max(1, Math.floor((cfg.min - (cfg.min >= 90 ? 15 : 0)) / BLOCO));
  const total = estudo.length * porDia;
  // distribui os blocos pelo peso (maior resto), sem repetir matéria no mesmo dia quando dá
  const soma = pool.reduce((k, s) => k + peso(s), 0);
  const cota = pool.map(s => ({ s, q: total * peso(s) / soma }));
  cota.forEach(c => { c.n = Math.floor(c.q); c.r = c.q - c.n; });
  let falta = total - cota.reduce((k, c) => k + c.n, 0);
  [...cota].sort((a, b) => b.r - a.r).slice(0, falta).forEach(c => c.n++);
  const rand = rng(+today(dias[0]).replace(/-/g, ''));
  const fila = cota.flatMap(c => Array(c.n).fill(c.s.id)).sort(() => rand() - .5);
  const aulas = await proximasAulas([...new Set(fila)], p);
  const usadas = {};
  const ultimo = estudo[estudo.length - 1], penultimo = estudo[estudo.length - 2] || ultimo;
  const due = dueList(p).length;
  return dias.map(d => {
    const key = today(d), blocos = [];
    if (!cfg.days.includes(d.getDay())) return { d, key, folga: true, blocos };
    const hoje = [];
    for (let i = 0; i < porDia && fila.length; i++) {
      let j = fila.findIndex(id => !hoje.includes(id));
      if (j < 0) j = 0;
      hoje.push(fila.splice(j, 1)[0]);
    }
    for (const id of hoje) {
      const s = SUBJ[id], k = (usadas[id] = (usadas[id] || 0) + 1) - 1;
      const L = aulas[id]?.[k];
      blocos.push(L
        ? { tipo: 'aula', t: L.title.startsWith(s.short) ? L.title : `${s.short}: ${L.title}`, sub: `Aula e 10 questões · ${BLOCO} min`, href: `#/aula/${id}/${L.id}`, area: s.area }
        : { tipo: 'treino', t: `${s.short}: 15 questões`, sub: `Treino · ${BLOCO} min`, href: `#/praticar?s=${id}&n=15&st=novas,erradas&go=1`, area: s.area });
    }
    if (cfg.min >= 90) blocos.unshift({ tipo: 'revisao', t: 'Revisão do que voltou', sub: d.getDay() === new Date().getDay() && due ? `${fmt(due)} para hoje · 15 min` : '15 min', href: '#/revisao' });
    if (d === penultimo && estudo.length > 1) blocos.push({ tipo: 'redacao', t: 'Redação da semana', sub: 'Um tema, 90 min, com a correção pelas 5 competências', href: '#/redacao' });
    if (d === ultimo) blocos.push({ tipo: 'simulado', t: 'Simulado da semana', sub: cfg.min >= 180 ? 'Prova de um dia de um ano anterior' : 'Mini-simulado de 15 questões · 40 min', href: '#/simulados' });
    return { d, key, blocos };
  });
}

export default async function (el) {
  const p = P();
  p.crono ||= { days: [1, 2, 3, 4, 5, 6], min: 90, done: {} };
  el.dataset.title = 'Cronograma';
  const dias = semana();
  const paint = async () => {
    const plano = await montar(p);
    const hojeKey = today();
    const feitos = plano.reduce((k, x) => k + x.blocos.filter((_, i) => p.crono.done[x.key + ':' + i]).length, 0);
    // dias passados aparecem recolhidos no celular, mas seus blocos marcados contam
    const todos = plano.reduce((k, x) => k + x.blocos.length, 0);
    el.innerHTML = `
      <div class="head"><div><p class="meta">CRONOGRAMA · SEMANA DE ${dias[0].getDate()}/${dias[0].getMonth() + 1} A ${dias[6].getDate()}/${dias[6].getMonth() + 1}</p>
        <h1 class="h1" style="margin-top:6px">Sua semana de estudo</h1>
        <p class="lead">Montado com o peso de cada matéria no ENEM, as aulas que você ainda não fez e as matérias em que você mais erra.</p></div>
        <p class="meta" aria-live="polite" id="cnt">${feitos} de ${todos} blocos feitos</p></div>
      <form class="cfg" id="cfg">
        <fieldset><legend class="meta">DIAS DE ESTUDO</legend><div class="chips">${[1, 2, 3, 4, 5, 6, 0].map(i => `<button type="button" class="chip" data-d="${i}" aria-pressed="${p.crono.days.includes(i)}">${CURTO[i]}</button>`).join('')}</div></fieldset>
        <label class="field">Tempo por dia<select name="min">${[[60, '1 hora'], [90, '1h30'], [120, '2 horas'], [180, '3 horas'], [240, '4 horas']].map(([v, t]) => `<option value="${v}" ${p.crono.min === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      </form>
      <div class="week">${plano.map(x => `
        <section class="day ${x.key === hojeKey ? 'today' : ''} ${x.key < hojeKey ? 'past' : ''} ${x.folga ? 'off' : ''}" ${x.key === hojeKey ? 'aria-current="date"' : ''}>
          <h2 class="dname"><span>${NOMES[x.d.getDay()]}</span><small class="meta">${x.d.getDate()}/${x.d.getMonth() + 1}${x.key === hojeKey ? ' · hoje' : ''}${!x.folga && x.key < hojeKey ? ` · ${x.blocos.filter((_, i) => p.crono.done[x.key + ':' + i]).length}/${x.blocos.length} feitos` : ''}</small></h2>
          ${x.folga ? '<p class="muted">Folga. Descansar também faz parte.</p>' : `<ul class="blocks">${x.blocos.map((b, i) => {
            const k = x.key + ':' + i, ok = !!p.crono.done[k];
            return `<li class="b ${b.tipo} ${ok ? 'feito' : ''}" data-area="${b.area || ''}"><button class="chk ${ok ? 'on' : ''}" data-k="${k}" aria-pressed="${ok}" aria-label="Marcar como feito: ${esc(b.t)}"></button>
              <a href="${b.href}"><b>${esc(b.t)}</b><small>${esc(b.sub)}</small></a></li>`;
          }).join('')}</ul>`}
        </section>`).join('')}</div>`;
    $$('[data-d]', el).forEach(b => b.onclick = () => {
      const d = +b.dataset.d, set = new Set(p.crono.days);
      set.has(d) ? set.delete(d) : set.add(d);
      if (!set.size) return;
      p.crono.days = [...set]; save(); paint();
    });
    $('#cfg select', el).onchange = e => { p.crono.min = +e.target.value; save(); paint(); };
    $$('[data-k]', el).forEach(b => b.onclick = () => {
      const k = b.dataset.k, on = !p.crono.done[k];
      if (on) p.crono.done[k] = 1; else delete p.crono.done[k];
      save();
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      b.closest('.b').classList.toggle('feito', on);
      const n = $$('.b .chk.on', el).length;
      $('#cnt', el).textContent = `${n} de ${todos} blocos feitos`;
    });
  };
  await paint();
}
