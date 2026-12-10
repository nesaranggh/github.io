/* 파크골프 AI 프로 — Service Worker (v182 · 2026-12-10 비밀병기 v1.81 · 범용 v1.39b 🔊 샷 바로 듣기·성우 6명 목소리·AI 캐디 뒤로가기·2단계 종료 — 세 앱 공통)
   홈 화면 아이콘을 정식 앱(WebAPK)으로 설치되게 하는 최소 구성.
   전략: 네트워크 우선(network-first). 항상 최신 파일을 먼저 받고,
        인터넷이 없을 때만 캐시로 대신합니다. (오래된 버전이 눌러앉지 않음) */

var PG_CACHE = "parkgolf-pro-2026-12-10-v182";
/* v182 : 비밀병기 v1.81 — ① 8 공략 홀 상세의 [전체][티샷][세컨샷·어프로치][퍼팅] 탭 바로 아래 재생 버튼(고른 단계만 즉시 읽기·다시 누르면 정지)
   ② AI 캐디 모달 샷 단계 칩 바로 아래 [선택한 샷 바로 듣기] ③ 성우 6명 폰 TTS 차이 확대(남 0.55~0.74 · 여 1.12~1.36)와 한국어 음성 여러 개 매칭·cancel 뒤 40ms 지연
   ④ 남자 성우를 골랐는데 기기에 남성 음성이 없을 때는 저음 톤 + 안내, 고른 성우 MP3가 없는 구장은 남자 성우 MP3로 대신 재생(옛 여성 목소리로 재생되던 문제)
   ⑤ AI 캐디 모달 안 뒤로가기 = 닫지 않고 직전 샷 단계·답변으로(AI_CADDY_HIST 30칸) ⑥ 앱 뒤로가기 2단계([홈 화면(1 명단)으로 이동] 확인 → 첫 화면에서만 [앱 종료] 확인). HTML 안에서만 고칩니다. */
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
