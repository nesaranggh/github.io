/* v204 : 비밀병기 v2.03 — 🏆 4 성적 탭을 '차콜 블랙 × 트로피 골드 라이브 리더보드 & 원탭 스코어카드'로.
   ① 이 탭에 들어오면 앱 머리·활성 탭까지 차콜 슬레이트(#141820→#1e2430)·트로피 골드로 갈아입습니다(body.pg-score-on —
      11 투어 한지·10 예약 네이비·8 공략 터프그린과 확실히 다른 결).
   ② LIVE 리더보드 — 방송 스코어보드: LIVE 램프·대회명·기록 인원(6/24), 날짜·코스·홀·참가, 금·은·동 리본 포디움(1·2·3위),
      그 아래 전체 순위. 타수를 넣는 즉시 다시 그려지고, 점수는 언더파(−·에메랄드)/이븐파(E·네이비)/오버파(+·코랄) 배지로.
   ③ 원탭 스코어카드 — 한 선수 = 한 카드. [−] 값 [＋] 입체 키캡(46px·누르면 2px·7ms 진동) + 자주 나오는 타수 퀵 픽 6칸
      (기준 파 ±값), 코스 A·B·C·D 탭에 입력 진행(8/24). [📋 표]를 누르면 예전 4열 표 입력으로 그대로 돌아갑니다.
   ④ 기준 파는 지금 고른 구장(8 공략·AI 진단과 같은 구장)의 실제 홀별 파에서만 계산하고, 없으면 타수만 표시합니다.
   ⑤ [🏆 순위표 보기] → FINAL 시상대 + 최종 순위표(코스별 A31·B30 + 합계 + ±파), [📸 공유·복사]·[🎨 이미지 카드]·[📊 CSV].
   기존 기능은 그대로: state.scores(a·b·c·d·totalDirect)·scoreMode·저장·백카운트 순위·카톡 복사·이미지 성적표·CSV·
   AI 라운드 진단·현장 기록원 스코어카드·사진 스캔·기록원 QR. v2.03 / sw v204 */
/* v203 : 비밀병기 v2.02 — ⛳ 8 공략 탭을 '딥 터프 그린 × 프로 캐디 야디지북 & 오디오 스튜디오'로.
   ① 이 탭에 들어오면 앱 머리(헤더)와 활성 탭까지 터프 그린·코퍼로 갈아입습니다(10 예약 네이비·11 투어 한지와 확실히 다른 결).
   ② 오디오 스튜디오 데크 — 구장을 고르고 성우 6명 → 배속 순서(그대로)를 다크 그린 콘솔의 입체 키캡으로 묶었으며,
      [▶ 구장 전체 듣기]·[🎙️ 팟캐스트]·[■ 정지]를 한 자리에서. 재생 중엔 REC 램프·레벨 미터·지금 읽는 홀이 살아납니다.
   ③ 홀 퀵 점프 바 — 코스 탭 아래 1H~9H 키캡(파3 초록·파4 코퍼·파5 금빛 점, 메모 홀엔 코퍼 점)을 붙박이로 두어
      긴 스크롤 없이 엄지 한 번에 그 홀 카드로 부드럽게 점프합니다.
   ④ 야디지북 홀 카드 — 홀 메달(A1 · PAR 4 · 65m) + 티샷·세컨드·주의 배지 + 미니 야디지, [🔊 이 홀 듣기] 원탭,
      [📝 메모]로 나만의 필드 메모(localStorage)를 남깁니다. 카드를 누르면 상세가 그 카드 바로 아래로 펼쳐집니다.
   ⑤ AI 캐디 팝업도 필드 콘솔 — 3탭·성우→배속 순서·뒤로가기 스택 그대로, 티샷/세컨샷·어프로치/퍼팅과
      러프·벙커·경사·바람 키를 장갑 낀 손으로도 눌리는 2열 큰 키캡(54px·46px)으로.
   데이터 31개 구장·MP3·Supertonic 성우·코스 도식·다른 10개 탭은 그대로입니다. v2.02 / sw v203 */
