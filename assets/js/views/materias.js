import { SUBJECTS, AREAS, glyph, loadIndex } from '../data.js';
import { subjectStats } from '../game.js';
import { P } from '../store.js';
import { fmt, pct } from '../ui.js';

export default async function (el) {
  const idx = await loadIndex(), st = subjectStats(P());
  el.dataset.title = 'Matérias';
  el.innerHTML = `<div class="head"><div><p class="meta">MATÉRIAS E TRILHAS</p><h1 class="h1" style="margin-top:6px">Todas as matérias do <em>ENEM</em>.</h1>
    <p class="lead">Cada matéria tem trilha de estudo, questões reais separadas por assunto e o seu desempenho.</p></div></div>
    ${Object.entries(AREAS).map(([a, A]) => `<div class="area-title"><h2 class="h2">${A.name}</h2><span class="meta">${A.full}</span></div>
      <div class="grid g4">${SUBJECTS.filter(s => s.area === a).map(s => { const x = st[s.id]; return `<a class="card subj" href="#/materia/${s.id}">
        <span class="glyph">${glyph(s.id)}</span><span class="h3">${s.name}</span>
        <span class="meta">${fmt(idx.subjects[s.id]?.n || 0)} questões${x.n ? ` · ${pct(x.ok / x.n)} acertos` : ''}</span>
        <span class="bar navy"><i style="transform:scaleX(${x.n ? Math.min(1, x.n / (idx.subjects[s.id]?.n || 1)).toFixed(3) : 0})"></i></span></a>`; }).join('')}
        ${a === 'linguagens' ? `<a class="card subj" href="#/redacao"><span class="glyph">${glyph('redacao')}</span><span class="h3">Redação</span><span class="meta">5 competências · temas</span><span class="bar"><i style="transform:scaleX(0)"></i></span></a>` : ''}
      </div>`).join('')}`;
}
