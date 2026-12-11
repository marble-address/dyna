// الديانة: الصفحة والخريطة بيفتحوا فورًا من التليفون، والجديد بيتحدّث في الخلفية
const C = 'dyna-v7', T = 'dyna-tiles-v2';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', './logo.png', './manifest.json']).catch(() => {}))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== T && k !== 'dyna-media-v1').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
let trimAt = 0;
async function trim() {
  if (Date.now() - trimAt < 60000) return; trimAt = Date.now();
  const c = await caches.open(T), ks = await c.keys();
  if (ks.length > 1500) for (const k of ks.slice(0, ks.length - 1200)) await c.delete(k);
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  // مكتبة الخريطة وصور الخريطة: من التليفون الأول (أسرع بكتير)
  if (u.host === 'cdnjs.cloudflare.com' || /(^|\.)basemaps\.cartocdn\.com$/.test(u.host) || /(^|\.)tile\.openstreetmap\.org$/.test(u.host)) {
    e.respondWith(caches.open(T).then(async c => {
      const hit = await c.match(e.request.url);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r && (r.ok || r.type === 'opaque')) { c.put(e.request.url, r.clone()); trim(); }
      return r;
    }));
    return;
  }
  if (u.origin !== location.origin) return;
  if (!/(\/|\.html|\.png|\.json)$/.test(u.pathname) || /\.apk$/.test(u.pathname)) return;
  const key = u.origin + u.pathname;
  const isPage = /(\/|\.html)$/.test(u.pathname);
  // v7: الصفحة نفسها من النت الأول (عشان أي تحديث يوصل على طول)، ولو النت بطيء أكتر من 3 ثواني تفتح من التليفون
  if (isPage) {
    e.respondWith(caches.open(C).then(async c => {
      const net = fetch(u.href, { cache: 'no-store', credentials: 'same-origin' }).then(r => { if (r && r.ok) c.put(key, r.clone()); return r; });
      const hit = await c.match(key);
      if (!hit) return net;
      return Promise.race([net.catch(() => hit), new Promise(res => setTimeout(() => res(hit), 3000))]);
    }));
    return;
  }
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(key);
    const net = fetch(u.href, { cache: 'no-store' }).then(r => { if (r && r.ok) c.put(key, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
// v53 (11 ديسمبر): إشعارات Web Push من Supabase + الصور المصغّرة تتحفظ على التليفون
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'منظومة الديانة', { body: d.body || '', icon: './logo.png', badge: './logo.png', tag: d.tag || undefined, data: { url: d.url || './' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) if (w.url.indexOf('/dyna/') >= 0) return w.focus();
    return self.clients.openWindow('./');
  }));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.hostname.endsWith('.supabase.co') && u.pathname.indexOf('/storage/v1/render/image/public/') === 0) {
    e.respondWith(caches.open('dyna-media-v1').then(async c => { const hit = await c.match(e.request.url); if (hit) return hit; const r = await fetch(e.request); if (r && r.ok) c.put(e.request.url, r.clone()); return r; }));
  }
});
