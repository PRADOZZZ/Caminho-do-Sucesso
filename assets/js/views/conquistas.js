import { P } from '../store.js';
import { ACH, levelOf, STAGES, xpFor, XP } from '../game.js';
import { fmt } from '../ui.js';

export default async function (el) {
  const p = P(), L = levelOf(p.xp);
  const got = ACH.filter(a => p.ach[a.id]).length;
  el.dataset.title = 'Conquistas';
  el.innerHTML = `
    <div class="head"><div><p class="meta">CONQUISTAS E NÍVEIS</p><h1 class="h1" style="margin-top:6px">${got} de ${ACH.length} <em>conquistas</em>.</h1></div></div>
    <div class="grid g3">${ACH.map(a => `<div class="card" style="${p.ach[a.id] ? '' : 'opacity:.55'}"><div class="between"><span class="h3">${a.name}</span>${p.ach[a.id] ? '<span class="tag ok">conquistada</span>' : a.xp ? `<span class="tag">+${a.xp} XP</span>` : ''}</div><p class="muted" style="margin:6px 0 0;font-size:15px">${a.desc}</p></div>`).join('')}</div>
    <div class="grid g2" style="margin-top:22px">
      <section class="card"><h2 class="h2">Como você ganha XP</h2>
        <table class="table" style="margin-top:8px"><tbody>
        <tr><td>Acerto na primeira tentativa</td><td class="n">${XP.hit[1]} / ${XP.hit[2]} / ${XP.hit[3]}</td></tr>
        <tr><td class="muted" colspan="2" style="font-size:13px;padding-top:0">fácil / média / difícil</td></tr>
        <tr><td>Erro (você tentou)</td><td class="n">${XP.miss}</td></tr>
        <tr><td>Acerto em revisão ou nova tentativa</td><td class="n">${XP.again}</td></tr>
        <tr><td>Bater a meta do dia</td><td class="n">${XP.dailyGoal}</td></tr>
        <tr><td>Sequência de dias (por dia, até 10)</td><td class="n">${XP.streakPerDay}</td></tr>
        <tr><td>Simulado concluído</td><td class="n">30 + 1,5 por acerto</td></tr>
        <tr><td>Aula estudada</td><td class="n">20</td></tr>
        </tbody></table></section>
      <section class="card"><h2 class="h2">Etapas da trilha</h2>
        <table class="table" style="margin-top:8px"><tbody>${STAGES.map((s, i) => { const to = STAGES[i + 1] ? STAGES[i + 1][0] - 1 : 30; return `<tr style="${L.level >= s[0] ? '' : 'color:var(--muted)'}"><td>${s[1]}${L.name === s[1] ? ' <span class="tag ok">você</span>' : ''}</td><td class="n">nível ${s[0]}${to > s[0] ? '–' + to : ''}</td><td class="n">${fmt(xpFor(s[0]))} XP</td></tr>`; }).join('')}</tbody></table></section>
    </div>`;
}
