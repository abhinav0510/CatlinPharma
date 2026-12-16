// Makes "My day" open without a connection. It is registered for /admin/field only and never stores answers of the API.
const CACHE = 'field-v1';
const PAGE = '/admin/field';

const keep = async (response) => {
  const html = await response.clone().text();
  const cache = await caches.open(CACHE);
  await cache.put(PAGE, response);
  const files = [...new Set(html.match(/\/_next\/static\/[^"'\\ )]+/g) || [])];
  await Promise.all(files.map(async (file) => { if (!(await cache.match(file))) await cache.add(file).catch(() => {}); }));
};

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(fetch(PAGE).then((r) => (r.ok ? keep(r) : null)));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((names) => Promise.all(names.filter((n) => n.startsWith('field-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  if (event.request.mode === 'navigate' && url.pathname === PAGE) {
    event.respondWith(fetch(event.request).then((response) => {
      if (response.ok) event.waitUntil(keep(response.clone()));
      return response;
    }).catch(() => caches.match(PAGE)));
  } else if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(fetch(event.request).then((response) => {
      const copy = response.clone();
      if (response.ok) event.waitUntil(caches.open(CACHE).then((c) => c.put(url.pathname, copy)));
      return response;
    }).catch(() => caches.match(url.pathname, { ignoreSearch: true }).then((hit) => hit || Response.error())));
  }
});
