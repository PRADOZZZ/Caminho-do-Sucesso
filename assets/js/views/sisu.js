import { P, save } from '../store.js';
import { sisu } from '../score.js';
import { $, $$ } from '../ui.js';

const PRESETS = {
  'Pesos iguais': [1, 1, 1, 1, 1],
  'Medicina (exemplo comum)': [1, 1, 2, 2, 1],
  'Engenharias (exemplo comum)': [1, 1, 2, 3, 1],
  'Direito (exemplo comum)': [2, 2, 1, 1, 2],
  'Letras / Comunicação (exemplo)': [3, 2, 1, 1, 3],
};
const K = ['linguagens', 'humanas', 'natureza', 'matematica', 'redacao'];
const N = ['Linguagens', 'Humanas', 'Natureza', 'Matemática', 'Redação'];

export default async function (el) {
  const p = P();
  const s = p.sisu ||= { notes: {}, w: { linguagens: 1, humanas: 1, natureza: 1, matematica: 1, redacao: 1 }, cut: '' };
  // preenche com as estimativas dos simulados, se ainda vazio
  for (const sim of p.sims) for (const [a, v] of Object.entries(sim.score || {})) if (!s.notes[a]) s.notes[a] = v;
  el.dataset.title = 'Calculadora SISU';
  el.innerHTML = `
    <div class="head"><div><p class="meta">CALCULADORA SISU</p><h1 class="h1" style="margin-top:6px">Quanto falta para a <em>sua vaga</em>?</h1>
    <p class="lead">Cada curso dá um peso para cada área. Confira os pesos e a nota de corte no edital da universidade ou no site do SISU; os modelos abaixo são só exemplos.</p></div></div>
    <div class="grid g2">
      <section class="card stack">
        <label class="field">Modelo de pesos<select id="pre"><option value="">Escolher…</option>${Object.keys(PRESETS).map(k => `<option>${k}</option>`).join('')}</select></label>
        <table class="table"><thead><tr><th>Área</th><th>Sua nota</th><th>Peso</th></tr></thead><tbody>
        ${K.map((k, i) => `<tr><td>${N[i]}</td><td><input class="mono" data-n="${k}" type="number" min="0" max="1000" step="0.1" value="${s.notes[k] ?? ''}" style="width:110px;padding:8px;border:1px solid var(--border);border-radius:8px;background:var(--surface)"></td>
          <td><input class="mono" data-w="${k}" type="number" min="0" max="10" step="0.5" value="${s.w[k]}" style="width:80px;padding:8px;border:1px solid var(--border);border-radius:8px;background:var(--surface)"></td></tr>`).join('')}
        </tbody></table>
        <label class="field">Nota de corte do curso (opcional)<input id="cut" type="number" step="0.01" value="${s.cut}" placeholder="Ex.: 785,40"></label>
      </section>
      <section class="card" style="text-align:center;display:flex;flex-direction:column;justify-content:center">
        <p class="meta">SUA MÉDIA PONDERADA</p><div class="score" id="out" style="font-size:88px;margin:10px 0">–</div><p class="muted" id="gap"></p>
      </section>
    </div>`;
  const calc = () => {
    $$('[data-n]', el).forEach(i => s.notes[i.dataset.n] = i.value === '' ? '' : +i.value);
    $$('[data-w]', el).forEach(i => s.w[i.dataset.w] = +i.value);
    s.cut = $('#cut', el).value;
    const m = sisu(s.notes, s.w);
    $('#out', el).textContent = m ? m.toFixed(2).replace('.', ',') : '–';
    const cut = +s.cut;
    $('#gap', el).textContent = cut && m ? (m >= cut ? `Acima do corte por ${(m - cut).toFixed(2).replace('.', ',')} pontos.` : `Faltam ${(cut - m).toFixed(2).replace('.', ',')} pontos para o corte.`) : 'Preencha as notas e os pesos.';
    save();
  };
  $('#pre', el).onchange = e => { const w = PRESETS[e.target.value]; if (!w) return; K.forEach((k, i) => $(`[data-w=${k}]`, el).value = w[i]); calc(); };
  $$('input', el).forEach(i => i.oninput = calc);
  calc();
}
