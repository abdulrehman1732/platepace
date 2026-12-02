const base = new URL(self.registration.scope);
const cacheName = 'platepace-shell-v3:' + base.pathname;
const files = ['./', 'style.css', 'app.js', 'account.js', 'firebase-config.js', 'nutrition.js', 'vision.js', 'mark.svg', 'manifest.webmanifest'].map(file => new URL(file, base).href);
self.addEventListener('install', event => event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files))));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key === 'platepace-shell-v1' || key === 'platepace-shell-v2:' + base.pathname).map(key => caches.delete(key))))));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin || !files.includes(url.origin + url.pathname)) return;
  event.respondWith(fetch(event.request).catch(async () => (await caches.match(url.origin + url.pathname, { cacheName })) || Response.error()));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windows => windows[0]?.focus() || clients.openWindow(base.href)));
});
