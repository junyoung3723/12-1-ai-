/* 2차고사 공부앱 오프라인 저장 (v67 · 2026-12-05 · pickle-letsgo)
   - 같은 사이트(index.html, d1~dN.js)만 캐시한다. 다른 주소로는 아무것도 보내지 않는다.
   - 화면 요청(navigate): 네트워크 먼저 → 실패하면 저장본.  그 밖의 파일: 저장본 먼저 → 뒤에서 새로 받아 갱신.
   - 배포 때 tools_split_deploy.py 가 이 파일을 site/sw.js 로 복사하고 CACHE 이름에 배포 버전을 넣는다. */
const CACHE = 'exam2-__VER__';
const CORE = ['./', './index.html'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(CORE).catch(() => { });
    // index.html 이 부르는 데이터 조각(d1.js?v=… 등)도 함께 저장한다.
    try {
      const html = await (await fetch('./index.html', { cache: 'no-store' })).text();
      const srcs = Array.from(html.matchAll(/<script src="([^"]+)"/g)).map(m => m[1]).filter(u => !/^[a-z]+:/i.test(u));
      await c.addAll(srcs);
    } catch (err) { }
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => k.indexOf('exam2-') === 0 && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;          // 같은 사이트만
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        const c = await caches.open(CACHE); c.put('./index.html', res.clone());
        return res;
      } catch (err) {
        return (await caches.match('./index.html')) || (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }
  e.respondWith((async () => {
    const hit = await caches.match(req);
    const net = fetch(req).then(async (res) => { if (res && res.ok) { const c = await caches.open(CACHE); c.put(req, res.clone()); } return res; }).catch(() => null);
    return hit || (await net) || Response.error();
  })());
});
