/* 파크골프 기록원 · 심판 스코어카드 — 전용 Service Worker (v1.43 · 2026-12-19)
   기록원 앱(marker.html)만 독립적으로 관리합니다.
   - 캐시: parkgolf-marker-2026-12-19-v143 (marker.html, manifest-marker.json, icon-marker.png, icon-marker-192.png 네 개만)
   - v1.43 : 👁️ 눈 감고 타수 입력(＋1타 큰 탭존 · 진동 · 음성) — 캐시 이름을 올려 새 화면을 바로 받습니다.
   - v1.42 : 📱 두 손가락 핀치 줌 허용(viewport 확대·축소 제한 해제) — 캐시 이름을 올려 새 화면을 바로 받습니다.
   - 다른 앱(비밀병기·범용·예약 허브)의 파일과 캐시에는 손대지 않습니다.
   - 전략: 네트워크 우선(network-first). 항상 최신 파일을 먼저 받고,
           인터넷이 없을 때만 캐시로 대신합니다. (오래된 버전이 눌러앉지 않음) */

var MK_CACHE = "parkgolf-marker-2026-12-19-v143";
var MK_CACHE_PREFIX = "parkgolf-marker-";
var MK_FILES = ["./marker.html", "./manifest-marker.json", "./icon-marker.png", "./icon-marker-192.png"];

self.addEventListener("install", function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(MK_CACHE).then(function (cache) {
      return Promise.all(MK_FILES.map(function (url) {
        return cache.add(new Request(url, { cache: "reload" })).catch(function () {});
      }));
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        /* 기록원 전용 옛 캐시만 지웁니다. 다른 앱 캐시는 그대로 둡니다. */
        if (k.indexOf(MK_CACHE_PREFIX) === 0 && k !== MK_CACHE) return caches.delete(k);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

/* 기록원 앱의 네 파일 중 하나인가? */
function mkOwned(url) {
  var p = url.pathname;
  return /\/marker\.html$/.test(p) ||
         /\/manifest-marker\.json$/.test(p) ||
         /\/icon-marker\.png$/.test(p) ||
         /\/icon-marker-192\.png$/.test(p);
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;

  var url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;   /* 다른 곳 요청은 건드리지 않음 */
  if (!mkOwned(url)) return;                          /* 다른 앱 파일은 그대로 통과 */

  event.respondWith(
    fetch(request, { cache: "no-store" }).then(function (res) {
      if (res && res.status === 200) {
        var copy = res.clone();
        caches.open(MK_CACHE).then(function (c) { c.put(request, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(request, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        /* 화면 요청이면 저장해 둔 기록원 화면으로 */
        if (request.mode === "navigate") {
          return caches.match("./marker.html", { ignoreSearch: true });
        }
        return Response.error();
      });
    })
  );
});
