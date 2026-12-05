/* =========================================================================
   sw.js — 오프라인 저장 (2026-12-05 · v82)
   · 화면 안 '오프라인 저장' 버튼을 눌렀을 때만 등록된다. 기본 동작은 그대로.
   · 같은 사이트(같은 출처)의 GET만 다룬다. 외부(폰트 CDN 등)는 건드리지 않는다.
   · 이동(HTML)은 network-first — 새 배포가 오면 바로 새 화면, 실패할 때만 캐시.
   · 스크립트·스타일은 stale-while-revalidate — 지연은 없고 다음 방문에 갱신.
   · 어떤 실패도 페이지를 막지 않는다. 캐시에 없으면 그냥 네트워크로 넘긴다.
   · 배포 구조(index.html + d1~d5.js ?v= 쿼리)와 충돌하지 않게 쿼리를 키에 포함한다.
   ========================================================================= */
'use strict';
const V = 'exam2-v82';
const CORE = ['./'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    // 코어만 미리 받아 둔다. 하나라도 실패해도 설치는 계속한다.
    await Promise.all(CORE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => null)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter((k) => k.indexOf('exam2-') === 0 && k !== V).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const rq = e.request;
  if (!rq || rq.method !== 'GET') return;
  let url;
  try { url = new URL(rq.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;          // 폰트 CDN·외부 링크는 그대로 통과
  if (!/^https?:$/.test(url.protocol)) return;

  const isDoc = rq.mode === 'navigate' || (rq.headers.get('accept') || '').indexOf('text/html') >= 0;

  e.respondWith((async () => {
    const cache = await caches.open(V);
    if (isDoc) {
      try {
        const fresh = await fetch(rq, { cache: 'no-store' });
        if (fresh && fresh.ok) { cache.put(rq, fresh.clone()).catch(() => {}); }
        return fresh;
      } catch (err) {
        const hit = await cache.match(rq, { ignoreSearch: true });
        if (hit) return hit;
        return Response.error();
      }
    }
    const hit = await cache.match(rq);
    const net = fetch(rq).then((res) => {
      if (res && res.ok && res.type === 'basic') cache.put(rq, res.clone()).catch(() => {});
      return res;
    }).catch(() => null);
    if (hit) { net; return hit; }                            // 있으면 즉시, 뒤에서 갱신
    const res = await net;
    return res || Response.error();
  })());
});
