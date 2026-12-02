/* 영천 웨스트우드 · 성주 피닉스 두 구장을 파크골프 앱 자료 구조에 꽂는 등록 모듈.
   사용법(앱 HTML 안, STRATEGY_DB 정의 뒤):

     <script src="modules/yeongcheon_westwood.js"></script>
     <script src="modules/seongju_phoenix.js"></script>
     <script src="modules/register_yeongcheon_seongju.js"></script>
     <script>
       ParkgolfAddYeongcheonSeongju({
         db: STRATEGY_DB, halls: YPN_HALLS, timings: YPN_TIMINGS_ALL, audioBase: STRATEGY_AUDIO_BASE
       });
     </script>

   - 같은 슬러그가 이미 있으면 8요소 상세 데이터로 교체하고 replaced 에 기록합니다.
   - 영천은 홀별 m·par 이 null 인 홀(24개)이 있습니다. 카드 렌더러가 m 이 null 일 때
     '파·거리 미확인 · 티 표지판 확인'으로 그리도록 v1.40 에서 분기해야 합니다.
   - 원본 배열을 변형하지 않고, 되돌릴 때는 저장 전에 만든 db.courses 사본을 씁니다. */

function ParkgolfAddYeongcheonSeongju(opts) {
  const o = opts || {};
  const db = o.db || (typeof STRATEGY_DB !== "undefined" ? STRATEGY_DB : null);
  const halls = o.halls || (typeof YPN_HALLS !== "undefined" ? YPN_HALLS : null);
  const timings = o.timings || (typeof YPN_TIMINGS_ALL !== "undefined" ? YPN_TIMINGS_ALL : null);
  const out = { added: [], replaced: [], partial: [], halls: [], timings: [] };

  function upsertCourse(course) {
    if (!db || !db.courses) return;
    const i = db.courses.findIndex(function (x) { return x.slug === course.slug; });
    if (i >= 0) { db.courses[i] = course; out.replaced.push(course.slug); }
    else { db.courses.push(course); out.added.push(course.slug); }
    const miss = (course.holes || []).filter(function (h) { return !h.m; }).length;
    if (miss) out.partial.push({ slug: course.slug, holesWithoutDistance: miss, total: course.holes.length });
  }

  if (typeof YC_COURSE !== "undefined") upsertCourse(YC_COURSE);
  if (typeof SJ_COURSE !== "undefined") upsertCourse(SJ_COURSE);

  if (halls) {
    if (typeof YC_HALL !== "undefined") { halls[YC_HALL.slug] = YC_HALL; out.halls.push(YC_HALL.slug); }
    if (typeof SJ_HALL !== "undefined") { halls[SJ_HALL.slug] = SJ_HALL; out.halls.push(SJ_HALL.slug); }
  }
  if (timings) {
    if (typeof YC_TIMING !== "undefined") { timings["yeongcheon-westwood"] = YC_TIMING; out.timings.push("yeongcheon-westwood"); }
    if (typeof SJ_TIMING !== "undefined") { timings["seongju-phoenix"] = SJ_TIMING; out.timings.push("seongju-phoenix"); }
  }
  if (out.added.length || out.replaced.length) {
    try {
      localStorage.setItem("parkgolf_yeongcheon_seongju_v140",
        JSON.stringify(Object.assign({ at: new Date().toISOString() }, out)));
    } catch (e) {}
  }
  return out;
}


/* ─────────────────────────────────────────────────────────────
   [v1.40 병합 때 확인할 점]
   1) 카드 문구: 1호 양평누리 · 2호 포천 · 3호 의성 · 4호 하양 · 5호 예천 · 6호 화천 ·
      7호 구미 동락 · 8호 양산 황산 · 9호 영천 웨스트우드 · 10호 성주 피닉스 로 늘립니다.
   2) 영천은 홀별 m·par 이 null 인 홀 24개가 있습니다(제원 미공개). 홀 카드·야디지·성우 문장이
      null 을 견디도록 분기해야 합니다. 야디지 SVG 는 이미 '티 표지판 확인' 배지로 그려 두었습니다.
   3) 성주는 36홀(A~D)만 담았습니다. E·F 18홀은 확장 운영 중이지만 제원이 없습니다.
   4) 성우는 구장당 2명(남·여)입니다. 기존 8성우 UI 가 'v1~v8' 을 가정하면, 파일이 없는 v3~v8 은
      목록에서 빼야 합니다(총 오디오 15.35MB — Pages 1GB 한도 대응).
   5) 영천 홀별 m 이 null 이므로 '전장 1,847m'와 '홀별 합'이 일치하지 않습니다. 합계 검산은
      holeTotals(공개 제원)를 쓰고, 홀별 합 검산은 건너뛰어야 합니다.
   ───────────────────────────────────────────────────────────── */
