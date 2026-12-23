const V = 'cds-2';
const SHELL = [
  './', 'manifest.webmanifest', 'assets/css/app.css', 'assets/favicon.svg', 'data/index.json',
  'assets/fonts/fraunces-italic.woff2',
  'assets/fonts/fraunces.woff2',
  'assets/fonts/hanken-grotesk.woff2',
  'assets/fonts/jetbrains-mono.woff2',
  'assets/icons/icon-192.png',
  'assets/js/app.js',
  'assets/js/data.js',
  'assets/js/game.js',
  'assets/js/md.js',
  'assets/js/score.js',
  'assets/js/session.js',
  'assets/js/store.js',
  'assets/js/ui.js',
  'assets/js/views/aula.js',
  'assets/js/views/caderno.js',
  'assets/js/views/conquistas.js',
  'assets/js/views/cronograma.js',
  'assets/js/views/desempenho.js',
  'assets/js/views/mais.js',
  'assets/js/views/materia.js',
  'assets/js/views/materias.js',
  'assets/js/views/painel.js',
  'assets/js/views/perfil.js',
  'assets/js/views/praticar.js',
  'assets/js/views/prova.js',
  'assets/js/views/qcard.js',
  'assets/js/views/redacao.js',
  'assets/js/views/resultado.js',
  'assets/js/views/revisao.js',
  'assets/js/views/sessao.js',
  'assets/js/views/simulados.js',
  'assets/js/views/sisu.js',
];

// instala o essencial para abrir sem internet
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// imagens das questões: do cache primeiro, porque nunca mudam
// o resto: responde com o que está guardado e atualiza em segundo plano
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.includes('/data/img/')) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(V).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(req, { ignoreSearch: req.mode === 'navigate' });
    const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
