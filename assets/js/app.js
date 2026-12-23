import { hasProfile, P, createProfile } from './store.js';
import { onEvent, dueList, checkAchievements } from './game.js';
import { loadIndex } from './data.js';
import { $, $$, toast, modal, meCard, fmt } from './ui.js';
import { esc } from './md.js';

const routes = {
  '': () => import('./views/painel.js'),
  materias: () => import('./views/materias.js'),
  materia: () => import('./views/materia.js'),
  praticar: () => import('./views/praticar.js'),
  sessao: () => import('./views/sessao.js'),
  revisao: () => import('./views/revisao.js'),
  caderno: () => import('./views/caderno.js'),
  simulados: () => import('./views/simulados.js'),
  prova: () => import('./views/prova.js'),
  resultado: () => import('./views/resultado.js'),
  desempenho: () => import('./views/desempenho.js'),
  conquistas: () => import('./views/conquistas.js'),
  sisu: () => import('./views/sisu.js'),
  perfil: () => import('./views/perfil.js'),
  redacao: () => import('./views/redacao.js'),
  aula: () => import('./views/aula.js'),
  mais: () => import('./views/mais.js'),
  cronograma: () => import('./views/cronograma.js'),
};

let cleanup = null;
export function parse() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, qs] = h.split('?');
  const [name, ...rest] = path.split('/');
  return { name: name || '', args: rest.map(decodeURIComponent), q: new URLSearchParams(qs || '') };
}
export const go = (h) => { location.hash = h; };

async function render() {
  if (!hasProfile()) return onboarding();
  const r = parse();
  const load = routes[r.name] || routes[''];
  const view = $('#view');
  if (cleanup) { try { cleanup(); } catch (_) {} cleanup = null; }
  // navegação ativa
  $$('.side a.nl').forEach(a => {
    const n = a.getAttribute('href').replace(/^#\/?/, '').split(/[/?]/)[0];
    const active = n === r.name || (n === 'materias' && ['materia', 'aula'].includes(r.name)) || (n === 'simulados' && ['prova', 'resultado'].includes(r.name)) || (n === 'praticar' && r.name === 'sessao');
    a.toggleAttribute('aria-current', active); if (active) a.setAttribute('aria-current', 'page');
  });
  setTab(r.name);
  document.body.dataset.route = r.name || 'painel';
  try {
    const mod = await load();
    view.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'view enter';
    // a animação de entrada some ao terminar, para a barra fixa da questão ficar presa à tela
    wrap.addEventListener('animationend', () => wrap.classList.remove('enter'), { once: true });
    view.append(wrap);
    cleanup = (await mod.default(wrap, r)) || null;
    document.title = (wrap.dataset.title ? wrap.dataset.title + ' · ' : '') + 'Caminho do Sucesso';
  } catch (e) {
    console.error(e);
    view.innerHTML = `<div class="view card empty"><p class="h2">Algo não carregou.</p><p>Verifique a conexão e tente de novo.</p><a class="btn" href="#/">Voltar ao painel</a></div>`;
  }
  if (!r.name || r.name !== 'sessao') window.scrollTo(0, 0);
  refreshNav();
}

export function refreshNav() {
  meCard();
  const due = dueList().length;
  $('#navDue').textContent = due ? fmt(due) : '';
  $('#tabAv').dataset.due = due ? '1' : '';
}

function onboarding() {
  $('#view').innerHTML = `<div class="view enter" style="max-width:640px;padding-top:6vh">
    <p class="meta">CURSINHO GRATUITO · ENEM E VESTIBULARES</p>
    <h1 class="h1" style="margin-top:10px">Todo caminho começa com <em>um nome</em>.</h1>
    <p class="lead">São mais de 2.500 questões reais do ENEM com gabarito oficial, simulados cronometrados, nota estimada, revisão do que você errou e níveis que sobem com o seu esforço. Seu progresso fica salvo neste aparelho.</p>
    <form class="card stack" id="ob" style="margin-top:28px">
      <label class="field">Como quer ser chamado(a)?<input name="name" required maxlength="40" autocomplete="given-name" placeholder="Seu nome"></label>
      <div class="grid g2" style="grid-template-columns:1fr 1fr">
        <label class="field">Meta de nota<select name="goal"><option value="650">650+</option><option value="700">700+</option><option value="750" selected>750+</option><option value="800">800+</option><option value="850">850+</option></select></label>
        <label class="field">Língua estrangeira<select name="lang"><option value="ingles">Inglês</option><option value="espanhol">Espanhol</option></select></label>
      </div>
      <label class="field">Curso dos sonhos (opcional)<input name="course" maxlength="60" placeholder="Ex.: Medicina na UFMG"></label>
      <label class="field">Questões por dia<select name="daily"><option value="10">10 · leve</option><option value="20" selected>20 · constante</option><option value="40">40 · puxado</option><option value="60">60 · reta final</option></select></label>
      <button class="btn p" style="width:100%">Começar a caminhada</button>
    </form></div>`;
  $('#ob').onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    createProfile(f.get('name').trim() || 'Estudante', { goal: +f.get('goal'), lang: f.get('lang'), course: f.get('course').trim(), daily: +f.get('daily') });
    render();
  };
}

// barra de abas do celular: a aba da rota atual fica marcada e o ponto âmbar desliza até ela
const tabs = $$('.tabs a');
function setTab(name) {
  let on = tabs.findIndex(a => a.dataset.tab.split(' ').includes(name));
  if (on < 0) on = 0;
  tabs.forEach((a, i) => { if (i === on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $('.tabs').style.setProperty('--on', on);
}

// instalação como app
let installEvt = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const install = {
  can: () => !!installEvt,
  done: standalone,
  ios: () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone(),
  async run() {
    if (!installEvt) return false;
    installEvt.prompt();
    const { outcome } = await installEvt.userChoice;
    installEvt = null; showInstall();
    return outcome === 'accepted';
  },
};
function showInstall() { $$('[data-install]').forEach(b => { b.hidden = !installEvt; b.onclick = () => install.run(); }); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; showInstall(); });
addEventListener('appinstalled', () => { installEvt = null; showInstall(); toast('App instalado na tela inicial'); });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// feedback de XP, nível e conquistas
onEvent(e => {
  if (e.type === 'xp' && !e.silent && e.n >= 10 && e.why !== 'Acerto' && e.why !== 'Tentativa') toast(`${esc(e.why)} <b>+${e.n} XP</b>`);
  if (e.type === 'ach') toast(`Conquista: <strong>${esc(e.a.name)}</strong>${e.a.xp ? ` <b>+${e.a.xp} XP</b>` : ''}`, 3600);
  if (e.type === 'level') setTimeout(() => modal(`<div class="levelup"><p class="meta">VOCÊ SUBIU DE NÍVEL</p><div class="big">${e.level}</div><p class="h2">Nível ${e.level} · ${esc(e.name)}</p><p class="muted">Cada questão é um passo. Continue no seu ritmo.</p><button class="btn p" data-close>Seguir caminhando</button></div>`), 350);
  if (e.type === 'xp') meCard();
});

addEventListener('hashchange', render);
loadIndex().then(idx => { $('#navTotal').textContent = fmt(idx.total); }).catch(() => {});
if (hasProfile()) checkAchievements();
render();