/* v202 : 비밀병기 v2.01 · 예약 허브 v13.1 — 🎛️ 10 예약 탭 '입체 단추·원탭' 혁신.
   모든 단추를 도톰한 아래 턱(box-shadow 0 2~4px 0)·윗면 광택·눌림(translateY 2~3px)·짧은 진동이 있는
   입체 키캡으로 통일하고, 주 액션은 아이콘 리드 + 라벨 + 화살표 캡의 스플릿 단추, 보조 동작은 엄지 자리의
   미니 액션 도크(공식·전화·지도·일정·공유)로 정돈했습니다. 카드 우측 상단은 ⭐ 원탭 찜 스텁(별이 튀고 탭 배지가
   튀어 오름), TODAY'S BOARD는 누를 수 있는 관제 단추 3개(⏱ 오늘 오픈·🗓 이번 주·⭐ 관심 구장)로 바꿔 한 번에
   그 구장만 추려 봅니다. 📅 오픈일 .ics 캘린더(20분 전 알림·구글 캘린더)·🔗 정보 복사/공유·📌 내 지역 고정·
   🕘 최근 본 칩을 더했습니다. 623곳 데이터·6분류+참고용 필터·검색·찜·예약 내역·뒤로가기 가드·8공략 연동 유지.
   프리캐시의 tour.html·tour_db.json 은 그대로 최신을 받아 둡니다. v2.01 / sw v202 */
/* v201 : 비밀병기 v2.00 · 예약 허브 v13.0 — 🎫 10 예약 탭과 독립 페이지 booking.html 을
   '미드나잇 네이비 × 티켓 보딩패스' 컨시어지 화면으로 함께 바꿨습니다. 네이비 헤더 + 금빛 절취선,
   글래스 3탭(구장 찾기·관심 구장·예약 내역, 배지 숫자), 지역·이용·타구민 가로 칩과 7분류 요약,
   좌우 반원 펀칭 노치·점선 절취선이 있는 티켓 카드(분류별 컬러 스탬프·금빛 D-day·[예약하기 →]),
   관심 구장 STARRED 보딩패스·예약 내역 CONFIRMED 보딩패스(스텁 번호), 네이비 예약 시트.
   623곳 데이터·6분류+참고용 필터·검색·찜·예약 내역·뒤로가기 가드·8공략 연동·저장 키는 그대로입니다.
   프리캐시의 tour.html·tour_db.json 은 그대로 최신을 받아 둡니다. v2.00 / sw v201 */
/* v200 : 🎨 11 투어(tour.html) 17개 시도 '선명한 17색' — 서울·경기·강원·세종·울산·충북이 모두 비슷한 짙은 초록이라
   배지가 두 가지 색처럼 보이던 것을, 서로 확연히 갈리는 17색(청록·오션블루·코랄레드·스카이블루·앰버·바이올렛·민트틸·그린·
   올리브골드·사파이어·에메랄드·테라코타·로즈플럼·머스타드골드·크림슨·마린인디고·브라이트오렌지)으로 다시 세웠습니다.
   짝수 카드 배지도 흰 바탕을 벗고 그 지역 파스텔 틴트 바탕 + 선명한 지역색 테두리 + 진한 지역색 글씨로 바뀌어,
   홀수(입체 메달)·짝수(틴트 링)가 지역마다 다른 색으로 교차합니다. 상세 머리 도장·상단 2px 선·시도 점(8px)도 같은 색.
   그리고 📍 지도 버튼을 두 지도로 나눴습니다 — 주소 아래 [📍 네이버 지도](모바일에서 바로 장소 검색 결과가 뜨는
   m.map.naver.com/search2/search.naver?query=구장명)와 하단 액션 [🗺️ 카카오맵 길찾기](map.kakao.com/link/to/구장명,위도,경도).
   기존 📍 지도에서 보기는 안드로이드 크롬에서 카카오맵 link/map/ 이 구형 m.map.kakao.com/actions/detailMapView 로
   넘어가며 앱 설치 배너에 가려 '먹통'이 되던 문제가 있어 네이버 지도로 옮겼습니다.
   프리캐시의 tour.html·tour_db.json 은 그대로 최신을 받아 둡니다. v1.99 / sw v200 */
/* v199 : ✨ 11 투어(tour.html) 명품·찜·이어 읽기 퀵 탭과 투어 전체 디자인 고도화 — 시도 칩과 같던 흰 알약을
   저마다 다른 책갈피 탭으로 바꿨습니다. ⭐ 명품 11선 = 골드 크림 바탕 + 금테 + 금빛 숫자 메달(활성 시 딥골드→포레스트),
   ❤️ 찜한 구장 = 로즈 크림 + 코랄 테두리 + 개수 뱃지(활성 시 로즈 버건디), 📖 이어 읽기 = 아래로 흘러내리는 딥그린 책갈피 리본.
   명품 카드마다 제1호~제11호 금빛 리본, 찜 빈 화면에는 책갈피·하트 일러스트와 [명품 11선 둘러보기] 버튼, 표지는 네 정보를
   금빛 격자로, 상세는 도판 액자·상태 콜아웃(좌측 색 바+뱃지)·가는 길 라벨 띠·액션 버튼·주변 머리 띠·금빛 별표 배지로 정돈했습니다.
   프리캐시의 tour.html·tour_db.json 은 그대로 최신을 받아 둡니다. v1.98 / sw v199 */
