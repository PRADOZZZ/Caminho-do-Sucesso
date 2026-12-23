import { P } from '../store.js';
import { levelOf, dueList } from '../game.js';
import { $, fmt, plural } from '../ui.js';
import { esc } from '../md.js';
import { install } from '../app.js';

const item = (href, name, note) => `<li><a href="${href}"><span>${name}</span>${note ? `<small class="meta">${note}</small>` : ''}</a></li>`;

export default async function (el) {
  const p = P(), L = levelOf(p.xp), due = dueList().length;
  el.dataset.title = 'Você';
  el.innerHTML = `
    <a class="mecard" href="#/perfil">
      <span class="ring big" style="--p:${L.pct.toFixed(3)}"><b>${L.level}</b></span>
      <span><span class="h2">${esc(p.name)}</span><small class="meta">${esc(L.name)} · ${fmt(p.xp)} XP${p.course ? ' · ' + esc(p.course) : ''}</small></span>
    </a>
    <div class="menu-groups">
      <section><h2 class="meta">ESTUDO</h2><ul class="menu">
        ${item('#/cronograma', 'Cronograma da semana')}
        ${item('#/revisao', 'Revisão', due ? plural(due, 'questão para hoje', 'questões para hoje') : 'em dia')}
        ${item('#/caderno', 'Caderno de erros')}
        ${item('#/redacao', 'Redação')}
      </ul></section>
      <section><h2 class="meta">SEUS NÚMEROS</h2><ul class="menu">
        ${item('#/desempenho', 'Desempenho e notas')}
        ${item('#/conquistas', 'Conquistas')}
        ${item('#/sisu', 'Calculadora SISU')}
      </ul></section>
      <section><h2 class="meta">CONTA</h2><ul class="menu">
        ${item('#/perfil', 'Perfil, backup e outros perfis')}
      </ul></section>
      <section class="inst" id="inst"></section>
    </div>
    <p class="meta credit">Questões oficiais do ENEM: INEP/MEC. Seu progresso fica salvo neste aparelho.</p>`;
  const box = $('#inst', el);
  const paint = () => {
    if (install.done()) { box.innerHTML = `<p class="muted">Você está usando o app instalado.</p>`; return; }
    if (install.can()) {
      box.innerHTML = `<h2 class="h2">Leve o cursinho na tela inicial</h2><p class="muted">Abre como aplicativo, em tela cheia, e as questões que você já abriu funcionam sem internet.</p><button class="btn p" id="ins">Instalar o app</button>`;
      $('#ins', box).onclick = async () => { await install.run(); paint(); };
      return;
    }
    box.innerHTML = install.ios()
      ? `<h2 class="h2">Leve o cursinho na tela inicial</h2><p class="muted">No Safari, toque em Compartilhar e depois em <b>Adicionar à Tela de Início</b>.</p>`
      : `<h2 class="h2">Leve o cursinho na tela inicial</h2><p class="muted">No Chrome, abra o menu ⋮ e toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</p>`;
  };
  paint();
  const t = setInterval(() => { if (install.can()) { paint(); clearInterval(t); } }, 1500);
  return () => clearInterval(t);
}
