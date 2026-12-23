import { P } from './store.js';
import { levelOf } from './game.js';
import { esc } from './md.js';

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const fmt = n => Number(n).toLocaleString('pt-BR');
export const pct = x => Math.round(x * 100) + '%';
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function toast(html, ms = 2600) {
  const box = $('#toasts');
  const t = document.createElement('div');
  t.className = 'toast'; t.innerHTML = html;
  box.append(t);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, ms);
}

export function modal(html, { onClose } = {}) {
  const d = $('#dlg');
  d.innerHTML = `<div class="card">${html}</div>`;
  d.showModal();
  const close = () => { d.close(); };
  d.onclose = () => onClose && onClose();
  d.onclick = e => { if (e.target === d) close(); };
  $$('[data-close]', d).forEach(b => b.onclick = close);
  return { el: d, close };
}

export function meCard() {
  const p = P(); if (!p) return;
  const L = levelOf(p.xp);
  $('#meCard').innerHTML = `<span class="av" aria-hidden="true">${esc(p.name.trim()[0] || 'E').toUpperCase()}</span>
    <span style="flex:1;min-width:0"><b>${esc(p.name)}</b><small>Nível ${L.level} · ${fmt(p.xp)} XP</small>
    <span class="bar"><i style="transform:scaleX(${L.pct.toFixed(3)})"></i></span></span>`;
  const ini = esc(p.name.trim()[0] || 'E').toUpperCase();
  const chip = $('#lvChip');
  if (chip) chip.innerHTML = `<span class="ring" style="--p:${L.pct.toFixed(3)}"><b>${L.level}</b></span><span><small>Nível ${L.level}</small>${fmt(p.xp)} XP</span>`;
  const av = $('#tabAv');
  if (av) av.textContent = ini;
}

// Contador animado (somente transform/opacity no restante; aqui só texto)
export function countUp(el, to, ms = 700) {
  if (reduced()) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const step = t => {
    const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(Math.round(to * e));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function download(name, text, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export const plural = (n, s, p) => `${fmt(n)} ${n === 1 ? s : p}`;
