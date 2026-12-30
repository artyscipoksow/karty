// Strona działa bez internetu: pliki strony i zdjęcia są trzymane w pamięci przeglądarki.
const SHELL = 'karty-strona-v1', IMG = 'karty-img-9bd1c1ed';
const FILES = ['./', 'index.html', 'data.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('karty-') && k !== SHELL && k !== IMG) await caches.delete(k);
  await self.clients.claim();
})()));
async function image(req) {
  const c = await caches.open(IMG), hit = await c.match(req, {ignoreVary: true});
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) await c.put(req, r.clone()).catch(() => {});
  return r;
}
async function shell(req) {
  const c = await caches.open(SHELL);
  const hit = await c.match(req, {ignoreSearch: true, ignoreVary: true});
  const net = fetch(req, {cache: 'no-cache'}).then(r => { if (r.ok) c.put(req, r.clone()).catch(() => {}); return r; });
  if (!hit) return net;
  net.catch(() => {});
  return Promise.race([net.then(r => r.ok ? r : hit).catch(() => hit), new Promise(r => setTimeout(() => r(hit), 2500))]);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(u.pathname.includes('/img/') ? image(e.request) : shell(e.request));
});
