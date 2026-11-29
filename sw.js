// Offline cache for instant repeat visits. The build stamps VERSION on every publish,
// which replaces the old cache. Pages and content are always fetched fresh first.
const VERSION = 'dev';
const CACHE = 'svt-' + VERSION;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('svt-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !fonts) return;
  if (sameOrigin && url.pathname.includes('/admin/')) return;

  // Pages and content.json: network first, cached copy when offline
  if (req.mode === 'navigate' || url.pathname.endsWith('content.json')) {
    e.respondWith(fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; })
      .catch(() => caches.match(req).then(r => r || caches.match(new URL('./', self.registration.scope).href))));
    return;
  }
  // Styles, scripts, photos and fonts: instant from cache, refreshed in the background
  e.respondWith(caches.open(CACHE).then(cache => cache.match(req).then(hit => {
    const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') cache.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  })));
});
