import { P, profiles, switchProfile, createProfile, deleteProfile, resetProgress, exportData, importData, save } from '../store.js';
import { levelOf } from '../game.js';
import { $, $$, fmt, modal, download, toast } from '../ui.js';
import { esc } from '../md.js';
import { refreshNav } from '../app.js';

export default async function (el) {
  const p = P();
  el.dataset.title = 'Perfil';
  el.innerHTML = `
    <div class="head"><div><p class="meta">PERFIL</p><h1 class="h1" style="margin-top:6px">${esc(p.name)}</h1></div></div>
    <div class="grid g2">
      <form class="card stack" id="f">
        <h2 class="h2">Seus dados</h2>
        <label class="field">Nome<input name="name" value="${esc(p.name)}" maxlength="40" required></label>
        <div class="grid" style="grid-template-columns:1fr 1fr"><label class="field">Meta de nota<input name="goal" type="number" min="400" max="1000" value="${p.goal}"></label>
        <label class="field">Questões por dia<input name="daily" type="number" min="5" max="200" value="${p.daily}"></label></div>
        <label class="field">Língua estrangeira<select name="lang"><option value="ingles" ${p.lang === 'ingles' ? 'selected' : ''}>Inglês</option><option value="espanhol" ${p.lang === 'espanhol' ? 'selected' : ''}>Espanhol</option></select></label>
        <label class="field">Curso dos sonhos<input name="course" value="${esc(p.course || '')}" maxlength="60"></label>
        <button class="btn p">Salvar</button>
      </form>
      <div class="stack">
        <section class="card"><h2 class="h2">Perfis neste aparelho</h2>
          <p class="muted" style="font-size:15px">Irmãos ou amigos podem usar o mesmo computador, cada um com seu progresso.</p>
          <table class="table"><tbody>${profiles().map(x => `<tr><td>${esc(x.name)}${x.id === p.id ? ' <span class="tag ok">em uso</span>' : ''}</td><td class="n">nível ${levelOf(x.xp).level}</td><td style="text-align:right">${x.id === p.id ? '' : `<button class="btn sm" data-sw="${x.id}">Usar</button>`}</td></tr>`).join('')}</tbody></table>
          <div class="actions"><button class="btn" id="new">Novo perfil</button></div></section>
        <section class="card"><h2 class="h2">Backup do progresso</h2>
          <p class="muted" style="font-size:15px">O progresso fica salvo neste navegador. Baixe um backup para levar para outro aparelho ou não perder nada se limpar o navegador.</p>
          <div class="actions"><button class="btn" id="exp">Baixar backup</button><label class="btn" style="cursor:pointer">Restaurar backup<input type="file" accept=".json,application/json" id="imp" hidden></label></div></section>
        <section class="card"><h2 class="h2">Zona de cuidado</h2>
          <div class="actions"><button class="btn" id="reset">Zerar progresso</button><button class="btn" id="del">Excluir perfil</button></div></section>
      </div>
    </div>`;
  $('#f', el).onsubmit = e => {
    e.preventDefault(); const f = new FormData(e.target);
    Object.assign(p, { name: f.get('name').trim() || p.name, goal: +f.get('goal'), daily: Math.max(5, +f.get('daily')), lang: f.get('lang'), course: f.get('course').trim() });
    save(true); refreshNav(); toast('Perfil salvo');
  };
  $$('[data-sw]', el).forEach(b => b.onclick = () => { switchProfile(b.dataset.sw); location.hash = '#/'; location.reload(); });
  $('#new', el).onclick = () => {
    const m = modal(`<form class="stack" id="nf"><h2 class="h2">Novo perfil</h2><label class="field">Nome<input name="n" required maxlength="40"></label><div class="actions"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Criar</button></div></form>`);
    m.el.querySelector('#nf').onsubmit = e => { e.preventDefault(); createProfile(new FormData(e.target).get('n').trim()); m.close(); location.hash = '#/'; location.reload(); };
  };
  $('#exp', el).onclick = () => download(`caminho-do-sucesso-${p.name.toLowerCase().replace(/\W+/g, '-')}.json`, exportData());
  $('#imp', el).onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    try { importData(await file.text()); toast('Backup restaurado'); location.hash = '#/'; location.reload(); }
    catch (err) { toast('Não foi possível ler esse arquivo.'); }
  };
  const confirm = (title, txt, fn) => { const m = modal(`<h2 class="h2">${title}</h2><p class="muted">${txt}</p><div class="actions"><button class="btn" data-close>Cancelar</button><button class="btn d" id="ok">Confirmar</button></div>`); m.el.querySelector('#ok').onclick = () => { m.close(); fn(); }; };
  $('#reset', el).onclick = () => confirm('Zerar progresso?', `Apaga XP, respostas, simulados e conquistas de ${esc(p.name)}. Não dá para desfazer (a não ser com um backup).`, () => { resetProgress(p.id); location.hash = '#/'; location.reload(); });
  $('#del', el).onclick = () => confirm('Excluir perfil?', `Remove ${esc(p.name)} deste aparelho. Não dá para desfazer.`, () => { deleteProfile(p.id); location.hash = '#/'; location.reload(); });
}
