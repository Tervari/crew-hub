// Caches the app shell so it opens fast. Punches always go to the network.
const C = 'crew-v19';
const SHELL = ['./', 'index.html', 'config.js', 'logo.png', 'logo-dark.png', 'icon-192.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== 'GET') return;
  e.respondWith(fresh(e.request));
});

// Network first, but never trade a good saved copy for an error or an empty
// page (for example while GitHub is mid-publish). Then the saved app is used.
async function fresh(req) {
  const saved = await caches.match(req, { ignoreSearch: true });
  try {
    const r = await fetch(req);
    if (!r.ok) return saved || r;
    const isPage = req.mode === 'navigate' || /\.html$|\/$/.test(new URL(req.url).pathname);
    if (isPage) {
      const text = await r.clone().text();
      if (text.length < 1000 || !/id="main"/.test(text)) return saved || r;
    }
    const copy = r.clone();
    caches.open(C).then(c => c.put(req, copy));
    return r;
  } catch (err) {
    return saved || Response.error();
  }
}
