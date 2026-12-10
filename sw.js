/* 파크골프 AI 프로 — Service Worker (v186 · 2026-12-11 비밀병기 v1.85 · 범용 v1.39b 🎙️ 구장 팟캐스트 서머리(남·녀 랜덤 2인·AI/폰 성우) — 세 앱 공통)
   홈 화면 아이콘을 정식 앱(WebAPK)으로 설치되게 하는 최소 구성.
   전략: 네트워크 우선(network-first). 항상 최신 파일을 먼저 받고,
        인터넷이 없을 때만 캐시로 대신합니다. (오래된 버전이 눌러앉지 않음) */

var PG_CACHE = "parkgolf-pro-2026-12-11-v186";
/* v186 : 비밀병기 v1.85 — [⛳ 8 공략] 구장 카드 맨 위 [📋 코스 전체] [🎙️ 팟캐스트] 보기 전환 탭.
   팟캐스트는 남·녀 성우 2명을 무작위로 뽑아 6~8턴으로 그 구장을 요약하고, [🎲 성우 다시 섞기]로 새 조합을 뽑습니다.
   대본은 구장 데이터와 지금 고른 바람·잔디·특수 컨디션만으로 만들며, 추가 MP3는 없습니다 —
   v1.83의 🤖 Supertonic 실시간 AI 성우(다음 턴 미리 합성) 또는 📱 폰 기본 성우로 그 자리에서 읽습니다. */
/* v183 : 비밀병기 v1.82 — ① history.pushState 는 사용자 터치 안에서만(popstate 안에서는 금지) + 터치마다
   history.state.pgG 를 보고 바닥 가드 엔트리 2칸 유지(Android Chrome 이 제스처 없는 pushState 를 건너뛰어
   뒤로가기 한 번에 탭이 닫히던 버그) ② 8 공략 샷 단계 탭·9 학교 수준 탭도 화면 히스토리에 쌓임
   ③ 스택이 빈 뒤에만 [홈 화면으로] 확인 → 첫 화면에서만 [앱 종료] 확인 ④ 🔊 버튼에서 실제 성우 MP3 와
   폰 음성을 라벨·안내로 구분, strategyAudioUrl·ypnTimingFor·stgHoleSpeak·stgPlayHoleSegment 가 같은 성우 키 사용.
   HTML 안에서만 고칩니다. */
/* v184 : 비밀병기 v1.83 — 🤖 실시간 AI 성우(Supertone Supertonic 2 + ONNX Runtime Web) 를 pg-tts.js 로 붙였습니다.
   성우 탭에서 [🤖 AI 성우 6명(실시간 합성)] / [📱 폰 기본 성우(기기 내장·즉시)] 를 고르고, 고른 쪽이 모든 [🔊] 라벨에 보입니다.
   모델(약 262MB)은 저장소가 아니라 허깅페이스 CDN 에서 처음 한 번만 받아 CacheStorage(pg-supertonic-2-v1) 에 보관하며,
   이 서비스워커의 외부 출처 캐시에는 넣지 않습니다(용량·쿼터 분리). pg-tts.js 는 같은 출처 GET 이라 자동 캐시됩니다. */
/* v185 : 비밀병기 v1.84 — 11호 명품 모범 구장 '경북 울진 파크골프장(왕피천)' A~D 36홀 파132 2,597m 를 넣었습니다.
   저장소 1GB 초과에 대응해 이 구장은 녹음 MP3를 만들지 않고, v1.83의 🤖 Supertonic 실시간 AI 성우·📱 폰 기본 성우가
   36홀 전체·티샷·어프로치·퍼팅·AI 캐디를 그 자리에서 읽습니다(STRATEGY_AUDIO_MAP 빈 목록 → 없는 MP3 요청 없음).
   현장감 일러스트 5장은 assets/uljin_wangpicheon/ 에서 같은 출처 GET 이라 자동 캐시됩니다. */
var PG_PRECACHE = ["./icons/icon-pro-192.png", "./icons/icon-pro-header.png", "./icons/icon-draw-header.png", "./icons/icon-booking-header.png", "./notices/gathering_illust.webp", "./pg-tts.js?v=185"];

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
