/* 파크골프 AI 프로 — Service Worker (v179 · 2026-12-10 비밀병기 v1.78 · 범용 v1.39b 🏌️ 3D 입체 스윙 스튜디오 — 세 앱 공통)
   홈 화면 아이콘을 정식 앱(WebAPK)으로 설치되게 하는 최소 구성.
   전략: 네트워크 우선(network-first). 항상 최신 파일을 먼저 받고,
        인터넷이 없을 때만 캐시로 대신합니다. (오래된 버전이 눌러앉지 않음) */

var PG_CACHE = "parkgolf-pro-2026-12-10-v179";
/* v179 : 비밀병기 v1.78 — 9 학교 AI 스윙 진단을 3D 입체 스윙 스튜디오(Three.js 입체 골퍼·원목 파크골프채·가상 벽·3색 궤적·4대 시나리오·촬영·MediaPipe 33관절 분석·내 스윙 3D 변환·보관함)로 교체. HTML 안에서만 그립니다. */
var PG_PRECACHE = ["./icons/icon-pro-192.png", "./icons/icon-pro-header.png", "./icons/icon-draw-header.png", "./icons/icon-booking-header.png", "./notices/gathering_illust.webp"];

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
