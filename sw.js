/* 파크골프 AI 프로 — Service Worker (v176 · 2026-12-09 비밀병기 v1.75 · 범용 v1.38b 📢 공지 8종·프리셋 14종 · 기록원 v1.42 — 세 앱 공통)
   홈 화면 아이콘을 정식 앱(WebAPK)으로 설치되게 하는 최소 구성.
   전략: 네트워크 우선(network-first). 항상 최신 파일을 먼저 받고,
        인터넷이 없을 때만 캐시로 대신합니다. (오래된 버전이 눌러앉지 않음) */

var PG_CACHE = "parkgolf-pro-2026-12-09-v176";
/* v176 : 비밀병기 v1.75 · 범용 v1.38b — 5 공지 탭 프리셋 14종·모양 8종(에티켓 10컷·감사 엽서·신문 특보·D-Day 티켓·긴급 영수증), 3 조편성 원클릭 공지 칩·카드형 푸터. notices/ 새 그림 4장은 처음 열 때 받아 캐시합니다. */
var PG_PRECACHE = ["./icons/icon-pro-192.png", "./icons/icon-pro-header.png", "./icons/icon-draw-header.png", "./icons/icon-booking-header.png"];

self.addEventListener("install", function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(PG_CACHE).then(function (c) {
      return Promise.all(PG_PRECACHE.map(function (u) {
        return c.add(new Request(u, { cache: "reload" })).catch(function () {});
      }));
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    (function () {
      return caches.keys().then(function (keys) {
        return Promise.all(keys.map(function (k) {
          if (k !== PG_CACHE) return caches.delete(k);
        }));
      }).then(function () {
        return self.clients.claim();
      });
    })()
  );
});

function pgCacheable(request) {
  try {
    var url = new URL(request.url);
    if (url.origin !== self.location.origin) return false;
    if (request.method !== "GET") return false;
    if (request.headers.get("range")) return false;          /* 오디오 구간 요청은 캐시하지 않음 */
    if (/\/audio\//.test(url.pathname)) return false;        /* mp3는 용량이 커서 제외 */
    if (/\.(mp4|webm|m4a|mp3)$/i.test(url.pathname)) return false;
    return true;
  } catch (e) { return false; }
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  if (request.mode === "navigate") {
    /* 페이지는 언제나 네트워크 우선, 실패하면 캐시 → 마지막 화면 */
    event.respondWith(
      fetch(request, { cache: "no-store" }).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(PG_CACHE).then(function (c) { c.put(request, copy); }).catch(function () {});
        }
        return res;
      }).catch(function () {
        return caches.match(request).then(function (hit) {
          return hit || caches.match("/github.io/v124-k7f9m2.html");
        });
      })
    );
    return;
  }
  if (!pgCacheable(request)) return;
  event.respondWith(
    fetch(request).then(function (res) {
      if (res && res.status === 200) {
        var copy = res.clone();
        caches.open(PG_CACHE).then(function (c) { c.put(request, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(request);
    })
  );
});
