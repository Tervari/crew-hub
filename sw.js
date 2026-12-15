// Caches the app shell so it opens fast. Punches always go to the network.
const C = 'crew-v23';
const SHELL = ['config.js', 'logo.png', 'logo-dark.png', 'icon-192.png', 'manifest.webmanifest'];
// A new version installs only if its page is a real app page (not an error or an
// empty page from a half-finished publish); otherwise the phone keeps the old one.
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const page = await fetch('index.html', { cache: 'no-store' });
    const text = await page.clone().text();
    if (!page.ok || text.length < 1000 || !/id="main"/.test(text)) throw new Error('New app page looks broken; keeping the current version.');
    const c = await caches.open(C);
    await c.put('index.html', page.clone());
    await c.put('./', page);
    await c.addAll(SHELL);
  })());
  self.skipWaiting();
});
// Remove only this app's older caches.
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x.indexOf('crew-') === 0).map(x => caches.delete(x))))); self.clients.claim(); });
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