/* v198 : 🎨 11 투어(tour.html) 지역 배지 + 퐁당 퐁당 대비 — 17개 시도마다 고유색과 미니 심볼을 붙인 48px 메달 배지를 넣고,
   홀수 카드는 지역색으로 꽉 채운 메달(흰 글씨 + 금빛 홀수 + 크림·금빛 이중 링), 짝수 카드는 크림 바탕 + 지역색 2.5px 링 +
   안쪽 점선 링 + 지역색 글씨로 배지도 교차합니다. 카드 바탕 대비(밝은 미색 ↔ 솔숲 세이지·황토 샌드·물빛 슬레이트)를 한 단계
   더 또렷하게 올리고, 구장 상세 상단 바 아래에 지역색 2px 선·머리 도장도 같은 지역 메달로 맞췄습니다.
   프리캐시의 tour.html·tour_db.json 은 그대로 최신을 받아 둡니다. v1.97 / sw v198 */
/* v197 : 🎨 11 투어(tour.html) 퐁당 퐁당 명암 리듬 — 홀수 구장은 밝은 한지 크림, 짝수 구장은 저채도로 조금 더 깊은
   자연색(솔숲 세이지 → 웜 샌드 → 물빛)을 번갈아 놓아 한 구장 한 구장 경계가 확실히 갈리게 했습니다.
   구장명 15~15.5px·800·#182416, 부제 #50483a 로 대비를 올리고, 상세·주변 맛집/명소 목록도 같은 리듬을 이어갑니다.
   프리캐시의 tour.html·tour_db.json 은 그대로 최신을 받아 둡니다. v1.96 / sw v197 */
/* v196 : 🎨 11 투어(tour.html) 색감·농도 리듬 — 623곳 목록 카드를 라운딩·여백 카드로 바꾸고
   자연 팔레트 6종(세이지·숲빛·크림·황토·물빛·올리브)을 순번대로 순환시켜 눈의 피로를 덜었습니다.
   구장 상세도 같은 팔레트가 상단 바·배경 틴트·제목·구분선·도장·주변 맛집/명소 교차 톤에 이어집니다.
   프리캐시의 tour.html·tour_db.json 은 그대로 최신을 받아 둡니다. v1.95 / sw v196 */
/* v195 : 비밀병기 v1.94 — 🍽🏞 11 투어 명품 4곳 주변 맛집·명소 확장(맛집 14~15·명소 10~13) + 지도·길찾기 링크 정리.
   tour.html·tour_db.json 은 그대로 최신을 받아 둡니다. v1.94 / sw v195 */
/* v194 : 비밀병기 v1.93 — ⭐ 11 투어 맛집·명소 상세 시트.
   tour.html 에서 카드를 누르면 별표(★★★) 등급·분류·영업시간·대표 메뉴·주차·팁·주소 복사·전화·카카오맵·길찾기를 담은 시트가 열리고,
   닫기·안드로이드 뒤로가기가 모두 구장 상세로 돌아옵니다. tour_db.json 명품 11선 66곳에 상세를 붙였습니다. 프리캐시의 tour.html·tour_db.json 은 그대로 최신을 받아 둡니다. v1.93 / sw v194 */
/* v193 : 비밀병기 v1.92 — 🍽🏞 11 투어 전자책 상세에 최근 확인일·운영 상태(공사·휴장)·주변 맛집·관광명소.
   tour_db.json 명품 11선에 status·statusNote·checkedAt·food·spots 를 넣고(2026-12-11 지도·공식 공지 확인),
   tour.html 상세가 그 자료를 읽어 보여 줍니다. 프리캐시의 tour.html·tour_db.json 은 그대로 최신을 받아 둡니다. v1.92 / sw v193 */
/* v192 : 비밀병기 v1.91 — ⬅️ 11 투어 탭·전자책(tour.html) 뒤로가기 가드.
   tour.html 에 사용자 터치 안에서만 쌓는 history 스택(가드 2칸 + 화면 칸)과 바닥 확인창을 넣어,
   구장 상세에서 안드로이드 뒤로가기를 눌러도 탭이 닫히지 않고 검색어·시도·찜·스크롤이 그대로인
   목록으로 돌아옵니다. 11 투어 iframe 바닥에서는 postMessage(pgTourBack)로 앱 뒤로가기 흐름에 넘깁니다.
   프리캐시의 tour.html·tour_db.json 은 그대로 최신을 받아 둡니다. v1.91 / sw v192 */
