// Nota estimada no estilo TRI (modelo logístico de 3 parâmetros).
// O INEP usa parâmetros calibrados de cada item, que não são públicos por questão.
// Aqui a dificuldade de cada questão vira o parâmetro b, com discriminação e chute fixos.
// Resultado: uma ESTIMATIVA na escala do ENEM (média 500, desvio 100), que já
// penaliza a incoerência (errar fáceis e acertar difíceis), como a TRI faz.
const B = { 1: -1.0, 2: 0.3, 3: 1.4 };
const A = 1.6, C = 0.2;
const prob = (th, b) => C + (1 - C) / (1 + Math.exp(-1.7 * A * (th - b)));

export function estimate(items) {
  // items: [{ok, d}]
  if (!items.length) return null;
  let best = -4, bestL = -Infinity;
  for (let th = -4; th <= 4.0001; th += 0.02) {
    let L = -(th * th) / 2; // priori normal: evita extremos com poucas questões
    for (const it of items) {
      const p = prob(th, B[it.d || 2]);
      L += it.ok ? Math.log(p) : Math.log(1 - p);
    }
    if (L > bestL) { bestL = L; best = th; }
  }
  return Math.round(Math.max(300, Math.min(950, 500 + 100 * best)));
}

// Média SISU com pesos por área (redação inclusa)
export function sisu(notes, w) {
  const keys = ['linguagens', 'humanas', 'natureza', 'matematica', 'redacao'];
  let s = 0, ws = 0;
  for (const k of keys) { const v = +notes[k] || 0, p = +w[k] || 0; s += v * p; ws += p; }
  return ws ? s / ws : 0;
}
