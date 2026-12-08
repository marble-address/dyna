// الديانة: الصفحة بتفتح فورًا من التليفون، وبتتحدّث في الخلفية للمرة الجاية
const C = 'dyna-v2';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', './index.html', './logo.png', './manifest.json']).catch(() => {}))); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (!/(\/|\.html|\.png|\.json)$/.test(u.pathname) || /\.apk$/.test(u.pathname)) return;
  const key = u.pathname.endsWith('/') ? new Request(u.origin + u.pathname) : new Request(u.origin + u.pathname);
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(key);
    const net = fetch(e.request).then(r => { if (r && r.ok) c.put(key, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