/* v191 : 비밀병기 v1.90 — 📘 상단 탭에 [11 투어]를 넣었습니다. 본체 용량은 그대로 두고
   「전국 파크골프 투어 · 기차·버스타고 · 내차타고 · 배낭매고」 전자책(tour.html)을
   iframe(src="tour.html?embed=1")으로 불러오며, 탭 위 얇은 바에 [📖 독립 투어 앱으로 크게 보기]
   링크를 두었습니다. 프리캐시에 tour.html·tour_db.json(623곳)을 넣어 인터넷이 끊겨도 책장이 열립니다.
   탭 이동은 PG_NAV_STACK 뒤로가기 스택에 그대로 쌓입니다. v1.90 / sw v191 */
/* 파크골프 AI 프로 — Service Worker (v202 · 2026-12-13 비밀병기 v1.98 · 범용 v1.39b 🎧 성우→배속 순서 + AI 캐디 상단 3탭(구장 전체듣기·핵심요약·샷·상황별) — 세 앱 공통)
   홈 화면 아이콘을 정식 앱(WebAPK)으로 설치되게 하는 최소 구성.
   전략: 네트워크 우선(network-first). 항상 최신 파일을 먼저 받고,
        인터넷이 없을 때만 캐시로 대신합니다. (오래된 버전이 눌러앉지 않음) */

var PG_CACHE = "parkgolf-pro-2026-12-13-v204";
/* v190 : 비밀병기 v1.89 — ① [⛳ 8 공략] 성우 바·AI 캐디 [🎯 샷·상황별 듣기] 모두 성우 선택(6명 + AI/폰 엔진)을
   맨 위에 두고 그 바로 아래에 [⚡ 읽기 속도] 배속 칸을 붙였습니다(팟캐스트 1.01×·구장공략 1.0× 독립 유지).
   ② AI 캐디 위 탭을 세 칸 — [🎧 구장 전체듣기] [🎙️ 핵심요약(팟캐스트)] [🎯 샷·상황별 듣기].
   ③ [🎧 구장 전체듣기]는 지금 고른 구장의 1번 홀부터 마지막 홀까지 이어 듣는 칸으로, 구장 선택·코스/홀 바로가기·
   ▶/⏸/⏹·⏮ 이전 홀·⏭ 다음 홀·지금 읽는 홀과 한 줄 요약을 담았습니다. 녹음 MP3가 있으면 그 성우 MP3
   (playbackRate = 구장공략 배속), 홀 위치 표가 있으면 MP3 안에서 홀을 짚어 이동, 그 밖에는 🤖 Supertonic
   실시간 합성(speedMul)·📱 폰 기본 성우(rate)가 홀마다 읽습니다. ④ 탭 전환은 뒤로가기 스택에 쌓이고
   전환·정지·닫기에서 재생 중인 MP3·TTS는 즉시 멈춥니다. 추가 MP3 0개. pg-tts.js?v=189. */
/* v188 : 비밀병기 v1.87 — ⚡ 성우 읽기 배속을 0.1 단위 열 칸(0.7~1.6, 중심 1.01)으로
   세분화하고 기본을 1.2×→1.01×로 낮췄습니다. AI 캐디·8 공략 성우 바·팟캐스트 플레이어
   세 곳 모두 [− 0.1] [1.01×] [+ 0.1] [기본 1.01] 스테퍼 + 5열 눈금 칩으로 같게 동기화,
   localStorage 키는 pg_voice_speed_v2(첫 접속에 바로 1.01×). pg-tts.js?v=187 의
   DEFAULT_SPEED_MUL = 1.01 · 📱 폰 성우 rate 도 같은 배속. 추가 MP3 0개. */
/* v187 : 비밀병기 v1.86 — ① AI 캐디 안에 [🎯 샷·상황 묻기] [🎙️ 구장 팟캐스트] 전환 탭,
   지금 고른 구장의 팟캐스트 플레이어를 그대로(구장을 바꾸면 대본도 갱신) ② 모드 전환도
   AI_CADDY_HIST 뒤로가기 스택에 쌓임 ③ 성우 읽기 기본 1.2× + 0.8~1.6× 배속 칩을
   AI 캐디·8 공략 성우 바·팟캐스트에 넣어 한 곳에서 바꾸면 전 화면 동기화
   ④ pg-tts.js speak/synth 의 opts.speedMul(style.speed × 배속, 0.6~1.9) · 폰 성우 rate 도 배속.
   추가 MP3 0개. */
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
var PG_PRECACHE = ["./icons/icon-pro-192.png", "./icons/icon-pro-header.png", "./icons/icon-draw-header.png", "./icons/icon-booking-header.png", "./notices/gathering_illust.webp", "./pg-tts.js?v=189", "./tour.html", "./tour_db.json", "./manifest-tour.json"];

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
