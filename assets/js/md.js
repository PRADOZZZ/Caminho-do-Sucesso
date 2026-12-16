// Renderização leve do texto das questões: parágrafos, **negrito**, _itálico_ e imagens
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function img(spec, alt = '') {
  const [src, size] = spec.split('|');
  const [w, h] = (size || '').split('x');
  return `<img src="${esc(src)}" ${w ? `width="${w}" height="${h}"` : ''} alt="${esc(alt)}" loading="lazy" decoding="async">`;
}
function inline(s) {
  return esc(s)
    .replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])_([^_\n]+?)_(?=[\s.,;:!?)]|$)/g, '$1<em>$2</em>')
    .replace(/(^|[\s(])\*([^*\n]+?)\*(?=[\s.,;:!?)]|$)/g, '$1<em>$2</em>')
    .replace(/&lt;sub&gt;(.*?)&lt;\/sub&gt;/g, '<sub>$1</sub>')
    .replace(/&lt;sup&gt;(.*?)&lt;\/sup&gt;/g, '<sup>$1</sup>');
}
export function render(text, alt = 'Imagem da questão') {
  if (!text) return '';
  return text.split(/\n{2,}/).map(par => {
    const parts = [];
    let last = 0;
    const re = /!\[[^\]]*\]\(([^)]+)\)/g;
    let m;
    while ((m = re.exec(par))) {
      const before = par.slice(last, m.index).trim();
      if (before) parts.push(`<p>${inline(before).replace(/\n/g, '<br>')}</p>`);
      parts.push(img(m[1], alt));
      last = re.lastIndex;
    }
    const rest = par.slice(last).trim();
    if (rest) parts.push(`<p>${inline(rest).replace(/\n/g, '<br>')}</p>`);
    return parts.join('');
  }).join('');
}
export const text = s => inline(s || '');
export { esc };
