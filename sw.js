// الديانة: الصفحة والخريطة بيفتحوا فورًا من التليفون، والجديد بيتحدّث في الخلفية
const C = 'dyna-v5', T = 'dyna-tiles-v2';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', './logo.png', './manifest.json']).catch(() => {}))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== T).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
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
  const key = new Request(u.origin + u.pathname);
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(key);
    const net = fetch(e.request, { cache: 'no-store' }).then(async r => {
      if (r && r.ok) {
        if (hit && /(\/|\.html)$/.test(u.pathname)) {
          const [a, b] = await Promise.all([hit.clone().text(), r.clone().text()]);
          if (a !== b) { const cl = await self.clients.matchAll(); cl.forEach(x => x.postMessage({ type: 'updated' })); }
        }
        c.put(key, r.clone());
      }
      return r;
    }).catch(() => hit);
    return hit || net;
  }));
});
