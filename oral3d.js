/* ============================================================================
   oral3d.js — ⚖️ 3D 구술 고사장 v2 (비밀병기 v2.63 · 문제은행 266문항)
   생활체육지도사 2급 파크골프 구술시험 — 3인 판정관 · 3:00 타이머 · 실제처럼 뽑기
   · 12 자격증 탭의 여덟 번째 서브탭(⚖️ 3D 구술 고사장)을 처음 열 때 한 번만 불러옵니다.
   · 문제은행은 oral-exam-bank.js(window.ORAL3D_BANK, 266문항 · 팩트체크 62선 · 2026 수치 치트시트 · 상황별 답변 틀)
     · 3D는 앱 전역 PG3D(Three.js 0.160) · 음성은 PG_TTS(준비된 경우) → speechSynthesis(ko-KR) → 끄기.
   · v2 추가: 총 266문항 배지 · 출제 범위(전체/약점/2026 개정 집중/돌발·압박 연습/영역별/만화 연계)
     · v2.63 추가: oral-exam-bank.js v4 보강 42문항(R-66~72·S-28~30·T-64~93·A-39·E-32) 병합 — 총 266문항.
     · 빠른 학습 모달(🔍 오답·개정 팩트체크 62선 · 🧭 2026 개정 수치 치트시트 · 🗣️ 상황별 답변 틀).
   · 기존 3D 고사장(1인칭·통 드래그 추첨·3인 판정관·3분 타이머·카드/마이크 STT/자가채점)은 그대로.
   · 저장: IndexedDB parkgolf_oral3d_v1 (attempts · settings · notes) + localStorage 요약 미러.
   · v2.71 추가: 문제 뽑기 후 시험 시작(doFlipNext) → 화면 전체(100dvh) 몰입 구술시험장(body.o3-fs · #o3Stage fixed) ·
     상단 슬림 바(← 나가기 · 문항 N/M · ⏱ 남은 시간 · 🔊 음성 On/Off) · 질문 자막 띠 · 하단 고정 조작 바(다시 듣기 · 🎤 답변/채점 · 다음 문항) ·
     ① 종료 10초 전 타이머 붉은 펄스 + Web Audio 부드러운 시계 틱 · ② 답변 중 판정관 미세 끄덕임 · ③ 종료 직후 '놓친 키워드 한 줄' 복습 카드.
   · v2.73 추가: 🎙️ 성우 선택 — 기본(심사위원별 고정) · v1~v5(성우 5명 통일) · 🔀 매 문항 자동 교체(직전 성우와 겹치지 않음) ·
     모범답안 듣기 목소리(위 선택 따라가기 / v1~v5 개별) · 🔊 미리듣기 · 전체화면 상단 [🎙️] 팝오버로 시험 중 즉시 전환 ·
     폰 기본 speechSynthesis 는 한국어 음성 여럿이면 남/여를 매핑하고 1개면 pitch·rate 로 개성을 준다. 저장: pg_oral3d_settings_v1(voice·modelVoice).
   · 외부 3D 모델·MP3 없음 — 모든 메시·텍스처는 코드로 만듭니다.
   ========================================================================== */
(function () {
  "use strict";
  if (window.ORAL3D) return;

  var VER = "2.00";
  var DB_NAME = "parkgolf_oral3d_v1", DB_VER = 1;
  var LS_SUM = "pg_oral3d_summary_v1", LS_SET = "pg_oral3d_settings_v1";
  var PASS_LINE = 70;
  var COMIC_IDS = ["R-01", "R-03", "R-05", "R-11", "S-01", "S-03", "E-05", "E-06", "A-06"];
  var MOOD_LABEL = { mild: "😊 온화", standard: "🙂 표준", pressure: "😤 실전 압박" };
  var MODE_LABEL = { card: "🃏 핵심 구술 카드", mic: "🎤 마이크", self: "🗣 자가채점" };
  var SCOPE_LABEL = { all: "전체 실전 모의", weak: "약점 집중", rev: "2026 개정 집중", press: "돌발·압박 연습", comic: "만화 연계", a1: "① 경기규칙", a2: "② 용구·규격", a3: "③ 지도법", a4: "④ 안전·응급", a5: "⑤ 윤리·태도" };
  var GRADE_LABEL = { high: "🏅 우수 합격", pass: "✅ 합격", near: "🟡 아쉽게 불합격", fail: "❌ 불합격" };
  var CUES = ["정의", "처리", "벌타·주의", "지도자 한마디"];
  var OPTS = {
    mood: [["mild", "😊 온화"], ["standard", "🙂 표준"], ["pressure", "😤 실전 압박"]],
    answerMode: [["card", "🃏 핵심 구술 카드"], ["mic", "🎤 마이크로 말하기"], ["self", "🗣 말로 답하고 자가채점"]],
    scope: [["all", "전체 실전 모의"], ["weak", "약점 집중"], ["rev", "2026 개정 집중"], ["press", "돌발·압박 연습"], ["comic", "만화 연계"], ["a1", "① 경기규칙"], ["a2", "② 용구·규격"], ["a3", "③ 지도법"], ["a4", "④ 안전·응급"], ["a5", "⑤ 윤리·태도"]],
    probe: [["on", "켜기 · 문항마다 1개"], ["off", "끄기"]],
    sound: [["ai", "🤖 AI 성우 → 폰 성우"], ["device", "📱 폰 기본 성우"], ["off", "🔇 끄기 (자막만)"]],
    view: [["3d", "🎭 3D 고사장"], ["2d", "🙈 간단 뽑기(2D)"]]
  };
  var DEF_SET = { no: "0001", name: "", mood: "standard", answerMode: "card", scope: "all", probe: "on", sound: "ai", view: "3d", voice: "default", modelVoice: "same" };

  var BANK = null, QS = [], QMAP = {}, ALIAS = [], JUDGES = [], CMT = {}, LINES = {}, VERDICT = {}, SAY = {}, AREAS = {};
  var FACTS = null, CHEAT = null, FRAMES = null, TIMEPLAN = null, PRESSURE = null, SUDDEN = null, TEMPLATES = null, SUDDEN50 = null, PLINES = null;
  var S = {
    on: true, booted: false, stage: "lobby", settings: null, sess: null, lastResult: null,
    attempts: [], notes: [], pendingQuick: null, quickQ: null,
    consent: false, recordsOpen: false, loading: false, study: null,
    fs: false, fsScroll: 0, fsEscBound: false, exitConfirm: false, lastSoundOn: null,
    voiceCur: null, voicePrev: null, pvIdx: -1, lastSpeak: null, lastDev: null, vpopOpen: false
  };
  var D = {
    ok: false, failed: false, anim: 0,
    T: null, renderer: null, scene: null, camera: null, controls: null, canvas: null, wrap: null,
    examiners: [], pickables: [], drawnCards: [], slotAnims: [],
    jstate: "idle", jfocus: 0,
    view: "fp", yaw: 0, pitch: -0.25, fpY: 1.18, fpDip: 0,
    vp: { pos: null, look: null }, vpGoal: null,
    timerCanvas: null, timerCtx: null, timerTex: null, timerSec: -1,
    sand: null, sandBase: 0.06, visible: true, raf: 0, lastNow: 0,
    io: null, readyHooked: false, wasm: false, tickCount: 0, microCnt: 0
  };

  /* ---------------------------------------------------------------- 유틸 */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function clamp01(v) { return clamp(v, 0, 1); }
  function pad2(n) { return n < 10 ? "0" + n : "" + n; }
  function fmtT(sec) { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 60) + ":" + pad2(sec % 60); }
  function toast(m) { try { if (typeof window.showToast === "function") { window.showToast(m); return; } } catch (e) {} try { console.log("[or3d] " + m); } catch (e2) {} }
  function vibe(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  function todayStr() { var d = new Date(); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()); }

  /* ---------------------------------------------------------------- 저장 (IndexedDB + localStorage 미러) */
  var idbP = null;
  function idbOpen() {
    if (idbP) return idbP;
    idbP = new Promise(function (res) {
      try {
        if (!window.indexedDB) { res(null); return; }
        var rq = indexedDB.open(DB_NAME, DB_VER);
        rq.onupgradeneeded = function () {
          var db = rq.result;
          if (!db.objectStoreNames.contains("attempts")) db.createObjectStore("attempts", { keyPath: "id" });
          if (!db.objectStoreNames.contains("settings")) db.createObjectStore("settings", { keyPath: "k" });
          if (!db.objectStoreNames.contains("notes")) db.createObjectStore("notes", { keyPath: "keyword" });
        };
        rq.onsuccess = function () { res(rq.result); };
        rq.onerror = function () { res(null); };
        rq.onblocked = function () { res(null); };
      } catch (e) { res(null); }
    });
    return idbP;
  }
  function idbPut(store, val) {
    return idbOpen().then(function (db) {
      if (!db) return false;
      return new Promise(function (res) {
        try { var tx = db.transaction(store, "readwrite"); tx.objectStore(store).put(val); tx.oncomplete = function () { res(true); }; tx.onerror = function () { res(false); }; tx.onabort = function () { res(false); }; }
        catch (e) { res(false); }
      });
    }).catch(function () { return false; });
  }
  function idbAll(store) {
    return idbOpen().then(function (db) {
      if (!db) return [];
      return new Promise(function (res) {
        try {
          var tx = db.transaction(store, "readonly"), out = [], rq = tx.objectStore(store).openCursor();
          rq.onsuccess = function () { var c = rq.result; if (c) { out.push(c.value); c.continue(); } else { res(out); } };
          rq.onerror = function () { res([]); };
        } catch (e) { res([]); }
      });
    }).catch(function () { return []; });
  }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function mirrorSummary() {
    var a = S.attempts.slice(0, 20).map(function (r) { return { id: r.id, at: r.at, score: r.score, pass: r.pass, grade: r.grade, mode: r.mode, answerMode: r.answerMode, scope: r.scope, duration: r.duration }; });
    var n = S.notes.slice(0, 30).map(function (x) { return { keyword: x.keyword, questionId: x.questionId, count: x.count, lastAt: x.lastAt }; });
    lsSet(LS_SUM, { at: new Date().toISOString(), attempts: a, notes: n });
  }
  function saveSettings() {
    lsSet(LS_SET, S.settings);
    try { idbPut("settings", { k: "main", v: S.settings }).catch(function () {}); } catch (e) {}
  }
  function loadLocal() {
    var st = lsGet(LS_SET, null);
    S.settings = {};
    var k; for (k in DEF_SET) S.settings[k] = DEF_SET[k];
    if (st && typeof st === "object") { for (k in DEF_SET) if (typeof st[k] === "string") S.settings[k] = st[k]; }
    if (!/^\d{1,6}$/.test(S.settings.no || "")) S.settings.no = "0001";
    if (S.settings.voice !== "default" && S.settings.voice !== "shuffle" && !VOICE_DEF[S.settings.voice]) S.settings.voice = "default";
    if (S.settings.modelVoice !== "same" && !VOICE_DEF[S.settings.modelVoice]) S.settings.modelVoice = "same";
    var sum = lsGet(LS_SUM, null);
    if (sum && Array.isArray(sum.attempts)) S.attempts = sum.attempts.slice();
    if (sum && Array.isArray(sum.notes)) S.notes = sum.notes.slice();
  }
  function refreshStore() {
    return Promise.all([idbAll("attempts"), idbAll("notes")]).then(function (r) {
      if (r[0] && r[0].length) S.attempts = r[0].sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
      if (r[1] && r[1].length) S.notes = r[1].sort(function (a, b) { return (b.count || 0) - (a.count || 0); });
      mirrorSummary();
    }).catch(function () {});
  }

  /* ---------------------------------------------------------------- 문제은행 */
  function bootBank() {
    BANK = window.ORAL3D_BANK || null;
    if (!BANK || !BANK.questions) return false;
    QS = BANK.questions; QMAP = {};
    QS.forEach(function (q) { QMAP[q.id] = q; });
    ALIAS = BANK.alias || []; JUDGES = BANK.judges || []; CMT = BANK.comments || {}; LINES = BANK.lines || {}; VERDICT = BANK.verdict || {}; SAY = BANK.say || {}; AREAS = BANK.areas || {};
    FACTS = BANK.facts || null; CHEAT = BANK.cheat || null; FRAMES = BANK.frames || null; TIMEPLAN = BANK.timeplan || null;
    PRESSURE = BANK.pressure || null; SUDDEN = BANK.sudden || null; TEMPLATES = BANK.templates || null; SUDDEN50 = BANK.sudden50 || null; PLINES = BANK.pressureLines || null;
    return true;
  }
  function boxOf(q) { var p = String(q.id || "").charAt(0); return (p === "R" || p === "S") ? "규정" : "지도방법"; }
  function areaCode(q) { var m = String(q.area || "").match(/[①②③④⑤]/); return m ? m[0] : "①"; }
  function areaKey(q) { return ({ "①": "a1", "②": "a2", "③": "a3", "④": "a4", "⑤": "a5" })[areaCode(q)] || "a1"; }
  function judgeFor(q) {
    var p = String(q.id || "").charAt(0);
    if (p === "R" || p === "S") return 0;
    if (p === "T") return 1;
    return 2;
  }
  function norm(s) { return String(s == null ? "" : s).toLowerCase().replace(/[\s.,·:;'"`()\[\]{}<>~!?\-_\/\\|+]/g, ""); }
  function aliasVariants(text) {
    var out = [text];
    for (var i = 0; i < ALIAS.length; i++) {
      var g = ALIAS[i];
      for (var j = 0; j < g.length; j++) {
        if (norm(text).indexOf(norm(g[j])) >= 0) { for (var k = 0; k < g.length; k++) if (out.indexOf(g[k]) < 0) out.push(g[k]); break; }
      }
    }
    return out;
  }
  function kwHit(kwText, utterance) {
    var nt = norm(utterance);
    if (!nt) return false;
    var vars = aliasVariants(kwText);
    for (var v = 0; v < vars.length; v++) {
      var toks = String(vars[v]).split(/[\s·,\/]+/).filter(function (t) { return norm(t).length >= 1; });
      if (!toks.length) continue;
      var all = true;
      for (var t = 0; t < toks.length; t++) {
        var tt = norm(toks[t]);
        if (tt && nt.indexOf(tt) < 0) { all = false; break; }
      }
      if (all) return true;
    }
    return false;
  }
  function weakAreas() {
    var w = {}; S.notes.forEach(function (n) { var q = QMAP[n.questionId]; if (q) { var k = areaKey(q); w[k] = (w[k] || 0) + (n.count || 1); } });
    return w;
  }
  var PRESS_RE = /압박|돌발|상황|사례|함정|반례|비교/;
  var REV_RE = /개정/;
  function isScope(q, scope) {
    if (scope === "rev") return REV_RE.test(q.freq || "");
    if (scope === "press") return PRESS_RE.test((q.freq || "") + " " + (q.topic || ""));
    if (scope === "comic") return COMIC_IDS.indexOf(q.id) >= 0;
    if (/^a[1-5]$/.test(scope)) return areaKey(q) === scope;
    return true;
  }
  function scopeMatch(q, scope) {
    if (!scope || scope === "all" || scope === "weak") return true;
    return isScope(q, scope);
  }
  function scopeCount(scope) { var n = 0; QS.forEach(function (q) { if (isScope(q, scope)) n++; }); return n; }
  function scopeOpts() {
    var n = QS.length || 0;
    return [["all", "전체 " + n + "문항 · 실전 모의"], ["weak", "약점 집중"], ["rev", "2026 개정 집중 " + scopeCount("rev")], ["press", "돌발·압박 연습 " + scopeCount("press")],
      ["comic", "만화 연계 " + scopeCount("comic")], ["a1", "① 경기규칙"], ["a2", "② 용구·규격"], ["a3", "③ 지도법"], ["a4", "④ 안전·응급"], ["a5", "⑤ 윤리·태도"]];
  }
  function recentIds() {
    var ids = {};
    S.attempts.slice(0, 2).forEach(function (a) { (a.questions || []).forEach(function (q) { if (q && q.id) ids[q.id] = 1; }); });
    return ids;
  }
  function weightedPick(pool, n) {
    var w = {}, out = [];
    var weak = weakAreas(), recent = recentIds();
    pool.forEach(function (q) {
      var x = 1;
      if (S.settings.scope === "weak" || S.settings.scope === "all") { var wa = weak[areaKey(q)] || 0; if (wa > 0) x *= 1 + Math.min(3, wa); }
      if (recent[q.id]) x *= 0.25;
      if (/2026 기출/.test(q.freq || "")) x *= 1.35;
      if (q.comicLink) x *= 1.1;
      w[q.id] = x;
    });
    var usedTopic = {};
    for (var c = 0; c < n; c++) {
      var cand = pool.filter(function (q) { return out.indexOf(q) < 0; });
      if (!cand.length) break;
      var noDup = cand.filter(function (q) { return !usedTopic[q.topic]; });
      if (noDup.length) cand = noDup;
      var tot = 0; cand.forEach(function (q) { tot += w[q.id] || 1; });
      var r = Math.random() * tot, pick = cand[cand.length - 1];
      for (var i = 0; i < cand.length; i++) { r -= (w[cand[i].id] || 1); if (r <= 0) { pick = cand[i]; break; } }
      out.push(pick); usedTopic[pick.topic] = 1;
    }
    return out;
  }
  function buildBin(box) {
    var sc = S.settings.scope;
    var pool = QS.filter(function (q) { return boxOf(q) === box && scopeMatch(q, sc); });
    var note = "";
    if (sc === "weak") { var weak = weakAreas(); if (!Object.keys(weak).length) { pool = QS.filter(function (q) { return boxOf(q) === box; }); note = "아직 약점 기록이 없어 전체에서 뽑습니다"; } }
    if (pool.length < 4) {
      var all = QS.filter(function (q) { return boxOf(q) === box; });
      var extra = all.filter(function (q) { return pool.indexOf(q) < 0; });
      extra.sort(function () { return Math.random() - 0.5; });
      pool = pool.concat(extra).slice(0, Math.max(4, pool.length));
      if (pool.length >= 4 && all.length > 0) note = "이 범위에는 " + box + " 문제가 적어 전체에서 함께 뽑습니다";
    }
    var picked = weightedPick(pool, 4);
    for (var i = picked.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = picked[i]; picked[i] = picked[j]; picked[j] = t; }
    return { cards: picked.map(function (q, i) { return { box: box, slot: i, q: q, drawn: false }; }), note: note };
  }
  function weakHint() {
    var w = weakAreas(), best = "", bn = 0; for (var k in w) if (w[k] > bn) { bn = w[k]; best = k; }
    return best ? AREAS[({ a1: "①", a2: "②", a3: "③", a4: "④", a5: "⑤" })[best]] : "";
  }

  /* ---------------------------------------------------------------- 음성 */
  /* v2.73 : 성우 5명 — v124-k7f9m2.html STRATEGY_VOICES · pg-tts.js VOICE_MAP 과 같은 키·이름·설명 */
  var VOICE_KEYS = ["v1", "v2", "v3", "v4", "v5"];
  var VOICE_DEF = {
    v1: { k: "v1", emo: "🎙️", name: "차분한 아나운서", g: "남", sex: "m", rate: 0.95, pitch: 0.68, d: "인준 · 낮고 차분하게" },
    v2: { k: "v2", emo: "🌿", name: "다정한 여 코치", g: "여", sex: "f", rate: 0.97, pitch: 1.12, d: "선희 · 부드럽고 또렷하게" },
    v3: { k: "v3", emo: "🏌️", name: "묵직한 베테랑", g: "남", sex: "m", rate: 0.85, pitch: 0.55, d: "인준 · 아주 느리고 낮게" },
    v4: { k: "v4", emo: "⛳", name: "활기찬 필드 캐디", g: "남", sex: "m", rate: 1.04, pitch: 0.74, d: "인준 · 밝고 경쾌하게" },
    v5: { k: "v5", emo: "☀️", name: "밝은 안내 성우", g: "여", sex: "f", rate: 1.00, pitch: 1.26, d: "엠마 · 환하고 또박또박" }
  };
  var VOICE_PREVIEW_TXT = "안녕하십니까. 지금부터 구술시험을 시작하겠습니다.";
  var sayTok = 0;
  function vDef(key) { return VOICE_DEF[key] || null; }
  function vName(key) { var d = vDef(key); return d ? (d.emo + " " + d.name) : ""; }
  function voiceMode() { var v = S.settings && S.settings.voice; return (v === "shuffle" || VOICE_DEF[v]) ? v : "default"; }
  function modelPref() { var v = S.settings && S.settings.modelVoice; return VOICE_DEF[v] ? v : "same"; }
  function pickShuffle(avoid) { var pool = VOICE_KEYS.filter(function (k) { return k !== avoid; }); return pool[Math.floor(Math.random() * pool.length)]; }
  function curShuffleKey() { if (!S.voiceCur || !VOICE_DEF[S.voiceCur]) { S.voiceCur = pickShuffle(S.voicePrev); S.voicePrev = null; } return S.voiceCur; }
  /* 문항·회차가 바뀔 때마다 직전 성우와 겹치지 않는 다음 성우로 */
  function rotateShuffle() {
    if (voiceMode() !== "shuffle") return null;
    var prev = S.voiceCur || S.voicePrev || null;
    var next = pickShuffle(prev);
    S.voicePrev = prev; S.voiceCur = next;
    return next;
  }
  /* v2.73 : 단일 성우 해석 헬퍼 — role: "judge"(심사위원별 고정·질문) · "sys"(인사·안내·시간) · "model"(모범답안) */
  function resolveVoice(role, fallbackKey) {
    var mode = voiceMode();
    if (role === "model") {
      var mv = modelPref();
      if (mv !== "same") return mv;
      if (mode === "default") return VOICE_DEF[fallbackKey] ? fallbackKey : "v4";
      if (mode === "shuffle") return curShuffleKey();
      return mode;
    }
    if (mode === "default") return VOICE_DEF[fallbackKey] ? fallbackKey : "v1";
    if (mode === "shuffle") return curShuffleKey();
    return mode;
  }
  function soundOn() { return S.sess ? S.sess.sound !== "off" : S.settings.sound !== "off"; }
  function enginePref() { return S.sess ? S.sess.sound : ((S.settings && S.settings.sound) || "ai"); }
  function aiReady() { try { return !!(window.PG_TTS && window.PG_TTS.trySpeak && window.PG_TTS.ready && window.PG_TTS.ready() && window.PG_TTS.engine && window.PG_TTS.engine() === "ai"); } catch (e) { return false; } }
  function useAiNow(force) { var p = enginePref(); return (p === "ai" || (!!force && p === "off")) && aiReady(); }
  function previewUsesAi() { return useAiNow(true); }
  /* 폰 기본 speechSynthesis — 한국어 음성이 여럿이면 남/여 등 다른 음성을 매핑, 1개뿐이면 pitch·rate 차이를 크게 준다 */
  function koVoices() {
    var out = [];
    try { var vs = (window.speechSynthesis && window.speechSynthesis.getVoices) ? (window.speechSynthesis.getVoices() || []) : []; for (var i = 0; i < vs.length; i++) { if (/ko/i.test(vs[i].lang || "")) out.push(vs[i]); } } catch (e) {}
    return out;
  }
  function guessSex(v) {
    var n = String((v && v.name) || "").toLowerCase();
    if (/female|woman|girl|여성|여자|sunhi|yuna|heami|seoyeon|지민|서연/.test(n)) return "f";
    if (/male|\bman\b|boy|남성|남자|injoon|gook|chol|hyunwoo|minjun/.test(n)) return "m";
    return "";
  }
  function deviceProfile(key, list) {
    var def = VOICE_DEF[key] || VOICE_DEF.v1;
    var ki = Math.max(0, VOICE_KEYS.indexOf(def.k));
    list = list || koVoices();
    var voice = null, matched = false, i;
    if (list.length) {
      var m = [], f = [];
      for (i = 0; i < list.length; i++) { var g = guessSex(list[i]); if (g === "m") m.push(list[i]); else if (g === "f") f.push(list[i]); }
      var pool = def.sex === "f" ? f : m;
      if (pool.length) { matched = true; voice = pool[ki % pool.length]; }
      else if (list.length >= 2) {
        var p2 = list.filter(function (v, ix) { return ((ix % 2) === 1) === (def.sex === "f"); });
        if (!p2.length) p2 = list;
        voice = p2[ki % p2.length];
      } else voice = list[0];
    }
    var pitch = def.pitch;
    if (matched && list.length >= 2) pitch = Math.round((1 + (pitch - 1) * 0.35) * 100) / 100;
    return { voice: voice, pitch: pitch, rate: def.rate, multi: list.length >= 2 };
  }
  function deviceSpeak(text, key, mul, onend) {
    var prof = deviceProfile(key);
    var dur = Math.min(9000, 500 + String(text).length * 150);
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) { setTimeout(function () { try { if (onend) onend(); } catch (e) {} }, Math.min(4000, dur)); return; }
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text || ""));
      u.lang = "ko-KR"; u.pitch = Math.max(0.1, Math.min(2, prof.pitch)); u.rate = Math.max(0.6, Math.min(2, prof.rate * (typeof mul === "number" ? mul : 1)));
      if (prof.voice) u.voice = prof.voice;
      S.lastDev = { pitch: u.pitch, rate: u.rate, voiceName: prof.voice ? prof.voice.name : "", multi: prof.multi };
      var done = false; u.onend = function () { if (!done) { done = true; if (onend) onend(); } };
      u.onerror = function () { if (!done) { done = true; if (onend) onend(); } };
      window.speechSynthesis.speak(u);
    } catch (e) { setTimeout(function () { if (onend) onend(); }, 600); }
  }
  function paintVoiceNow(key) {
    var el = $("o3BubVoice");
    if (el) { var d = vDef(key); if (d) { el.textContent = d.emo + " " + d.name; el.title = d.g + " · " + d.d; el.hidden = false; } else { el.hidden = true; } }
    if (S.vpopOpen) { var n = $("o3FsVoiceNow"); if (n) n.textContent = voiceNowLine(); }
  }
  function speakLine(text, key, mul, onend, force) {
    var token = ++sayTok;
    var fin = function () { if (token === sayTok && onend) { try { onend(); } catch (e) {} } };
    paintVoiceNow(key);
    if (!soundOn() && !force) { setTimeout(fin, 450); return; }
    var ok = false;
    if (useAiNow(force)) {
      try { ok = window.PG_TTS.trySpeak(text, { voiceKey: key, speedMul: mul, onend: fin, onfallback: function () { deviceSpeak(text, key, mul, fin); } }); } catch (e) { ok = false; }
    }
    if (!ok) deviceSpeak(text, key, mul, fin);
    var d = vDef(key);
    S.lastSpeak = { key: d ? key : "", name: d ? d.name : "", text: String(text || "").slice(0, 80), engine: ok ? "ai" : "device", at: Date.now() };
    if (!ok && S.lastDev) { S.lastSpeak.devPitch = S.lastDev.pitch; S.lastSpeak.devRate = S.lastDev.rate; S.lastSpeak.devVoice = S.lastDev.voiceName; S.lastSpeak.multi = S.lastDev.multi; }
    var est = Math.max(900, String(text).length * 185 / (mul || 1) + 1200);
    setTimeout(fin, est + 5000);
  }
  function stopSpeak() {
    sayTok++;
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    try { if (window.PG_TTS && window.PG_TTS.stop) window.PG_TTS.stop(); } catch (e2) {}
  }
  /* 🔊 미리듣기 — 현재 엔진(AI 준비 시 Supertonic, 아니면 폰 성우)·현재 성우로 짧은 구술 문장.
     기본이면 위원장→지도법→안전·태도 성우를 번갈아, shuffle 이면 다음 차례 성우를 들려준다. */
  function voicePreview() {
    stopSpeak();
    var mode = voiceMode(), key, note = "";
    if (mode === "shuffle") {
      rotateShuffle(); key = S.voiceCur; note = "🔀 자동 교체 다음 차례";
    } else if (VOICE_DEF[mode]) {
      key = mode;
    } else {
      var jv = [(JUDGES[0] || {}).voice || "v3", (JUDGES[1] || {}).voice || "v1", (JUDGES[2] || {}).voice || "v5"];
      S.pvIdx = (S.pvIdx + 1) % 3; key = jv[S.pvIdx];
      note = ((JUDGES[S.pvIdx] || {}).name || "") + " · 기본";
    }
    if (!VOICE_DEF[key]) key = "v1";
    var def = VOICE_DEF[key];
    speakLine(VOICE_PREVIEW_TXT, key, 1.0, null, true);
    toast("🔊 미리듣기 — " + def.emo + " " + def.name + (note ? " (" + note + ")" : "") + " · " + (previewUsesAi() ? "🤖 AI 성우" : "📱 폰 성우"));
    return key;
  }

  /* ---------------------------------------------------------------- 세션 */
  function moodMul() { return S.sess && S.sess.mood === "pressure" ? 1.05 : (S.sess && S.sess.mood === "mild" ? 0.92 : 1.0); }
  function judgeSpeak(j, text, cb) {
    var jd = JUDGES[j] || JUDGES[0];
    var vk = resolveVoice("judge", jd.voice);
    var mul = (voiceMode() === "default" ? (jd.mul || 1) : 1) * moodMul();
    if (D.ok && D.examiners[j]) D.examiners[j].mouthUntil = performance.now() + Math.max(500, text.length * 165 / mul);
    speakLine(text, vk, mul, cb);
  }
  function bubble(j, text) {
    var b = $("o3Bubble"), w = $("o3BubWho"), t = $("o3BubTxt");
    if (!b || !w || !t) return;
    if (text == null) { b.hidden = true; return; }
    var jd = JUDGES[j] || JUDGES[0];
    w.textContent = (j === "sys") ? "안내 음성" : jd.name; t.textContent = text; b.hidden = false;
    b.style.borderColor = (j === "sys") ? "#8c5812" : (j === 1 ? "#2f8a55" : j === 2 ? "#2f7fb8" : "#a9852f");
  }
  function buildQuickSession(qid) {
    var q = QMAP[qid]; if (!q) return null;
    S.settings.no = (S.settings.no || "0001");
    var sess = newSessBase(true);
    sess.qs = [makeQi(q, 0)];
    sess.drawn = [{ box: boxOf(q), q: q, slot: 0 }];
    sess.started = true; sess.quickTopic = q.topic;
    return sess;
  }
  function newSessBase(quick) {
    var st = S.settings;
    return {
      quick: !!quick, limit: quick ? 45 : 180, mood: st.mood || "standard", answerMode: st.answerMode || "card",
      scope: quick ? "comic" : (st.scope || "all"), probe: quick ? "on" : (st.probe || "on"), sound: st.sound || "ai",
      view: st.view === "2d" ? "2d" : "3d", no: st.no || "0001", name: st.name || "",
      qs: [], bins: { "규정": [], "지도방법": [] }, drawn: [], cur: -1, nextIdx: 0,
      started: false, timerOn: false, t0: 0, elapsed: 0, announced: {}, greetDone: false, undoUsed: false,
      finished: false, timeUsedSec: 0, result: null, notesDirty: [], startedAt: new Date(), micGreetText: ""
    };
  }
  function startSession(quickId) {
    stopSpeak(); stopMic();
    var sess;
    try {
      var inNo = $("o3No"), inNm = $("o3Name");
      if (inNo) { var nv = String(inNo.value || "").replace(/\D/g, "").slice(0, 6) || "0001"; S.settings.no = nv; }
      if (inNm) S.settings.name = String(inNm.value || "").trim().slice(0, 12);
      saveSettings();
    } catch (e) {}
    if (quickId) { sess = buildQuickSession(quickId); if (!sess) { toast("문항을 찾지 못했습니다."); return; } }
    else {
      sess = newSessBase(false);
      sess.bins["규정"] = buildBin("규정");
      sess.bins["지도방법"] = buildBin("지도방법");
      sess.binNote = [sess.bins["규정"].note, sess.bins["지도방법"].note].filter(Boolean).join(" · ");
    }
    S.sess = sess; S.lastResult = null; S.lastSoundOn = null;
    if (voiceMode() === "shuffle") rotateShuffle();
    resetJudges();
    if (sess.view === "3d") { if (!ensure3D()) { if (D.failed) { sess.view = "2d"; } } }
    if (sess.quick) {
      goStage("next");
      bubble(judgeFor(sess.qs[0].q), "45초 스프린트 — " + sess.qs[0].q.topic + ". 45초 안에 답해 보세요.");
      setJState("invite");
    } else {
      goStage("enter");
      var line = LINES.enter.replace("{no}", sess.no);
      setTimeout(function () { if (S.sess === sess && S.stage === "enter") { bubble(0, line); judgeSpeak(0, line); setJState("greet"); } }, 250);
    }
    paintStage();
  }

  function makeQi(q, idx) {
    return {
      q: q, idx: idx, box: boxOf(q), judge: judgeFor(q), revealAt: null, answerSec: 0, done: false, probeAsked: false,
      chips: null, comp: null,
      ans: { via: null, picks: [], unknown: false, text: "", interim: "", hits: [], red: [], selfChecks: [false, false, false, false, false], selfKw: [], submitted: false }
    };
  }
  function buildChips(qi) {
    var q = qi.q, arr = [], i;
    for (i = 0; i < q.keywords.length; i++) {
      arr.push({ id: "k" + i, kind: "k", i: i, text: q.keywords[i][0], w: q.keywords[i][1], bucket: Math.min(3, Math.floor(i * 4 / Math.max(1, q.keywords.length))) });
    }
    for (i = 0; i < (q.redFlags || []).length; i++) arr.push({ id: "r" + i, kind: "r", i: i, text: q.redFlags[i] });
    arr.push({ id: "L", kind: "L", text: "지도자로서 안전을 먼저 챙기고 규칙을 몸소 보여 주겠습니다" });
    var mood = S.sess ? S.sess.mood : "standard";
    if (mood === "mild") {
      var kw = arr.filter(function (c) { return c.kind === "k"; });
      var other = arr.filter(function (c) { return c.kind !== "k"; });
      for (i = other.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = other[i]; other[i] = other[j]; other[j] = t; }
      var out = kw.slice();
      other.forEach(function (c) { out.splice(Math.floor(Math.random() * (out.length + 1)), 0, c); });
      arr = out;
    } else {
      for (i = arr.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)); var tmp = arr[i]; arr[i] = arr[k]; arr[k] = tmp; }
    }
    qi.chips = arr;
    qi.ans.selfKw = q.keywords.map(function () { return false; });
    if (!qi.ans.via) qi.ans.via = (S.sess && S.sess.answerMode) || "card";
  }
  function chipById(qi, id) { for (var i = 0; i < qi.chips.length; i++) if (qi.chips[i].id === id) return qi.chips[i]; return null; }

  /* ---------------------------------------------------------------- 채점 */
  var PERSP = {
    chair: { kw: 1.25, red: 1.5, struct: 0.8, time: 1.0, att: 0.8, leader: 1.0 },
    coach: { kw: 1.0, red: 1.0, struct: 1.25, time: 1.0, att: 0.9, leader: 1.0 },
    safety: { kw: 0.9, red: 1.0, struct: 1.0, time: 1.1, att: 1.25, leader: 1.3 }
  };
  var LEADER_RE = /지도자|지도할|가르치|모범|칭찬|격려|존중|배려|안전을 먼저|안전.*먼저/;
  function computeComp(qi) {
    var q = qi.q, a = qi.ans, kw = q.keywords, N = kw.length, totalW = 0, i;
    for (i = 0; i < N; i++) totalW += kw[i][1];
    var hitIdx = [], redIdx = [], hitW = 0, via = a.via || "card";
    if (via === "card") {
      a.picks.forEach(function (id) { var c = chipById(qi, id); if (!c) return; if (c.kind === "k") { if (hitIdx.indexOf(c.i) < 0) hitIdx.push(c.i); } else if (c.kind === "r") { if (redIdx.indexOf(c.i) < 0) redIdx.push(c.i); } });
    } else if (via === "mic") {
      for (i = 0; i < N; i++) if (kwHit(kw[i][0], a.text)) hitIdx.push(i);
      for (i = 0; i < (q.redFlags || []).length; i++) { var rf = q.redFlags[i]; if (norm(a.text).indexOf(norm(rf)) >= 0) redIdx.push(i); }
    } else {
      for (i = 0; i < N; i++) if (a.selfKw && a.selfKw[i]) hitIdx.push(i);
    }
    for (i = 0; i < hitIdx.length; i++) hitW += kw[hitIdx[i]][1];
    var kwRate = totalW ? clamp01(hitW / totalW) : 0;
    var struct = 0, nb = 0;
    if (via === "card") {
      var bk = {}; hitIdx.forEach(function (ix) { bk[Math.min(3, Math.floor(ix * 4 / Math.max(1, N)))] = 1; });
      nb = Object.keys(bk).length; struct = nb / 4;
      var asc = true; for (i = 1; i < hitIdx.length; i++) if (hitIdx[i] < hitIdx[i - 1]) asc = false;
      if (hitIdx.length >= 2 && asc) struct += 0.1;
      struct = clamp01(struct);
    } else if (via === "mic") {
      var bk2 = {}; hitIdx.forEach(function (ix) { bk2[Math.min(3, Math.floor(ix * 4 / Math.max(1, N)))] = 1; });
      nb = Object.keys(bk2).length; struct = clamp01(nb / 4 + (nb >= 3 ? 0.1 : 0));
    } else {
      var sc = a.selfChecks || [false, false, false, false, false];
      struct = clamp01((sc[0] ? 0.35 : 0) + (sc[1] ? 0.35 : 0) + (sc[2] ? 0.3 : 0));
    }
    var t = qi.answerSec || 0;
    var answered = qi.done || !!qi.comp;
    var time = (!answered || t <= 0) ? 0 : (t <= 45 ? 1 : t <= 60 ? 0.8 : t <= 90 ? 0.5 : 0.2);
    var att = 0, greeted = S.sess && S.sess.greetDone ? 1 : 0;
    if (via === "card") {
      var nPicked = hitIdx.length + redIdx.length;
      att = 0.3 * greeted + (nPicked >= 3 ? 0.2 : nPicked >= 1 ? 0.1 : 0) + (nPicked >= 1 ? 0.1 : 0) + (nb >= 2 ? 0.2 : nb >= 1 ? 0.1 : 0) + (a.unknown ? 0 : (nPicked >= 1 ? 0.2 : 0));
    } else if (via === "mic") {
      var wc = norm(a.text).length;
      att = 0.3 * greeted + (wc >= 30 ? 0.2 : wc >= 12 ? 0.1 : 0) + (wc >= 6 ? 0.1 : 0) + 0.2 + (wc >= 12 ? 0.2 : 0);
    } else {
      var sc2 = a.selfChecks || [];
      att = 0.3 * greeted + (a.submitted ? 0.2 : 0) + (a.submitted ? 0.1 : 0) + 0.2 * (sc2[3] ? 1 : 0.4) + 0.2 * (sc2[4] || hitIdx.length >= 2 ? 1 : 0.4);
    }
    att = clamp01(att);
    var leader = 0;
    if (via === "card") { if (a.picks.indexOf("L") >= 0) leader = 1; else hitIdx.forEach(function (ix) { if (LEADER_RE.test(kw[ix][0])) leader = 1; }); }
    else if (via === "mic") { leader = LEADER_RE.test(a.text) ? 1 : 0; }
    else { leader = (a.selfChecks && a.selfChecks[4]) || hitIdx.some(function (ix) { return LEADER_RE.test(kw[ix][0]); }) ? 1 : 0; }
    if (!answered) { att = 0; leader = 0; struct = 0; }
    var hits = hitIdx.map(function (ix) { return kw[ix][0]; });
    var missed = []; for (i = 0; i < N; i++) if (hitIdx.indexOf(i) < 0) missed.push(kw[i][0]);
    var redFlags = redIdx.map(function (ix) { return q.redFlags[ix]; });
    return { kwRate: kwRate, struct: struct, time: time, att: att, leader: leader, redN: redIdx.length, hits: hits, missed: missed, redFlags: redFlags, hitIdx: hitIdx, redIdx: redIdx, via: via, answered: answered };
  }
  function judgeScore25(c, p) {
    var s = 25 * (0.60 * Math.min(1, c.kwRate * p.kw) + 0.15 * Math.min(1, c.struct * p.struct) + 0.10 * Math.min(1, c.time * p.time) + 0.10 * Math.min(1, c.att * p.att) + 0.05 * Math.min(1, c.leader * p.leader)) - Math.min(3, c.redN * 1.5) * p.red;
    return clamp(s, 0, 25);
  }
  function tierOf(pct) { return pct >= 85 ? "high" : pct >= 70 ? "pass" : pct >= 65 ? "near" : "fail"; }
  function cmtFor(role, tier, miss) {
    var t = (CMT[role] || {})[tier] || "";
    return t.replace("{miss}", miss || "핵심 키워드");
  }
  function gradeAll() {
    var sess = S.sess, comps = [], i, j;
    for (i = 0; i < sess.qs.length; i++) { var qi = sess.qs[i]; if (!qi.comp) qi.comp = computeComp(qi); comps.push(qi.comp); }
    var judges = JUDGES.map(function (jd) {
      var tot = 0, byQ = comps.map(function (c) { var s = judgeScore25(c, PERSP[jd.role]); tot += s; return s; });
      return { role: jd.role, name: jd.name, tag: jd.tag, score: Math.round(tot), raw: tot, byQ: byQ };
    });
    var avg = (judges[0].raw + judges[1].raw + judges[2].raw) / 3;
    var score = Math.round(avg * 10) / 10;
    var res = { comps: comps, judges: judges, score: score, avgRaw: avg, pass: score >= PASS_LINE, quick: !!sess.quick };
    res.gradeKey = sess.quick ? "sprint" : tierOf(score);
    if (!sess.quick) {
      res.reg = Math.round(((judges[0].byQ[0] + judges[0].byQ[1] + judges[1].byQ[0] + judges[1].byQ[1] + judges[2].byQ[0] + judges[2].byQ[1]) / 3) * 10) / 10;
      res.guide = Math.round((score - res.reg) * 10) / 10;
      var attAvg = 0; comps.forEach(function (c) { attAvg += c.att; }); attAvg = attAvg / Math.max(1, comps.length);
      res.old = { reg: Math.round(res.reg * 40 / 50 * 10) / 10, guide: Math.round(res.guide * 40 / 50 * 10) / 10, att: Math.round(attAvg * 20) };
    }
    return res;
  }
  function perQuestionComment(qi, comp, judgeIdx) {
    var jd = JUDGES[judgeIdx];
    var sc = judgeScore25(comp, PERSP[jd.role]);
    var tier = sc >= 21.25 ? "high" : sc >= 17.5 ? "pass" : sc >= 16.25 ? "near" : "fail";
    var miss = comp.missed.length ? comp.missed[0] : "";
    var txt = cmtFor(jd.role, tier, miss);
    if (jd.role === "chair" && tier === "fail" && comp.redFlags.some(function (r) { return /공이 멈춘|멈춘 곳/.test(r); })) txt = "기준점을 공이 멈춘 곳으로 답했습니다. OB는 마지막으로 벗어난 지점입니다.";
    return txt;
  }

  /* ================================================================ 3D 고사장 (Three.js 0.160 절차형)
     금빛 심사장: 원목 책상 · 흰 테이블보 심사 책상 · 3인 판정관 · 초록/빨강 문제 통 · 3D 타이머 · 모래시계 */
  function cvTex(w, h, draw) {
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    var x = c.getContext("2d"); draw(x, w, h);
    var t = new D.T.CanvasTexture(c); try { t.colorSpace = D.T.SRGBColorSpace; } catch (e) {}
    t.anisotropy = 2; t.needsUpdate = true; return { tex: t, canvas: c, ctx: x };
  }
  function roundRect(x, X, Y, W, H, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
  function wrapText(x, text, cx, y, maxW, lineH, maxLines) {
    var words = String(text || "").split(/(\s+)/), line = "", lines = [], i, ch, cur;
    /* 한글은 글자 단위 줄바꿈 허용 */
    var chars = String(text || "").split("");
    cur = "";
    for (i = 0; i < chars.length; i++) {
      ch = chars[i];
      if (x.measureText(cur + ch).width > maxW && cur.length) { lines.push(cur); cur = ch; if (lines.length >= (maxLines || 99)) break; }
      else cur += ch;
    }
    if (cur && lines.length < (maxLines || 99)) lines.push(cur);
    for (i = 0; i < lines.length; i++) x.fillText(lines[i], cx - x.measureText(lines[i]).width / 2, y + i * lineH);
    return lines.length;
  }
  function disposeTex(o) { try { if (o && o.tex && o.tex.dispose) o.tex.dispose(); } catch (e) {} }

  function ensure3D() {
    if (D.ok) return true;
    if (D.failed) return false;
    var canvas = $("o3Canvas");
    if (!canvas) return false;
    if (!window.PG3D || !window.PG3D.THREE) {
      if (window.PG3D_FAIL) { D.failed = true; return false; }
      if (!D.readyHooked) {
        D.readyHooked = true;
        window.addEventListener("pg3d-ready", function () { if (S.sess && S.sess.view === "3d") { if (!ensure3D()) force2D("3D를 준비하지 못해 간단 뽑기(2D)로 바꿉니다."); else paintStage(); } });
        window.addEventListener("pg3d-fail", function () { D.failed = true; if (S.sess && S.sess.view === "3d") force2D("이 기기에서는 3D를 열지 못해 간단 뽑기(2D)로 진행합니다."); });
        setTimeout(function () { if (!D.ok && !D.failed && S.sess && S.sess.view === "3d" && S.stage !== "lobby") { D.failed = true; force2D("3D 연결이 늦어 간단 뽑기(2D)로 진행합니다."); } }, 6000);
      }
      return false;
    }
    try { init3D(canvas); D.ok = true; D.failed = false; } catch (e) { D.failed = true; try { console.log("[or3d] 3D 초기화 실패 " + e); } catch (e2) {} return false; }
    return D.ok;
  }
  function force2D(msg) {
    if (S.sess) S.sess.view = "2d";
    if (msg) toast(msg);
    try { paintStage(); } catch (e) {}
  }

  function init3D(canvas) {
    var T = window.PG3D.THREE; D.T = T; D.canvas = canvas; D.wrap = $("o3CvWrap");
    initBackTextures();
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: "default" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    try { renderer.outputColorSpace = T.SRGBColorSpace; } catch (e) {}
    D.renderer = renderer;
    var scene = new T.Scene(); scene.background = new T.Color(0x6b5744); D.scene = scene;
    var camera = new T.PerspectiveCamera(55, 1.2, 0.05, 60); D.camera = camera;
    D.raycaster = new T.Raycaster(); D.ndc = new T.Vector2();

    /* 조명 */
    var hemi = new T.HemisphereLight(0xfff3dd, 0x6d5a45, 0.95); scene.add(hemi);
    var amb = new T.AmbientLight(0xfff1d8, 0.25); scene.add(amb);
    var dir = new T.DirectionalLight(0xfff0d2, 1.35); dir.position.set(-2.4, 3.2, 2.4);
    dir.castShadow = true; dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.left = -3.2; dir.shadow.camera.right = 3.2; dir.shadow.camera.top = 3.2; dir.shadow.camera.bottom = -1.2; dir.shadow.camera.near = 0.4; dir.shadow.camera.far = 12;
    dir.shadow.bias = -0.0008; scene.add(dir);
    var fill = new T.PointLight(0xffe6c0, 0.55, 9, 1.6); fill.position.set(0, 2.3, 0.6); scene.add(fill);

    /* 방 */
    function mat(c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.86, metalness: 0.02 }, o || {})); }
    function box(w, h, d, c, x, y, z, o) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(c, o)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; }
    var woodTex = cvTex(256, 256, function (x) {
      x.fillStyle = "#a9794f"; x.fillRect(0, 0, 256, 256);
      for (var i = 0; i < 8; i++) { x.fillStyle = i % 2 ? "#9c6d45" : "#b08157"; x.fillRect(0, i * 32, 256, 32); x.fillStyle = "rgba(70,40,15,.35)"; x.fillRect(0, i * 32, 256, 1.5); }
      for (var k = 0; k < 90; k++) { x.fillStyle = "rgba(90,55,25,.12)"; x.fillRect((k * 37) % 256, (k * 61) % 256, 30, 1); }
    });
    try { woodTex.tex.wrapS = woodTex.tex.wrapT = T.RepeatWrapping; woodTex.tex.repeat.set(3, 3); } catch (e) {}
    var floorM = new T.Mesh(new T.PlaneGeometry(6.2, 5.6), new T.MeshStandardMaterial({ map: woodTex.tex, roughness: 0.8 })); floorM.rotation.x = -Math.PI / 2; floorM.position.set(0, 0, 0.2); floorM.receiveShadow = true; scene.add(floorM);
    var wallM = mat(0xf1e3c8, { roughness: 0.95 }); var backW = new T.Mesh(new T.PlaneGeometry(6.2, 2.9), wallM); backW.position.set(0, 1.45, -2.5); scene.add(backW);
    var leftW = new T.Mesh(new T.PlaneGeometry(5.6, 2.9), mat(0xe8d8ba)); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.1, 1.45, 0.2); scene.add(leftW);
    var rightW = leftW.clone(); rightW.rotation.y = -Math.PI / 2; rightW.position.x = 3.1; scene.add(rightW);
    var ceilM = new T.Mesh(new T.PlaneGeometry(6.2, 5.6), mat(0xfaf3e3)); ceilM.rotation.x = Math.PI / 2; ceilM.position.set(0, 2.9, 0.2); scene.add(ceilM);
    /* 벽 하단 목패널 */
    box(6.1, 0.9, 0.04, 0x8a5f3c, 0, 0.45, -2.48);
    /* 현판 */
    var banner = cvTex(1024, 128, function (x, w, h) {
      x.fillStyle = "#1e3326"; roundRect(x, 0, 0, w, h, 18); x.fill();
      x.strokeStyle = "#d8b45a"; x.lineWidth = 6; roundRect(x, 8, 8, w - 16, h - 16, 14); x.stroke();
      x.fillStyle = "#f4dc9e"; x.textAlign = "center"; x.textBaseline = "middle";
      x.font = "900 52px 'Noto Sans CJK KR','Malgun Gothic',sans-serif";
      x.fillText("2026 생활체육지도사 2급 파크골프 구술시험", w / 2, h / 2 + 2);
    });
    var banM = new T.Mesh(new T.PlaneGeometry(3.3, 0.41), new T.MeshBasicMaterial({ map: banner.tex })); banM.position.set(0, 2.22, -2.47); scene.add(banM);
    /* 창문(블라인드) */
    function windowAt(x0) {
      var w = cvTex(256, 300, function (x, ww, hh) {
        var g = x.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, "#fff8dd"); g.addColorStop(1, "#ffe9b8"); x.fillStyle = g; x.fillRect(0, 0, ww, hh);
        for (var y = 0; y < hh; y += 22) { x.fillStyle = "rgba(140,110,70,.28)"; x.fillRect(0, y, ww, 4); }
        x.strokeStyle = "#7a5a36"; x.lineWidth = 12; x.strokeRect(0, 0, ww, hh);
      });
      var m = new T.Mesh(new T.PlaneGeometry(1.05, 1.25), new T.MeshBasicMaterial({ map: w.tex })); m.position.set(x0, 1.78, -2.46); scene.add(m);
    }
    windowAt(-2.05); windowAt(2.05);
    /* 벽시계 */
    var clk = cvTex(128, 128, function (x) {
      x.fillStyle = "#fffaf0"; x.beginPath(); x.arc(64, 64, 60, 0, Math.PI * 2); x.fill(); x.strokeStyle = "#3a2408"; x.lineWidth = 6; x.stroke();
      x.strokeStyle = "#3a2408"; x.lineWidth = 5; x.beginPath(); x.moveTo(64, 64); x.lineTo(64, 28); x.stroke(); x.beginPath(); x.moveTo(64, 64); x.lineTo(90, 74); x.stroke();
      x.fillStyle = "#3a2408"; x.beginPath(); x.arc(64, 64, 5, 0, Math.PI * 2); x.fill();
    });
    var clkM = new T.Mesh(new T.CircleGeometry(0.22, 28), new T.MeshBasicMaterial({ map: clk.tex })); clkM.position.set(0.55, 2.62, -2.47); scene.add(clkM);

    /* 책상 — 수험생(원목) · 심사(흰 테이블보) */
    var deskTex = cvTex(256, 256, function (x) {
      x.fillStyle = "#b58555"; x.fillRect(0, 0, 256, 256);
      for (var k = 0; k < 140; k++) { x.fillStyle = "rgba(95,58,22,.10)"; x.fillRect((k * 43) % 256, (k * 29) % 256, 40, 2); }
    });
    var exDesk = new T.Mesh(new T.BoxGeometry(1.5, 0.05, 0.70), new T.MeshStandardMaterial({ map: deskTex.tex, roughness: 0.7 }));
    exDesk.position.set(0, 0.715, 1.25); exDesk.castShadow = true; exDesk.receiveShadow = true; scene.add(exDesk);
    box(1.42, 0.06, 0.08, 0x7a5230, 0, 0.68, 1.545); box(0.08, 0.69, 0.58, 0x7a5230, -0.66, 0.34, 1.25); box(0.08, 0.69, 0.58, 0x7a5230, 0.66, 0.34, 1.25);
    box(1.42, 0.06, 0.06, 0x7a5230, 0, 0.68, 0.955);
    var jDesk = box(3.3, 0.76, 0.7, 0x6d4a2a, 0, 0.38, -0.50);
    box(3.36, 0.05, 0.76, 0xf7f1e3, 0, 0.785, -0.50); /* 흰 테이블보 */
    box(3.36, 0.30, 0.03, 0xf1ead9, 0, 0.63, -0.135); /* 테이블보 앞자락 */
    jDesk.receiveShadow = true;

    /* 판정관 3인 */
    D.examiners = [];
    JUDGES.forEach(function (cfg, i) {
      var e = makeExaminer(T, cfg, i); scene.add(e.group); D.examiners.push(e);
    });
    /* 이름패 · 점수판 · 발광 링 · 3D 타이머 */
    JUDGES.forEach(function (cfg, i) {
      var e = D.examiners[i];
      var np = cvTex(384, 84, function (x, w, h) {
        x.fillStyle = "#fbf3dc"; roundRect(x, 0, 0, w, h, 10); x.fill();
        x.strokeStyle = cfg.ring; x.lineWidth = 7; roundRect(x, 4, 4, w - 8, h - 8, 8); x.stroke();
        x.fillStyle = "#3a2408"; x.textAlign = "center"; x.textBaseline = "middle";
        x.font = "900 34px 'Noto Sans CJK KR','Malgun Gothic',sans-serif";
        x.fillText(cfg.name + " · " + cfg.tag, w / 2, h / 2 + 2);
      });
      var npM = new T.Mesh(new T.PlaneGeometry(0.44, 0.095), new T.MeshBasicMaterial({ map: np.tex })); npM.position.set(cfg.x, 0.845, -0.215); npM.rotation.x = -0.78; scene.add(npM);
      e.nameMat = npM.material; e.nameTex = np;
      /* 점수판 */
      var sb = cvTex(192, 144, function (x, w, h) { drawScore(x, w, h, "?", cfg.ring, true); });
      var sbM = new T.Mesh(new T.PlaneGeometry(0.21, 0.155), new T.MeshBasicMaterial({ map: sb.tex })); sbM.position.set(cfg.x + 0.43, 0.845, -0.30); sbM.rotation.x = -0.62; scene.add(sbM);
      e.scoreBoard = sbM; e.scoreTex = sb;
      /* 발광 링 */
      var ring = new T.Mesh(new T.TorusGeometry(0.17, 0.013, 8, 36), new T.MeshBasicMaterial({ color: new T.Color(cfg.ring), transparent: true, opacity: 0.3 })); ring.rotation.x = Math.PI / 2; ring.position.set(cfg.x, 0.818, -0.255); scene.add(ring); e.ring = ring;
    });
    /* 3D 디지털 타이머 (위원장 책상 앞 오른쪽) */
    D.timerCanvas = document.createElement("canvas"); D.timerCanvas.width = 384; D.timerCanvas.height = 144;
    D.timerCtx = D.timerCanvas.getContext("2d");
    D.timerTex = new T.CanvasTexture(D.timerCanvas); try { D.timerTex.colorSpace = T.SRGBColorSpace; } catch (e) {}
    var tm = new T.Mesh(new T.PlaneGeometry(0.46, 0.172), new T.MeshBasicMaterial({ map: D.timerTex })); tm.position.set(0.72, 0.93, -0.34); tm.rotation.x = -0.42; scene.add(tm); D.timerMesh = tm;
    drawTimer3D("3:00", false);
    /* 모래시계 (수험생 책상 왼쪽 앞) */
    D.sand = makeHourglass(T, scene, -1.24, 0.812, -0.42);
    /* 삼각대 카메라 (판정관 뒤) */
    makeTripod(T, scene, 2.35, 0, -1.95);
    /* 쓰레기통/화분 소품 대신 화분 하나 */
    box(0.26, 0.3, 0.26, 0x8c5b3a, -2.55, 0.15, -2.2);
    var leaf = new T.Mesh(new T.SphereGeometry(0.32, 12, 10), mat(0x4f7a3a)); leaf.position.set(-2.55, 0.64, -2.2); leaf.scale.set(1, 1.25, 1); scene.add(leaf);

    /* 뽑은 카드 4자리 */
    D.drawnCards = []; D.slotAnims = []; D.pickables = [];
    D.slotPos = [-0.30, -0.10, 0.10, 0.30];
    D.slotX = D.slotPos; D.slotY = 0.757; D.slotZ = 1.16;
    for (var s = 0; s < 4; s++) {
      var cm = makeCardMesh(T, 0, GREEN_BACK, "규정", "?"); cm.group.position.set(D.slotX[s], D.slotY, D.slotZ); cm.group.rotation.x = CARD_FLAT_X; cm.group.visible = false; scene.add(cm.group); cm.slot = s; cm.inBin = false; cm.index = s;
      D.drawnCards.push(cm); D.pickables.push(cm.group);
    }
    /* 문제 통 2개 + 통 안 카드 8장 */
    D.binCards = { "규정": [], "지도방법": [] };
    var binDefs = [{ box: "규정", x: -0.36, color: 0x2f8a57, hex: "#1f6a44" }, { box: "지도방법", x: 0.36, color: 0xb03a2e, hex: "#8f2a1e" }];
    D.bins = {};
    binDefs.forEach(function (bd) {
      var g = new T.Group(); g.position.set(bd.x, 0.74, 1.00); scene.add(g);
      var wall = new T.Mesh(new T.CylinderGeometry(0.125, 0.11, 0.19, 26, 1, true), new T.MeshStandardMaterial({ color: bd.color, roughness: 0.6, side: T.DoubleSide })); wall.position.y = 0.095; wall.castShadow = true; g.add(wall);
      var base = new T.Mesh(new T.CircleGeometry(0.11, 26), mat(new T.Color(bd.color).multiplyScalar(0.7))); base.rotation.x = -Math.PI / 2; base.position.y = 0.006; g.add(base);
      var rim = new T.Mesh(new T.TorusGeometry(0.125, 0.011, 8, 30), mat(0xd9b45c, { metalness: 0.6, roughness: 0.35 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.192; g.add(rim);
      var lbl = cvTex(256, 80, function (x, w, h) { x.fillStyle = bd.hex; roundRect(x, 0, 0, w, h, 14); x.fill(); x.strokeStyle = "#f0d48a"; x.lineWidth = 5; roundRect(x, 4, 4, w - 8, h - 8, 12); x.stroke(); x.fillStyle = "#fff6dc"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 40px 'Noto Sans CJK KR','Malgun Gothic',sans-serif"; x.fillText(bd.box, w / 2, h / 2 + 2); });
      var lm = new T.Mesh(new T.PlaneGeometry(0.17, 0.053), new T.MeshBasicMaterial({ map: lbl.tex })); lm.position.set(0, 0.10, 0.118); lm.rotation.x = -0.25; g.add(lm);
      D.bins[bd.box] = { group: g, x: bd.x, z: 1.00 };
      var offs = [[-0.036, -0.016, -0.25, 0.25], [0.036, -0.016, 0.22, -0.2], [-0.036, 0.02, -0.15, -0.2], [0.036, 0.02, 0.18, 0.3]];
      for (var c = 0; c < 4; c++) {
        var card = makeCardMesh(T, bd.box === "규정" ? 0 : 1, bd.box === "규정" ? GREEN_BACK : RED_BACK, bd.box, "?");
        var bx = bd.x + offs[c][0], bz = 1.00 + offs[c][1], by = 0.875 + (c % 2) * 0.012;
        card.group.position.set(bx, by, bz); card.group.rotation.set(CARD_FLAT_X + 0.34, 0, offs[c][3]); card.home = { x: bx, y: by, z: bz, rx: CARD_FLAT_X + 0.34, rz: offs[c][3] };
        card.slot = c; card.box = bd.box; card.inBin = true; card.drawn = false;
        scene.add(card.group); D.binCards[bd.box].push(card); D.pickables.push(card.group);
      }
    });
    /* 수험생 이름표 (책상 앞) */
    var namePlate = cvTex(512, 108, function (x, w, h) {
      x.fillStyle = "#fbf3dc"; roundRect(x, 0, 0, w, h, 14); x.fill(); x.strokeStyle = "#b8963f"; x.lineWidth = 7; roundRect(x, 5, 5, w - 10, h - 10, 12); x.stroke();
      x.fillStyle = "#3a2408"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 44px 'Noto Sans CJK KR','Malgun Gothic',sans-serif";
      x.fillText(namePlateText(), w / 2, h / 2 + 4);
    });
    D.namePlate = new T.Mesh(new T.PlaneGeometry(0.46, 0.098), new T.MeshBasicMaterial({ map: namePlate.tex })); D.namePlate.position.set(0, 0.771, 1.455); D.namePlate.rotation.x = -Math.PI / 2 + 0.62; scene.add(D.namePlate); D.nameTex = namePlate;

    /* OrbitControls (전경 보기에서만) */
    try {
      if (window.PG3D.OrbitControls) {
        var oc = new window.PG3D.OrbitControls(camera, canvas);
        oc.enableDamping = true; oc.dampingFactor = 0.08; oc.enablePan = false; oc.enableZoom = false; oc.minPolarAngle = 0.6; oc.maxPolarAngle = 1.45; oc.rotateSpeed = 0.6; oc.enabled = false;
        D.controls = oc;
      }
    } catch (e) { D.controls = null; }

    /* 크기·이벤트·루프 */
    resize3D(); bindCanvas();
    if (window.ResizeObserver && D.wrap) { try { new ResizeObserver(function () { resize3D(); }).observe(D.wrap); } catch (e) {} }
    window.addEventListener("resize", function () { resize3D(); });
    window.addEventListener("orientationchange", function () { setTimeout(resize3D, 250); });
    if (window.IntersectionObserver && D.wrap) {
      try { D.io = new IntersectionObserver(function (es) { D.visible = !!(es[0] && es[0].isIntersecting); if (D.visible) startLoop(); }, { threshold: 0.04 }); D.io.observe(D.wrap); } catch (e) {}
    }
    document.addEventListener("visibilitychange", function () { if (!document.hidden) startLoop(); else stopSpeak(); });
    D.lastNow = performance.now();
    if (S.sess) applyDrawnCards3D(); /* 세션이 이미 있으면 카드 배치 재현 */
    startLoop();
  }
  var CARD_FLAT_X = -Math.PI / 2 + 0.30;
  var GREEN_BACK = null, RED_BACK = null;
  function initBackTextures() {
    if (GREEN_BACK) return;
    GREEN_BACK = cvTex(256, 344, function (x, w, h) {
      x.fillStyle = "#1f6a44"; roundRect(x, 0, 0, w, h, 16); x.fill(); x.strokeStyle = "#f0d48a"; x.lineWidth = 8; roundRect(x, 10, 10, w - 20, h - 20, 12); x.stroke();
      x.strokeStyle = "rgba(240,212,138,.4)"; x.lineWidth = 3; roundRect(x, 24, 24, w - 48, h - 48, 8); x.stroke();
      x.fillStyle = "#fff3d4"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 60px 'Noto Sans CJK KR','Malgun Gothic',sans-serif"; x.fillText("규정", w / 2, h / 2 - 42);
      x.font = "900 120px 'Noto Sans CJK KR','Malgun Gothic',sans-serif"; x.fillStyle = "#f0d48a"; x.fillText("?", w / 2, h / 2 + 62);
    });
    RED_BACK = cvTex(256, 344, function (x, w, h) {
      x.fillStyle = "#8f2a1e"; roundRect(x, 0, 0, w, h, 16); x.fill(); x.strokeStyle = "#f0d48a"; x.lineWidth = 8; roundRect(x, 10, 10, w - 20, h - 20, 12); x.stroke();
      x.strokeStyle = "rgba(240,212,138,.4)"; x.lineWidth = 3; roundRect(x, 24, 24, w - 48, h - 48, 8); x.stroke();
      x.fillStyle = "#fff3d4"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 46px 'Noto Sans CJK KR','Malgun Gothic',sans-serif"; x.fillText("지도방법", w / 2, h / 2 - 42);
      x.font = "900 120px 'Noto Sans CJK KR','Malgun Gothic',sans-serif"; x.fillStyle = "#f0d48a"; x.fillText("?", w / 2, h / 2 + 62);
    });
  }
  function namePlateText() {
    var s = S.sess || S.settings || {};
    var no = s.no || "0001", nm = s.name || "";
    return "수험번호 " + no + (nm ? " · " + nm : " · 수험생");
  }
  function drawTimer3D(txt, blink, hot) {
    var x = D.timerCtx; if (!x) return;
    x.fillStyle = hot ? "#2a0d05" : "#14100c"; roundRect(x, 0, 0, 384, 144, 18); x.fill();
    x.strokeStyle = hot ? "#ff8a3c" : "#5a4a2a"; x.lineWidth = 6; roundRect(x, 5, 5, 374, 134, 16); x.stroke();
    x.fillStyle = hot ? (blink ? "#fff0cc" : "#ff7a2c") : (blink ? "#ffd9a0" : "#ff5a3c"); x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 104px 'DejaVu Sans Mono',Consolas,monospace";
    x.fillText(txt, 192, 78);
    if (D.timerTex) D.timerTex.needsUpdate = true;
  }
  function drawScore(x, w, h, txt, ring, isQ) {
    x.fillStyle = isQ ? "#2a1d10" : "#fffaf0"; roundRect(x, 0, 0, w, h, 14); x.fill();
    x.strokeStyle = ring || "#d8b45a"; x.lineWidth = 8; roundRect(x, 5, 5, w - 10, h - 10, 12); x.stroke();
    x.fillStyle = isQ ? "#f0d48a" : "#3a2408"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 86px 'Noto Sans CJK KR','Malgun Gothic',sans-serif";
    x.fillText(String(txt), w / 2, h / 2 + 4);
  }
  function makeCardMesh(T, boxIdx, backCv, box, sym) {
    var geo = new T.PlaneGeometry(0.17, 0.23);
    var material = new T.MeshBasicMaterial({ map: backCv.tex, side: T.DoubleSide });
    var mesh = new T.Mesh(geo, material); mesh.castShadow = false;
    var group = new T.Group(); group.add(mesh);
    var card = { group: group, mesh: mesh, mat: material, tex: backCv, isBack: true, q: null, index: -1, slot: -1, box: box, flip: null };
    group.userData.card = card; mesh.userData.card = card;
    card.backTex = backCv; card.frontTex = null;
    return card;
  }
  function frontTextureFor(q, order, box) {
    var bc = box === "규정" ? "#1f6a44" : "#8f2a1e";
    return cvTex(512, 688, function (x, w, h) {
      x.fillStyle = "#fffaf0"; roundRect(x, 0, 0, w, h, 22); x.fill();
      x.fillStyle = bc; roundRect(x, 0, 0, w, 122, 22); x.fill(); x.fillRect(0, 96, w, 26);
      x.strokeStyle = "#d8b45a"; x.lineWidth = 8; roundRect(x, 10, 10, w - 20, h - 20, 16); x.stroke();
      x.fillStyle = "#fff6dc"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 50px 'Noto Sans CJK KR','Malgun Gothic',sans-serif";
      x.fillText(box + " · " + order + "번", w / 2, 62);
      x.fillStyle = "#2b2114"; x.font = "900 46px 'Noto Sans CJK KR','Malgun Gothic',sans-serif"; x.textAlign = "left";
      wrapText(x, q.question, w / 2, 214, 428, 64, 6);
      x.fillStyle = "#8c5812"; x.font = "800 30px 'Noto Sans CJK KR','Malgun Gothic',sans-serif"; x.textAlign = "center";
      x.fillText("— " + q.topic + " —", w / 2, h - 86);
      x.fillStyle = "#7a6a52"; x.font = "800 26px 'Noto Sans CJK KR','Malgun Gothic',sans-serif"; x.fillText(q.freq || "", w / 2, h - 44);
    });
  }
  function applyDrawnCards3D() {
    if (!D.ok || !S.sess) return;
    var i;
    ["규정", "지도방법"].forEach(function (box) {
      var arr = D.binCards[box] || [];
      for (var k = 0; k < arr.length; k++) { var c = arr[k]; c.drawn = false; c.group.visible = true; c.group.position.set(c.home.x, c.home.y, c.home.z); c.group.rotation.set(c.home.rx, 0, c.home.rz); c.group.scale.set(1, 1, 1); }
    });
    for (i = 0; i < D.drawnCards.length; i++) { var dc0 = D.drawnCards[i]; dc0.group.visible = false; dc0.group.scale.set(1, 1, 1); }
    (S.sess.drawn || []).forEach(function (dr, k) {
      var dcard = D.drawnCards[k]; if (!dcard) return;
      setCardQuestion(dcard, dr.q, k + 1, dr.box);
      var qi = S.sess.qs && S.sess.qs[k];
      var revealed = !!(qi && qi.revealAt != null);
      dcard.group.visible = true; dcard.group.position.set(D.slotX[k], D.slotY + 0.001 * k, D.slotZ); dcard.group.rotation.set(CARD_FLAT_X, 0, 0); dcard.group.scale.set(1, 1, 1);
      dcard.backTex = dr.box === "규정" ? GREEN_BACK : RED_BACK;
      if (revealed) { dcard.isBack = false; dcard.mat.map = dcard.frontTex.tex; } else { dcard.isBack = true; dcard.mat.map = dcard.backTex.tex; }
      dcard.mat.needsUpdate = true;
      var bc = D.binCards[dr.box][dr.slot]; if (bc) { bc.drawn = true; bc.group.visible = false; }
    });
  }
  function setCardQuestion(card, q, order, box) {
    if (card.frontTex) disposeTex(card.frontTex);
    card.frontTex = frontTextureFor(q, order, box); card.q = q;
  }
  function makeExaminer(T, cfg, i) {
    var g = new T.Group(); g.position.set(cfg.x, 0, -1.30); g.rotation.y = 0;
    function m(c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8 }, o || {})); }
    function add(geo, material, x, y, z, rx, ry, rz) { var me = new T.Mesh(geo, material); me.position.set(x, y, z); if (rx) me.rotation.x = rx; if (ry) me.rotation.y = ry; if (rz) me.rotation.z = rz; me.castShadow = true; g.add(me); return me; }
    var skin = m(0xf0c9a2), suit = m(cfg.suit), dark = m(0x2a2018), white = m(0xfaf7ef);
    /* 의자 */
    add(new T.BoxGeometry(0.52, 0.07, 0.5), m(0x4a3220), 0, 0.46, -0.02);
    add(new T.BoxGeometry(0.52, 0.62, 0.07), m(0x4a3220), 0, 0.86, -0.27);
    add(new T.BoxGeometry(0.05, 0.46, 0.05), m(0x3a2718), -0.22, 0.23, -0.22); add(new T.BoxGeometry(0.05, 0.46, 0.05), m(0x3a2718), 0.22, 0.23, -0.22);
    /* 몸통(정장) */
    var torso = add(new T.BoxGeometry(0.46, 0.60, 0.27), suit, 0, 0.80, 0);
    add(new T.BoxGeometry(0.20, 0.30, 0.02), white, 0, 0.94, 0.135); /* 셔츠 */
    if (cfg.scarf) { add(new T.BoxGeometry(0.10, 0.26, 0.025), m(0x3f7fbf), 0, 0.92, 0.148); add(new T.BoxGeometry(0.26, 0.07, 0.06), m(0x3f7fbf), 0, 1.09, 0.06); }
    else add(new T.BoxGeometry(0.06, 0.30, 0.025), m(cfg.tie), 0, 0.90, 0.148);
    add(new T.BoxGeometry(0.07, 0.10, 0.07), skin, 0, 1.13, 0); /* 목 */
    /* 팔 — 팔꿈치 책상 위, 손은 메모지 쪽 */
    var armL = add(new T.CylinderGeometry(0.05, 0.055, 0.36, 10), suit, -0.27, 0.90, 0.06, 0.75, 0, 0.12);
    var armR = add(new T.CylinderGeometry(0.05, 0.055, 0.36, 10), suit, 0.27, 0.90, 0.06, 0.75, 0, -0.12);
    add(new T.BoxGeometry(0.24, 0.03, 0.32), suit, -0.12, 0.81, 0.30, 0, 0.1, 0); add(new T.BoxGeometry(0.24, 0.03, 0.32), suit, 0.12, 0.81, 0.30, 0, -0.1, 0);
    var memo = add(new T.BoxGeometry(0.2, 0.012, 0.26), white, cfg.x < 0 ? 0.22 : -0.22, 0.812, 0.32); /* 메모지 */
    var pen = add(new T.CylinderGeometry(0.008, 0.008, 0.16, 6), m(cfg.role === "chair" ? 0xb3261e : 0x2b4a8a), cfg.x < 0 ? -0.20 : 0.20, 0.826, 0.30, 1.1, 0, 0.4);
    /* 머리 */
    var head = new T.Group(); head.position.set(0, 1.32, 0); g.add(head);
    var skull = new T.Mesh(new T.SphereGeometry(0.16, 24, 18), skin); skull.scale.set(1, 1.08, 0.97); skull.castShadow = true; head.add(skull);
    var hair = new T.Mesh(new T.SphereGeometry(0.171, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), m(cfg.hair)); hair.position.set(0, 0.012, -0.012); hair.rotation.x = -0.12; head.add(hair);
    if (cfg.role === "safety") { var bob1 = new T.Mesh(new T.BoxGeometry(0.30, 0.20, 0.10), m(cfg.hair)); bob1.position.set(0, -0.05, -0.10); head.add(bob1); var bob2 = new T.Mesh(new T.BoxGeometry(0.05, 0.19, 0.20), m(cfg.hair)); bob2.position.set(-0.15, -0.06, -0.01); head.add(bob2); var bob3 = bob2.clone(); bob3.position.x = 0.15; head.add(bob3); }
    var earL = new T.Mesh(new T.SphereGeometry(0.03, 10, 8), skin); earL.position.set(-0.158, 0, 0); head.add(earL); var earR = earL.clone(); earR.position.x = 0.158; head.add(earR);
    var eyeM = m(0x241a12);
    var eyeL = new T.Mesh(new T.SphereGeometry(0.024, 12, 10), eyeM); eyeL.position.set(-0.058, 0.022, 0.144); eyeL.scale.set(1, 1.05, 0.6); head.add(eyeL);
    var eyeR = eyeL.clone(); eyeR.position.x = 0.058; head.add(eyeR);
    var browM = m(cfg.role === "chair" ? 0x8a8a86 : 0x3a2c22);
    var browL = new T.Mesh(new T.BoxGeometry(0.062, 0.014, 0.02), browM); browL.position.set(-0.058, 0.078, 0.148); browL.rotation.z = -0.16; head.add(browL);
    var browR = new T.Mesh(new T.BoxGeometry(0.062, 0.014, 0.02), browM); browR.position.set(0.058, 0.078, 0.148); browR.rotation.z = 0.16; head.add(browR);
    if (cfg.glasses) {
      var gm = new T.MeshBasicMaterial({ color: 0x2a2622 });
      var gl = new T.Mesh(new T.TorusGeometry(0.044, 0.006, 6, 20), gm); gl.position.set(-0.058, 0.022, 0.158); head.add(gl); var gr = gl.clone(); gr.position.x = 0.058; head.add(gr);
      var gb = new T.Mesh(new T.BoxGeometry(0.032, 0.007, 0.007), gm); gb.position.set(0, 0.026, 0.158); head.add(gb);
    }
    var mouth = new T.Mesh(new T.BoxGeometry(0.062, 0.02, 0.014), m(0x7a3a32)); mouth.position.set(0, -0.062, 0.150); head.add(mouth); mouth.scale.y = 0.55;
    var nose = new T.Mesh(new T.SphereGeometry(0.02, 8, 8), m(0xe2b288)); nose.position.set(0, -0.012, 0.165); head.add(nose);
    /* 안경 아니면 안경 다리 등은 생략 */
    return { cfg: cfg, i: i, group: g, head: head, eyes: [eyeL, eyeR], brows: [browL, browR], mouth: mouth, ring: null, glow: 0.25, nodAt: -1, nodPow: 0, nodAt2: -1, mouthUntil: 0, blinkAt: performance.now() + 1500 + Math.random() * 2500, blinkT0: -1, baseHeadY: 1.32, state: "idle", armR: armR, memo: memo, pen: pen };
  }
  function makeHourglass(T, scene, x, y, z) {
    var g = new T.Group(); g.position.set(x, y, z); scene.add(g);
    var fm = new T.MeshStandardMaterial({ color: 0x6b4a26, roughness: 0.6 });
    var top = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.018, 16), fm); top.position.y = 0.16; g.add(top);
    var bot = top.clone(); bot.position.y = 0.012; g.add(bot);
    for (var k = 0; k < 3; k++) { var post = new T.Mesh(new T.CylinderGeometry(0.007, 0.007, 0.15, 6), fm); post.position.set(Math.cos(k * 2.094) * 0.05, 0.086, Math.sin(k * 2.094) * 0.05); g.add(post); }
    var glassM = new T.MeshStandardMaterial({ color: 0xcfe7ee, transparent: true, opacity: 0.35, roughness: 0.1 });
    var up = new T.Mesh(new T.ConeGeometry(0.043, 0.065, 16, 1, true), glassM); up.position.y = 0.114; up.rotation.x = Math.PI; g.add(up);
    var dn = new T.Mesh(new T.ConeGeometry(0.043, 0.065, 16, 1, true), glassM); dn.position.y = 0.058; g.add(dn);
    var sandM = new T.MeshStandardMaterial({ color: 0xe7c16a, roughness: 0.9 });
    var sandTop = new T.Mesh(new T.CylinderGeometry(0.036, 0.006, 0.05, 14), sandM); sandTop.position.y = 0.098; g.add(sandTop);
    var sandBot = new T.Mesh(new T.CylinderGeometry(0.036, 0.036, 0.03, 14), sandM); sandBot.position.y = 0.028; g.add(sandBot);
    return { top: sandTop, bot: sandBot, h: 0.05 };
  }
  function makeTripod(T, scene, x, y, z) {
    var g = new T.Group(); g.position.set(x, y, z); scene.add(g);
    var m = new T.MeshStandardMaterial({ color: 0x2c2c30, roughness: 0.6, metalness: 0.3 });
    for (var k = 0; k < 3; k++) { var leg = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1.15, 6), m); leg.position.set(Math.cos(k * 2.094) * 0.18, 0.56, Math.sin(k * 2.094) * 0.18); leg.rotation.z = Math.cos(k * 2.094) * 0.28; leg.rotation.x = -Math.sin(k * 2.094) * 0.28; g.add(leg); }
    var body = new T.Mesh(new T.BoxGeometry(0.13, 0.15, 0.24), m); body.position.y = 1.22; g.add(body);
    var led = new T.Mesh(new T.SphereGeometry(0.022, 8, 8), new T.MeshBasicMaterial({ color: 0xff3b30 })); led.position.set(0, 1.22, 0.125); g.add(led);
    return { group: g, led: led };
  }
  function resize3D() {
    if (!D.ok || !D.renderer || !D.wrap) return;
    var fs = !!S.fs, w, h;
    if (fs) {
      /* v2.71 : 전체화면 — 남은 화면 전체를 3D 캔버스가 채웁니다 */
      w = D.wrap.clientWidth || window.innerWidth || 360; h = D.wrap.clientHeight || 0;
      if (w < 50) return;
      if (h < 60) h = Math.max(160, (window.innerHeight || 844) - 280);
      try { D.renderer.setSize(w, h, false); } catch (e) {}
      D.canvas.style.width = "100%"; D.canvas.style.height = "100%";
    } else {
      w = D.wrap.clientWidth || 340; if (w < 50) return;
      h = Math.round(Math.min(370, Math.max(250, w * 0.90)));
      try { D.renderer.setSize(w, h, false); } catch (e) {}
      D.canvas.style.width = "100%"; D.canvas.style.height = h + "px";
    }
    var asp = w / h, fov = 55;
    /* 세로로 긴 전체화면에서도 판정관 3인이 다 보이도록 화각을 조금 넓힙니다 */
    if (fs && asp < 0.82) fov = Math.min(78, 2 * Math.atan(Math.tan(55 * Math.PI / 360) * (0.82 / asp)) * 180 / Math.PI);
    if (D.camera.fov !== fov) D.camera.fov = fov;
    D.camera.aspect = asp; D.camera.updateProjectionMatrix();
    D.W = w; D.H = h;
  }
  function cardAt(e) {
    if (!D.ok || !S.sess || !D.raycaster) return null;
    var rect = D.canvas.getBoundingClientRect();
    D.ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    D.ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    D.raycaster.setFromCamera(D.ndc, D.camera);
    var hits = D.raycaster.intersectObjects(D.pickables, true);
    if (!hits || !hits.length) return null;
    var o = hits[0].object, card = null;
    while (o && !card) { if (o.userData && o.userData.card) card = o.userData.card; o = o.parent; }
    return card;
  }
  function bindCanvas() {
    var cv = D.canvas; if (!cv || D.bound) return; D.bound = true;
    var down = null;
    cv.addEventListener("pointerdown", function (e) {
      var card = (D.view === "fp" && S.stage === "draw") ? cardAt(e) : null;
      if (card && (!card.inBin || !card.group.visible)) card = null;
      down = { x: e.clientX, y: e.clientY, t: performance.now(), yaw: D.yaw, pitch: D.pitch, moved: false, card: card };
      try { cv.setPointerCapture(e.pointerId); } catch (e2) {}
    });
    cv.addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) down.moved = true;
      if (down.moved && D.view === "fp" && !down.card) {
        D.yaw = clamp(down.yaw - dx * 0.0042, -0.40, 0.40);
        D.pitch = clamp(down.pitch - dy * 0.0032, -0.50, 0.12);
      }
    });
    cv.addEventListener("pointerup", function (e) {
      if (!down) return;
      var d = down; down = null;
      if (d.card) {
        var dx2 = Math.abs(e.clientX - d.x), dy2 = d.y - e.clientY;
        /* 탭 또는 위로 끌어올리기(드래그 뽑기) */
        if ((!d.moved && (performance.now() - d.t) < 600) || (dy2 > 22 && dx2 < 48)) doDraw(d.card.box, d.card.slot);
        return;
      }
      var wasTap = !d.moved && (performance.now() - d.t) < 600;
      if (wasTap) tapCanvas(e);
    });
    cv.addEventListener("pointercancel", function () { down = null; });
  }
  function tapCanvas(e) {
    if (!D.ok || !S.sess) return;
    var card = cardAt(e);
    if (!card) return;
    if (card.inBin) { if (S.stage === "draw" && card.group.visible) doDraw(card.box, card.slot); }
    else if (typeof card.index === "number" && card.index >= 0) {
      if (S.stage === "next" && card.index === S.sess.nextIdx) doFlipNext();
      else if (S.stage === "draw" && allDrawn() && card.index === 0) doStart();
    }
  }
  /* ---------- 3D 루프 ---------- */
  function startLoop() {
    if (!D.ok || D.raf) return;
    if (document.hidden || D.visible === false || !S.on) return;
    D.lastNow = performance.now();
    D.raf = requestAnimationFrame(loop3D);
  }
  function loop3D(now) {
    D.raf = 0;
    if (!D.ok || document.hidden || D.visible === false || !S.on) return;
    var dt = Math.min(0.05, Math.max(0.001, (now - D.lastNow) / 1000)); D.lastNow = now;
    try { updateScene(now, dt); if (D.renderer && D.scene && D.camera) D.renderer.render(D.scene, D.camera); } catch (e) { try { console.log("[or3d] loop " + e); } catch (e2) {} }
    D.raf = requestAnimationFrame(loop3D);
  }
  function updateScene(now, dt) {
    var i, e, T = D.T;
    var pressure = S.sess && S.sess.mood === "pressure";
    /* v2.71 ② : 사용자가 답변 중(🎤 활성·경청 중)일 때 판정관이 미세하게 고개를 끄덕입니다 */
    var userTalking = !!(S.sess && S.stage === "answer" && !S.sess.finished && (micActive || D.jstate === "listen"));
    for (i = 0; i < D.examiners.length; i++) {
      e = D.examiners[i];
      var speaking = (D.jstate === "question" || D.jstate === "probe" || D.jstate === "verdict" || D.jstate === "greet" || D.jstate === "invite") && D.jfocus === i && now < e.mouthUntil + 120;
      /* 호흡 */
      e.head.position.y = e.baseHeadY + Math.sin(now * 0.0012 + i * 1.7) * 0.004;
      /* 고개: 말할 때 들기(-), 들을 때 끄덕임 */
      var tilt = 0, yaw = 0;
      if (D.jstate === "question" && D.jfocus === i) tilt = -0.14;
      if (D.jstate === "greet" && i === 0) tilt = -0.08;
      if (D.jstate === "listen" || D.jstate === "hit") yaw = Math.sin(now * 0.0006 + i) * 0.04;
      if ((D.jstate === "question" || D.jstate === "verdict") && D.jfocus !== i) { var other = D.examiners[D.jfocus]; if (other) yaw = clamp((other.cfg.x - e.cfg.x) * 0.28, -0.4, 0.4); }
      if (S.stage === "draw" && D.jstate === "invite" && i === 0) tilt = 0.22;
      if (userTalking) tilt += 0.05 + Math.sin(now * 0.0034 + i * 1.15) * 0.03;
      e.head.rotation.x += (tilt - e.head.rotation.x) * Math.min(1, dt * 6);
      e.head.rotation.y += (yaw - e.head.rotation.y) * Math.min(1, dt * 5);
      /* 끄덕임 */
      if (e.nodAt > 0) { var p = (now - e.nodAt) / 460; if (p >= 1) e.nodAt = -1; else e.head.rotation.x += Math.sin(p * Math.PI) * (0.20 + 0.12 * e.nodPow); }
      if (e.nodAt2 > 0) { var p2 = (now - e.nodAt2) / 420; if (p2 >= 1) e.nodAt2 = -1; else e.head.rotation.x += Math.sin(p2 * Math.PI) * (0.22 + 0.14 * e.nodPow); }
      /* v2.71 ② : 미세 끄덕임 — 답변을 듣는 동안 부드럽게, 작게 (약 2~3도) */
      if (userTalking) {
        if (e.microAt > 0) { var p3 = (now - e.microAt) / 560; if (p3 >= 1) e.microAt = -1; else e.head.rotation.x += Math.sin(p3 * Math.PI) * (0.035 + 0.03 * (e.microPow || 0.5)); }
        else if (Math.random() < dt * (i === D.jfocus ? 1.0 : 0.45)) { e.microAt = now; e.microPow = 0.4 + Math.random() * 0.5; D.microCnt = (D.microCnt || 0) + 1; }
      } else if (e.microAt > 0) { e.microAt = -1; }
      /* 자동 끄덕임(경청) */
      if ((D.jstate === "listen" || D.jstate === "hit") && e.nodAt < 0 && e.nodAt2 < 0 && Math.random() < dt * (pressure ? 0.05 : 0.16)) { e.nodAt = now; e.nodPow = pressure ? 0.15 : 0.45; }
      /* 깜빡임 */
      if (e.blinkT0 < 0 && now > e.blinkAt) { e.blinkT0 = now; e.blinkAt = now + (pressure ? 5200 + Math.random() * 3800 : 2200 + Math.random() * 3400); }
      var blinkS = 1;
      if (e.blinkT0 > 0) { var bp = (now - e.blinkT0) / 130; if (bp >= 1) { e.blinkT0 = -1; } else blinkS = 0.15; }
      e.eyes[0].scale.y = 1.05 * blinkS; e.eyes[1].scale.y = 1.05 * blinkS;
      /* 눈썹 — 압박 모드에서 낮춤 */
      var bt = pressure ? 0.26 : 0.16;
      e.brows[0].rotation.z = -bt - (speaking ? 0.05 : 0); e.brows[1].rotation.z = bt + (speaking ? 0.05 : 0);
      /* 입 모양 */
      var ms = 0.55;
      if (now < e.mouthUntil) { ms = 0.35 + Math.abs(Math.sin(now * 0.017 + i)) * 1.5 + 0.15 * Math.abs(Math.sin(now * 0.031)); e.mouth.scale.x = 0.85 + 0.3 * Math.abs(Math.sin(now * 0.012)); }
      else e.mouth.scale.x += (1 - e.mouth.scale.x) * Math.min(1, dt * 6);
      e.mouth.scale.y += (ms - e.mouth.scale.y) * Math.min(1, dt * 16);
      /* 발광 링 */
      var tgt = 0.22;
      if (D.jstate === "question" && D.jfocus === i) tgt = 0.95;
      else if (D.jstate === "listen" || D.jstate === "hit") tgt = 0.32 + 0.16 * Math.sin(now * 0.0028 + i * 1.9);
      else if (D.jstate === "greet" || D.jstate === "invite") tgt = (i === 0 ? 0.55 + 0.25 * Math.sin(now * 0.006) : 0.3);
      else if (D.jstate === "warn") tgt = i === 0 ? (Math.sin(now * 0.012) > 0 ? 0.95 : 0.25) : 0.25;
      else if (D.jstate === "verdict") tgt = i === 0 ? 0.85 : 0.4;
      else if (D.jstate === "score") tgt = 0.5;
      if (S.sess && S.sess.mood === "pressure" && D.jstate !== "question") tgt *= 0.6;
      e.glow += (tgt - e.glow) * Math.min(1, dt * 5);
      if (e.ring) { e.ring.material.opacity = clamp(e.glow, 0.08, 1); var sc = 1 + 0.04 * Math.sin(now * 0.004 + i); e.ring.scale.set(sc, sc, 1); }
      /* 메모 손 — 경청 중 펜 미세 움직임 */
      if (e.pen) e.pen.rotation.z = 0.4 + ((D.jstate === "listen" || D.jstate === "hit") ? Math.sin(now * 0.02 + i * 2) * 0.12 : 0);
    }
    /* 카드 플립·이동 애니메이션 */
    for (i = D.slotAnims.length - 1; i >= 0; i--) {
      var A = D.slotAnims[i]; var pA = clamp01((now - A.t0) / A.dur);
      if (A.kind === "move") {
        var k = pA < 0.5 ? 2 * pA * pA : 1 - Math.pow(-2 * pA + 2, 2) / 2;
        A.card.group.position.set(A.from.x + (A.to.x - A.from.x) * k, A.from.y + (A.to.y - A.from.y) * k + Math.sin(pA * Math.PI) * A.arc, A.from.z + (A.to.z - A.from.z) * k);
        A.card.group.rotation.x = A.from.rx + (A.to.rx - A.from.rx) * k; A.card.group.rotation.z = A.from.rz + (A.to.rz - A.from.rz) * k;
        if (pA >= 1) D.slotAnims.splice(i, 1);
      } else if (A.kind === "flip") {
        var sx = Math.abs(Math.cos(pA * Math.PI));
        A.card.group.scale.x = Math.max(0.03, sx);
        if (pA >= 0.5 && !A.swapped) { A.swapped = true; A.card.mat.map = A.card.frontTex.tex; A.card.mat.needsUpdate = true; A.card.isBack = false; }
        if (pA >= 1) { A.card.group.scale.x = 1; D.slotAnims.splice(i, 1); }
      }
    }
    /* 카메라 */
    if (D.view === "fp") {
      if (D.fpDip > 0) { var dp = (now - D.fpDip) / 1100; if (dp >= 1) D.fpDip = 0; else D.fpY = 1.18 - Math.sin(dp * Math.PI) * 0.16; }
      if (D.fpDip === 0) D.fpY = 1.18;
      D.camera.position.set(0, D.fpY, 1.95); D.camera.rotation.order = "YXZ"; D.camera.rotation.set(D.pitch, D.yaw, 0);
    } else if (D.view === "wide") {
      if (D.controls) { try { D.controls.update(); } catch (e) {} }
      else { D.camera.position.set(Math.sin(D.wYaw || 0) * 3.4, 2.3, Math.cos(D.wYaw || 0) * 3.4); D.camera.lookAt(0, 0.9, -0.8); }
    } else if (D.view === "speaker") {
      var j = D.examiners[D.jfocus] || D.examiners[0]; var tx = j.cfg.x;
      D.camera.position.lerp(new T.Vector3(tx * 0.5, 1.36, 0.42), Math.min(1, dt * 6)); D.camera.lookAt(tx, 1.30, -1.30);
    }
    /* 모래시계 */
    if (D.sand && S.sess) {
      var rem = S.sess.timerOn || S.sess.started ? clamp01(1 - (S.sess.elapsed || 0) / (S.sess.limit || 180)) : 1;
      D.sand.top.scale.y = Math.max(0.05, rem); D.sand.top.position.y = 0.118 - (1 - rem) * 0.022;
      D.sand.bot.scale.y = 0.3 + (1 - rem) * 0.7;
    }
  }
  function setJState(st, focus) {
    D.jstate = st;
    if (typeof focus === "number") D.jfocus = focus;
    if (D.ok) { if (st === "greet") { for (var i = 0; i < D.examiners.length; i++) { D.examiners[i].nodAt = performance.now() + 260 + i * 120; D.examiners[i].nodPow = 0.7; } } }
  }
  function judgeNod(i, pow) { if (D.ok && D.examiners[i]) { D.examiners[i].nodAt = performance.now(); D.examiners[i].nodPow = pow || 0.5; } }
  function judgeHit(i) {
    if (!D.ok || !D.examiners[i]) return;
    var e = D.examiners[i]; e.nodAt = performance.now(); e.nodPow = 0.6; e.mouthUntil = performance.now() + 250;
    if (D.jstate === "listen") { D.jstate = "hit"; setTimeout(function () { if (D.jstate === "hit") D.jstate = "listen"; }, 650); }
  }
  function judgeCueCamera() { if (D.view === "speaker") D.jfocus = D.jfocus; }
  window.addEventListener("pagehide", stopSpeak);

  /* ================================================================ 화면 (로비 · 고사장 HUD · 결과지) */
  function rootEl() { return $("or3dRoot"); }
  /* v2.73 : 🎙️ 성우 선택·자동 교체·미리듣기 스타일 — v124 는 버전 표기만 바꾸므로 CSS 는 oral3d.js 가 한 번만 넣습니다 */
  var O3_V273_CSS = [
    '#tab-cert .o3-vgrp { display: flex; flex-direction: column; gap: 6px; }',
    '#tab-cert .o3-vhead { display: flex; align-items: center; justify-content: space-between; gap: 8px; }',
    '#tab-cert .o3-vhead > b { font-size: 12.5px; font-weight: 900; color: #4a2c0a; letter-spacing: -.2px; }',
    '#tab-cert .o3-vprev { flex: 0 0 auto; min-height: 44px; padding: 4px 11px; border-radius: 999px; cursor: pointer; font-family: inherit; font-size: 12.5px; font-weight: 900; color: #3a2408; background: linear-gradient(180deg,#fff6da 0%,#f3dd9f 60%,#e6c268 100%); border: 1.5px solid #b8963f; box-shadow: 0 2px 0 #c9a44a; white-space: nowrap; }',
    '#tab-cert .o3-vprev:active { transform: translateY(1px); box-shadow: 0 1px 0 #c9a44a; }',
    '#tab-cert .o3-vopts { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 5px; }',
    '#tab-cert .o3-vopt { display: flex; align-items: center; gap: 6px; min-width: 0; min-height: 52px; padding: 5px 8px; border-radius: 12px; cursor: pointer; text-align: left; font-family: inherit; border: 1.5px solid #d6bf90; background: #fffdf8; color: #4a2c0a; }',
    '#tab-cert .o3-vopt.wide { grid-column: 1 / -1; }',
    '#tab-cert .o3-vemo { flex: 0 0 auto; font-size: 18px; line-height: 1; }',
    '#tab-cert .o3-vtx { display: flex; flex-direction: column; min-width: 0; gap: 1px; }',
    '#tab-cert .o3-vtx b { display: block; font-size: 12.5px; font-weight: 900; letter-spacing: -.3px; line-height: 1.25; color: #3a2408; word-break: keep-all; }',
    '#tab-cert .o3-vtx em { display: block; font-style: normal; font-size: 10.5px; font-weight: 800; color: #8a7550; line-height: 1.32; word-break: keep-all; }',
    '#tab-cert .o3-vopt.on { border-color: #8c5812; background: linear-gradient(180deg,#fff2c9 0%,#f0d58a 100%); box-shadow: inset 0 0 0 2px rgba(140,88,18,.3); }',
    '#tab-cert .o3-vopt.on .o3-vtx em { color: #6b4a18; }',
    '#tab-cert .o3-voiceinfo { display: block; font-size: 11px; font-weight: 800; color: #6b4a18; line-height: 1.45; word-break: keep-all; }',
    '#tab-cert .o3-mvchip { font-size: 12.5px; padding: 5px 9px; }',
    '#tab-cert .o3-bubv { float: right; margin: 0 0 0 8px; padding: 1px 7px; border-radius: 999px; font-style: normal; font-size: 10.5px; font-weight: 900; line-height: 1.5; color: #6b4a18; background: rgba(184,150,63,.16); border: 1px solid rgba(184,150,63,.5); white-space: nowrap; }',
    '#tab-cert .o3-bubv[hidden] { display: none !important; }',
    '.o3-fsbar .o3-fsvoice { flex: 0 0 auto; min-width: 34px; min-height: 40px; padding: 3px 6px; border-radius: 11px; cursor: pointer; font-family: inherit; font-size: 15px; line-height: 1; color: #ffe9b0; background: #2a1c10; border: 1.5px solid #b8963f; position: relative; }',
    '.o3-fsbar .o3-fsvoice:active { transform: translateY(1px); }',
    '.o3-fsbar .o3-fsvoice.shf::after { content: "🔀"; position: absolute; right: -3px; top: -5px; font-size: 9px; line-height: 1; }',
    '.o3-fsbar .o3-fsvoice.pick { border-color: #f0c96a; box-shadow: inset 0 0 0 1px rgba(240,201,106,.4); }',
    '.o3-vpop { display: none; }',
    'body.o3-fs #tab-cert .o3-vpop { display: block; position: absolute; z-index: 46; left: 8px; right: 8px; max-width: 430px; margin: 0 auto; padding: 10px; border-radius: 16px; background: linear-gradient(180deg,#241809 0%,#160e06 100%); border: 1.5px solid #b8963f; box-shadow: 0 16px 34px -10px rgba(0,0,0,.9); color: #f7e7bd; }',
    'body.o3-fs #tab-cert .o3-vpop[hidden] { display: none !important; }',
    '.o3-vpop-hd { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; }',
    '.o3-vpop-hd > b { font-size: 14px; font-weight: 900; color: #ffe9b0; letter-spacing: -.3px; }',
    '.o3-vpop-x { margin-left: auto; min-width: 40px; min-height: 38px; padding: 2px 8px; border-radius: 10px; cursor: pointer; font-family: inherit; font-size: 13px; font-weight: 900; border: 1.5px solid #b8963f; background: #33200c; color: #ffe9b0; }',
    '.o3-vpop-now { margin: 0 0 6px; font-size: 11.5px; font-weight: 800; color: #e6c885; line-height: 1.45; word-break: keep-all; }',
    '.o3-vpop-opts { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 5px; }',
    '.o3-vpopt { display: flex; align-items: center; gap: 5px; min-width: 0; min-height: 46px; padding: 5px 8px; border-radius: 11px; cursor: pointer; border: 1.5px solid #6b5a3a; background: #241809; color: #f7e7bd; font-family: inherit; text-align: left; }',
    '.o3-vpopt.wide { grid-column: 1 / -1; }',
    '.o3-vpopt > span { flex: 0 0 auto; font-size: 15px; line-height: 1; }',
    '.o3-vpopt > b { font-size: 12px; font-weight: 900; letter-spacing: -.3px; line-height: 1.2; word-break: keep-all; }',
    '.o3-vpopt > small { margin-left: auto; flex: 0 0 auto; font-size: 10px; font-weight: 800; color: #b7a37e; }',
    '.o3-vpopt.on { border-color: #f0c96a; background: linear-gradient(180deg,#4a3211 0%,#2f1f0a 100%); box-shadow: inset 0 0 0 2px rgba(240,201,106,.28); }',
    '.o3-vpopt.on > b { color: #fff3d0; }',
    '.o3-vpop-ft { display: flex; align-items: center; gap: 8px; margin-top: 8px; }',
    '.o3-vpop-prev { flex: 0 0 auto; min-height: 42px; padding: 4px 12px; border-radius: 999px; cursor: pointer; font-family: inherit; font-size: 12.5px; font-weight: 900; color: #3a2408; background: linear-gradient(180deg,#fbe9b0 0%,#e2bd5c 58%,#c39a3e 100%); border: 1.5px solid #8c5812; white-space: nowrap; }',
    '.o3-vpop-ft > span { font-size: 10.5px; font-weight: 800; color: #b7a37e; line-height: 1.35; }',
    '@media (max-width: 360px) {',
    '  body.o3-fs #tab-cert .o3-fsbar { gap: 4px; }',
    '  body.o3-fs #tab-cert .o3-fsbar .o3-fsexit { padding: 4px 8px; font-size: 12px; }',
    '  body.o3-fs #tab-cert .o3-fsbar .o3-fssound { padding: 4px 6px; font-size: 11.5px; }',
    '  body.o3-fs #tab-cert .o3-fsbar .o3-fstime { padding: 2px 6px; font-size: 15px; }',
    '  #tab-cert .o3-vopt .o3-vtx b { font-size: 12px; }',
    '}'
  ].join("\n");
  function injectCss() {
    if (document.getElementById("pgV273")) return;
    var st = document.createElement("style"); st.id = "pgV273"; st.textContent = O3_V273_CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function paintShell() {
    var r = rootEl(); if (!r) return;
    r.innerHTML =
      '<div class="o3-wrap" id="o3Wrap" data-stage="lobby">' +
        '<div class="o3-hero">' +
          '<div class="o3-crest" aria-hidden="true">⚖️</div>' +
          '<div class="o3-hero-tx"><h3>3D 구술 고사장 <em>금빛 심사장</em></h3>' +
          '<p class="o3-cap">2026 공개 후기 기준 — 녹색 통(규정) 2장 + 빨간 통(지도방법) 2장 · <b>3:00</b> · 판정관 <b>3인</b> · <b>70점</b> 이상 합격(2026 공고)</p>' +
          '<p class="o3-countbadge" id="o3CountBadge">총 ' + (QS.length || 0) + '문항 수록 (기출·유튜브·도서·2026 개정 반영)</p></div>' +
        '</div>' +
        '<div id="o3Lobby" class="o3-lobby"></div>' +
        '<div id="o3Stage" class="o3-stage" hidden>' +
          '<div class="o3-fsbar" id="o3FsBar" hidden>' +
            '<button type="button" class="o3-fsexit" data-act="fs-exit" id="o3FsExit" aria-label="시험 나가기">← 나가기</button>' +
            '<span class="o3-fsq" id="o3FsQ">문항 1/4</span>' +
            '<span class="o3-fstime" id="o3FsTime">⏱ 3:00</span>' +
            '<button type="button" class="o3-fsvoice" data-act="fs-voice" id="o3FsVoice" aria-label="성우 바꾸기" aria-haspopup="dialog" aria-expanded="false">🎙️</button>' +
            '<button type="button" class="o3-fssound" data-act="fs-sound" id="o3FsSound" aria-pressed="true">🔊 음성 ON</button>' +
          '</div>' +
          '<div class="o3-viewbar">' +
            '<button type="button" data-act="view" data-val="fp" id="o3ViewFp">👀 수험생 시점</button>' +
            '<button type="button" data-act="view" data-val="wide" id="o3ViewWide">🏛 고사장 전경</button>' +
            '<button type="button" data-act="view" data-val="speaker" id="o3ViewSpk">🔍 말하는 위원</button>' +
          '</div>' +
          '<div class="o3-cvwrap" id="o3CvWrap">' +
            '<canvas id="o3Canvas" aria-label="3D 구술 고사장 — 수험생 책상, 문제 통, 판정관 3인"></canvas>' +
            '<div class="o3-2d" id="o3TwoD" hidden></div>' +
            '<div class="o3-timerbig" id="o3TimerBig">3:00</div>' +
            '<div class="o3-prog" id="o3Prog"></div>' +
            '<div class="o3-stamp" id="o3Stamp" aria-hidden="true">합격</div>' +
          '</div>' +
          '<div class="o3-cvnote" id="o3CvNote">화면을 좌우로 끌면 고개를 돌려 봅니다 · 카드를 탭해 뽑으세요</div>' +
          '<div class="o3-bubble" id="o3Bubble" hidden><b id="o3BubWho"></b><i class="o3-bubv" id="o3BubVoice" hidden></i><span id="o3BubTxt"></span></div>' +
          '<div class="o3-cards-strip" id="o3Strip" hidden></div>' +
          '<div class="o3-qhead" id="o3QHead" hidden></div>' +
          '<div class="o3-timerbar" id="o3TimerBar" hidden><i id="o3TimerFill"></i><span id="o3TimerLab"></span></div>' +
          '<div class="o3-cue" id="o3Cue" hidden></div>' +
          '<div class="o3-answer" id="o3Answer" hidden></div>' +
          '<div class="o3-actions" id="o3Actions"></div>' +
          '<div class="o3-fsfoot" id="o3FsFoot" hidden>' +
            '<button type="button" data-act="fs-replay" id="o3FsReplay">🔊 다시 듣기</button>' +
            '<button type="button" class="main" data-act="fs-main" id="o3FsMain">🎤 답변</button>' +
            '<button type="button" data-act="fs-next" id="o3FsNext">➡ 다음 문항</button>' +
          '</div>' +
          '<div class="o3-fsresult" id="o3FsResult" hidden></div>' +
          '<div class="o3-vpop" id="o3FsVoicePop" hidden role="dialog" aria-label="성우 바꾸기">' +
            '<div class="o3-vpop-hd"><b>🎙️ 성우 바꾸기</b><button type="button" class="o3-vpop-x" data-act="fs-voice-close" id="o3FsVoiceClose" aria-label="성우 창 닫기">✕</button></div>' +
            '<p class="o3-vpop-now" id="o3FsVoiceNow"></p>' +
            '<div class="o3-vpop-opts" id="o3FsVoiceOpts"></div>' +
            '<div class="o3-vpop-ft"><button type="button" class="o3-vpop-prev" data-act="voice-preview" id="o3FsVoicePrev">🔊 미리듣기</button><span>고르는 즉시 적용 — 시험은 계속됩니다</span></div>' +
          '</div>' +
          '<div class="o3-modal" id="o3Modal" hidden><div class="o3-modal-box" id="o3ModalBox"></div></div>' +
        '</div>' +
        '<div id="o3ResultWrap" class="o3-resultwrap" hidden></div>' +
        '<div class="o3-modal" id="o3StudyModal" hidden><div class="o3-modal-box o3-studybox" id="o3StudyBox"></div></div>' +
      '</div>';
    bindRoot();
  }
  function bindRoot() {
    var r = rootEl(); if (!r || r.__o3bound) return; r.__o3bound = true;
    document.addEventListener("click", function (ev) {
      if (!S.vpopOpen) return;
      var pop = $("o3FsVoicePop"), vb = $("o3FsVoice");
      if ((pop && pop.contains(ev.target)) || (vb && vb.contains(ev.target))) return;
      fsVoiceToggle(false);
    }, false);
    r.addEventListener("click", function (ev) {
      var t = ev.target; var btn = null;
      while (t && t !== r) { if (t.getAttribute && t.getAttribute("data-act")) { btn = t; break; } t = t.parentNode; }
      if (!btn) return;
      var act = btn.getAttribute("data-act");
      try { onAct(act, btn); } catch (e) { try { console.log("[or3d] act " + act + " " + e); } catch (e2) {} }
    });
    r.addEventListener("change", function (ev) {
      var t = ev.target;
      if (t && t.id === "o3No") { S.settings.no = String(t.value || "").replace(/\D/g, "").slice(0, 6) || "0001"; saveSettings(); updateNamePlate(); }
      if (t && t.id === "o3Name") { S.settings.name = String(t.value || "").trim().slice(0, 12); saveSettings(); updateNamePlate(); }
    });
    r.addEventListener("input", function (ev) {
      var t = ev.target;
      if (t && t.id === "o3StudyQ" && S.study) { S.study.q = String(t.value || ""); paintStudyList(); }
    });
  }
  function updateNamePlate() {
    if (!D.ok || !D.nameTex || !D.nameTex.ctx) return;
    var x = D.nameTex.ctx; x.clearRect(0, 0, 512, 108);
    x.fillStyle = "#fbf3dc"; roundRect(x, 0, 0, 512, 108, 14); x.fill(); x.strokeStyle = "#b8963f"; x.lineWidth = 7; roundRect(x, 5, 5, 502, 98, 12); x.stroke();
    x.fillStyle = "#3a2408"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 44px 'Noto Sans CJK KR','Malgun Gothic',sans-serif";
    x.fillText(namePlateText(), 256, 58); D.nameTex.tex.needsUpdate = true;
  }

  /* ---------- 로비 ---------- */
  function recommendLine() {
    var a = S.attempts.filter(function (x) { return !x.quick && x.score != null; });
    if (!a.length) return "오늘의 추천 — 첫 응시입니다. 😊 온화 모드 + 🃏 핵심 카드로 한 바퀴 돌아 보세요.";
    var last = a[0], sc = Number(last.score) || 0, d = new Date(last.at), when = (isNaN(d.getTime()) ? "" : (Math.floor((Date.now() - d.getTime()) / 86400000) === 0 ? "오늘" : Math.floor((Date.now() - d.getTime()) / 86400000) === 1 ? "어제" : (d.getMonth() + 1) + "월 " + d.getDate() + "일"));
    var wk = weakHint();
    if (sc < PASS_LINE) { var gap = Math.round((PASS_LINE - sc) * 10) / 10; return "오늘의 추천 — " + when + "은 " + sc + "점, " + gap + "점이 아쉬웠어요." + (wk ? " 오늘은 ‘" + wk + "’에서 더 뽑아 드릴게요." : " 약점 집중으로 연습해 보세요."); }
    if (sc < 85) return "오늘의 추천 — " + when + " " + sc + "점 합격! 다음은 85점 우수 합격에 도전해 볼까요." + (wk ? " 약점은 ‘" + wk + "’입니다." : "");
    return "오늘의 추천 — " + when + " " + sc + "점 우수 합격! 😤 실전 압박 모드로 리허설해 보세요.";
  }
  /* ---------- v2.73 : 🎙️ 성우 선택 UI (로비 설정 · 전체화면 팝오버) ---------- */
  function defaultVoicesLine() {
    var j0 = JUDGES[0] || {}, j1 = JUDGES[1] || {}, j2 = JUDGES[2] || {};
    return "위원장 " + vName(j0.voice || "v3") + " · 지도법 " + vName(j1.voice || "v1") + " · 안전·태도 " + vName(j2.voice || "v5");
  }
  function voiceNowLine() {
    var mode = voiceMode();
    if (mode === "default") return "지금: 기본 — 심사위원마다 고정 (위원장 " + ((JUDGES[0] || {}).voice || "v3") + " · 지도법 " + ((JUDGES[1] || {}).voice || "v1") + " · 안전·태도 " + ((JUDGES[2] || {}).voice || "v5") + ")";
    if (mode === "shuffle") return "지금: 🔀 매 문항 자동 교체 — 현재 " + (S.voiceCur && VOICE_DEF[S.voiceCur] ? vName(S.voiceCur) : "첫 문항에서 결정");
    var d = VOICE_DEF[mode];
    return "지금: " + vName(mode) + " — " + d.g + " · " + d.d + " (질문·안내·꼬리질문·판정 모두)";
  }
  function modelNowLine() {
    var mv = modelPref(), mode = voiceMode(), key = null, via = "";
    if (mv === "same") {
      if (mode === "default") { key = "v4"; via = "위 선택 따라가기 · 기본은 v4"; }
      else if (mode === "shuffle") { key = (S.voiceCur && VOICE_DEF[S.voiceCur]) ? S.voiceCur : null; via = "위 선택 따라가기 · 지금 자동 교체 성우"; }
      else { key = mode; via = "위 선택 따라가기"; }
    } else { key = mv; via = "개별 지정"; }
    return "지금: " + (key ? vName(key) : "🔀 다음 차례 성우") + " — " + via;
  }
  function voiceGroupHtml() {
    var mode = voiceMode(), mv = modelPref(), h = "";
    h += '<div class="o3-grp o3-vgrp" id="o3VoiceGrp">';
    h += '<div class="o3-vhead"><b>🎙️ 성우 (목소리)</b><button type="button" class="o3-vprev" data-act="voice-preview" id="o3VoicePrev">🔊 미리듣기</button></div>';
    h += '<div class="o3-vopts" role="group" aria-label="성우 선택">';
    h += '<button type="button" class="o3-vopt wide' + (mode === "default" ? " on" : "") + '" data-act="voice-pick" data-grp="voice" data-val="default" aria-pressed="' + (mode === "default" ? "true" : "false") + '" id="o3VoiceOptDefault"><span class="o3-vtx"><b>기본 · 심사위원별 고정</b><em>' + esc(defaultVoicesLine()) + '</em></span></button>';
    VOICE_KEYS.forEach(function (k) {
      var d = VOICE_DEF[k];
      h += '<button type="button" class="o3-vopt' + (mode === k ? " on" : "") + '" data-act="voice-pick" data-grp="voice" data-val="' + k + '" aria-pressed="' + (mode === k ? "true" : "false") + '" id="o3VoiceOpt_' + k + '" title="' + esc(d.g + " · " + d.d) + '"><span class="o3-vemo" aria-hidden="true">' + d.emo + '</span><span class="o3-vtx"><b>' + esc(d.name) + '</b><em>' + esc(d.g + " · " + d.d) + '</em></span></button>';
    });
    h += '<button type="button" class="o3-vopt wide' + (mode === "shuffle" ? " on" : "") + '" data-act="voice-pick" data-grp="voice" data-val="shuffle" aria-pressed="' + (mode === "shuffle" ? "true" : "false") + '" id="o3VoiceOptShuffle"><span class="o3-vemo" aria-hidden="true">🔀</span><span class="o3-vtx"><b>매 문항 자동 교체</b><em>문항이 바뀔 때마다 직전과 다른 성우로</em></span></button>';
    h += '</div>';
    h += '<span class="o3-voiceinfo" id="o3VoiceNowLbl">' + esc(voiceNowLine()) + '</span>';
    h += '</div>';
    h += '<div class="o3-grp o3-vgrp" id="o3ModelVoiceGrp">';
    h += '<b>📖 모범답안 듣기 목소리</b><div class="o3-chips o3-mvchips" role="group" aria-label="모범답안 듣기 목소리">';
    h += '<button type="button" class="o3-chip o3-mvchip' + (mv === "same" ? " on" : "") + '" data-act="voice-pick" data-grp="modelVoice" data-val="same" aria-pressed="' + (mv === "same" ? "true" : "false") + '" id="o3ModelOpt_same">위 선택 따라가기</button>';
    VOICE_KEYS.forEach(function (k) {
      var d = VOICE_DEF[k];
      h += '<button type="button" class="o3-chip o3-mvchip' + (mv === k ? " on" : "") + '" data-act="voice-pick" data-grp="modelVoice" data-val="' + k + '" aria-pressed="' + (mv === k ? "true" : "false") + '" id="o3ModelOpt_' + k + '">' + d.emo + ' ' + esc(d.name) + '</button>';
    });
    h += '</div><span class="o3-voiceinfo" id="o3ModelNowLbl">' + esc(modelNowLine()) + '</span></div>';
    return h;
  }
  function refreshVoiceUI() {
    if (S.fs) { paintFsVoiceBtn(); if (S.vpopOpen) syncFsVoicePop(); }
    else if (S.stage === "lobby") { paintLobby(); return; }
    var qi = curQi();
    if (qi) paintVoiceNow(resolveVoice("judge", (JUDGES[qi.judge] || {}).voice));
  }
  function paintFsVoiceBtn() {
    var b = $("o3FsVoice"); if (!b) return;
    var mode = voiceMode();
    var cur = mode === "shuffle" ? (S.voiceCur && VOICE_DEF[S.voiceCur] ? S.voiceCur : null) : (VOICE_DEF[mode] ? mode : null);
    var lab = cur ? vName(cur) : "기본(심사위원별 고정)";
    b.setAttribute("aria-label", "성우 바꾸기 — 지금 " + lab);
    b.title = "성우 바꾸기 — " + lab;
    b.setAttribute("aria-expanded", S.vpopOpen ? "true" : "false");
    b.classList.toggle("shf", mode === "shuffle");
    b.classList.toggle("pick", mode === "shuffle" || !!VOICE_DEF[mode]);
  }
  function paintFsVoicePop() {
    var pop = $("o3FsVoicePop"); if (!pop) return;
    pop.hidden = !S.vpopOpen;
    var b = $("o3FsVoice"); if (b) b.setAttribute("aria-expanded", S.vpopOpen ? "true" : "false");
    if (!S.vpopOpen) return;
    var bar = $("o3FsBar");
    if (bar) { try { pop.style.top = Math.round(bar.getBoundingClientRect().bottom + 5) + "px"; } catch (e) {} }
    var now = $("o3FsVoiceNow"); if (now) now.textContent = voiceNowLine();
    var opts = $("o3FsVoiceOpts"); if (!opts) return;
    var mode = voiceMode(), h = "";
    h += '<button type="button" class="o3-vpopt wide' + (mode === "default" ? " on" : "") + '" data-act="voice-pick" data-grp="voice" data-val="default" aria-pressed="' + (mode === "default" ? "true" : "false") + '"><span>🎙️</span><b>기본 · 심사위원별 고정</b><small>위원장 v3 · 지도법 v1 · 안전 v5</small></button>';
    VOICE_KEYS.forEach(function (k) {
      var d = VOICE_DEF[k];
      h += '<button type="button" class="o3-vpopt' + (mode === k ? " on" : "") + '" data-act="voice-pick" data-grp="voice" data-val="' + k + '" aria-pressed="' + (mode === k ? "true" : "false") + '" title="' + esc(d.d) + '"><span>' + d.emo + '</span><b>' + esc(d.name) + '</b><small>' + d.g + '</small></button>';
    });
    h += '<button type="button" class="o3-vpopt wide' + (mode === "shuffle" ? " on" : "") + '" data-act="voice-pick" data-grp="voice" data-val="shuffle" aria-pressed="' + (mode === "shuffle" ? "true" : "false") + '"><span>🔀</span><b>매 문항 자동 교체</b><small>직전과 다른 성우</small></button>';
    opts.innerHTML = h;
  }
  /* 팝오버가 열린 채로 성우를 고를 때는 목록을 다시 그리지 않고 표시만 맞춘다(누른 단추가 그대로 남도록) */
  function syncFsVoicePop() {
    if (!S.vpopOpen) return;
    var now = $("o3FsVoiceNow"); if (now) now.textContent = voiceNowLine();
    var opts = $("o3FsVoiceOpts"); if (!opts) return;
    var mode = voiceMode(), bs = opts.querySelectorAll(".o3-vpopt");
    for (var i = 0; i < bs.length; i++) { var on = bs[i].getAttribute("data-val") === mode; bs[i].classList.toggle("on", on); bs[i].setAttribute("aria-pressed", on ? "true" : "false"); }
  }
  function fsVoiceToggle(open) {
    S.vpopOpen = (open == null) ? !S.vpopOpen : !!open;
    paintFsVoicePop();
    paintFsVoiceBtn();
  }

  function lobbyHtml() {
    var s = S.settings, h = "";
    var q = S.pendingQuick ? QMAP[S.pendingQuick] : null;
    if (q) {
      h += '<div class="o3-quickban"><b>🎬 만화 연계 · 45초 스프린트</b><span>' + esc(q.id + " · " + q.topic) + " — " + esc(q.question) + '</span>' +
        '<button type="button" data-act="quick-go" class="o3-big gold">⚖️ 이 문제로 45초 답해 보기</button>' +
        '<small>또는 아래에서 전체 4문항(3:00)으로 시작할 수 있습니다.</small></div>';
    }
    h += '<p class="o3-rec" id="o3Rec">' + esc(recommendLine()) + '</p>';
    h += '<div class="o3-set">';
    h += '<div class="o3-row2"><label for="o3No"><b>수험번호</b></label><input id="o3No" inputmode="numeric" maxlength="6" autocomplete="off" value="' + esc(s.no) + '" aria-label="수험번호 (선택, 숫자 1~6자리)">' +
      '<label for="o3Name"><b>성명</b></label><input id="o3Name" type="text" maxlength="12" autocomplete="off" value="' + esc(s.name) + '" placeholder="선택 — 비워도 됩니다" aria-label="성명 (선택)"></div>';
    function chips(grp, label, hint) {
      var o = grp === "scope" ? scopeOpts() : OPTS[grp], x = '<div class="o3-grp"><b>' + label + '</b><div class="o3-chips" role="group" aria-label="' + label + '">';
      for (var i = 0; i < o.length; i++) {
        var extra = "";
        if (grp === "answerMode" && o[i][0] === "mic" && !micSupported()) extra = " (이 브라우저 미지원)";
        if (grp === "view" && o[i][0] === "3d" && D.failed) extra = " (3D 불가 → 2D)";
        x += '<button type="button" class="o3-chip' + (s[grp] === o[i][0] ? " on" : "") + '" data-act="chip" data-grp="' + grp + '" data-val="' + o[i][0] + '" aria-pressed="' + (s[grp] === o[i][0] ? "true" : "false") + '">' + esc(o[i][1] + extra) + '</button>';
      }
      x += '</div>' + (hint ? '<small class="o3-hint">' + hint + '</small>' : '') + '</div>';
      return x;
    }
    h += chips("mood", "고사장 분위기", "😤 실전 압박 = 무표정·끄덕임 적음·질문 즉시(비하는 없음)");
    h += chips("answerMode", "답변 방식", "🃏 카드 = 조용한 곳에서도 OK · 🎤 마이크 = Chrome 음성인식 · 🗣 자가채점 = 말하고 직접 체크");
    h += chips("scope", "출제 범위 · 연습 유형", "전체 = 실전 모의 4문항 무작위 추첨 · 개정 = 2026 개정규정 반영 문제 · 돌발·압박 = 사례·함정·압박형 · ①~⑤ = 영역별");
    h += chips("probe", "꼬리질문", "답변을 마치면 판정관이 ‘probes’에서 1개를 더 묻습니다(전체 3분 안)");
    h += chips("sound", "소리", "AI 성우는 이미 준비된 경우에만 — 아니면 폰 성우로 바로 읽습니다 · 끄기 = 자막만");
    h += voiceGroupHtml();
    h += chips("view", "화면", "3D가 안 되는 기기·저사양이면 간단 뽑기(2D)로 같은 문제를 풉니다");
    h += '</div>';
    h += '<button type="button" class="o3-big gold" data-act="go" id="o3GoBtn">⚖️ 고사장 들어가기</button>';
    h += '<p class="o3-tip">입실 예절 — <b>모자 벗기 · 단정한 복장 · 밝은 목소리로 인사 · 판정관을 보며 말하기</b>. 첫 카드를 펼치는 순간부터 <b>3:00</b>이 흐릅니다.</p>';
    h += '<div class="o3-lobbyfoot"><button type="button" class="o3-sbtn" data-act="rec-toggle" id="o3RecBtn">📊 내 기록·오답 노트</button>' +
      '<button type="button" class="o3-sbtn" data-act="ai-prep" id="o3AiBtn">🤖 AI 성우 준비</button><span class="o3-aist" id="o3AiSt"></span></div>';
    var nF = (FACTS && FACTS.items) ? FACTS.items.length : 0;
    h += '<div class="o3-studybar"><b>📚 빠른 학습 — 시험 전 5분</b>' +
      '<button type="button" class="o3-sbtn gold" data-act="study" data-kind="facts" id="o3StudyFactsBtn">🔍 오답·개정 팩트체크 ' + nF + '선</button>' +
      '<button type="button" class="o3-sbtn gold" data-act="study" data-kind="cheat" id="o3StudyCheatBtn">🧭 2026 개정 수치 치트시트</button>' +
      '<button type="button" class="o3-sbtn gold" data-act="study" data-kind="frames" id="o3StudyFramesBtn">🗣️ 상황별 답변 틀</button></div>';
    h += '<div class="o3-records" id="o3Records" hidden></div>';
    h += '<p class="o3-note">※ 이 연습은 공개 기출·예상문제와 협회 경기규칙을 바탕으로 만든 <b>학습용</b>입니다. 실제 시험 문제는 매일 달라질 수 있어요. 합격 기준 70점(2026년 공고).</p>';
    return h;
  }
  function paintLobby() {
    var box = $("o3Lobby"); if (!box) return;
    box.innerHTML = lobbyHtml();
    var wrap = $("o3Wrap"); if (wrap) wrap.setAttribute("data-stage", "lobby");
    $("o3Lobby").hidden = false; var st = $("o3Stage"), rw = $("o3ResultWrap"); if (st) st.hidden = true; if (rw) rw.hidden = true;
    paintAiSt(); paintRecords();
  }
  function paintAiSt() {
    var el = $("o3AiSt"); if (!el) return;
    try {
      if (!window.PG_TTS) { el.textContent = "AI 성우 엔진 없음 — 📱 폰 성우로 읽습니다"; return; }
      var i = window.PG_TTS.info ? window.PG_TTS.info() : null;
      if (i && i.state === "ready" && window.PG_TTS.engine() === "ai") el.textContent = "🤖 AI 성우 준비됨 (" + (window.PG_TTS.presetName ? window.PG_TTS.presetName() : "") + ")";
      else if (i && i.state === "loading") el.textContent = "🤖 AI 성우 준비 중… " + (i.progress || 0) + "%";
      else el.textContent = "지금은 📱 폰 성우 · 처음 1회 약 277MB";
    } catch (e) {}
  }
  function paintRecords() {
    var box = $("o3Records"); if (!box) return;
    if (!S.recordsOpen) { box.hidden = true; return; }
    box.hidden = false;
    var h = '<div class="o3-rec-hd">📊 최근 응시 기록 <small>' + esc("이 폰에만 저장 · IndexedDB parkgolf_oral3d_v1") + '</small></div>';
    var list = S.attempts.filter(function (a) { return a.score != null; }).slice(0, 10);
    if (!list.length) h += '<div class="o3-empty">아직 응시 기록이 없습니다. [⚖️ 고사장 들어가기]로 한 번 풀어 보세요.</div>';
    else {
      h += '<div class="o3-reclist">';
      list.forEach(function (a) {
        var d = String(a.at || "").replace("T", " ").slice(5, 16);
        h += '<div class="o3-recrow"><b>' + esc(a.score) + '점</b><span>' + esc(a.quick ? "45초 스프린트" : (GRADE_LABEL[a.grade] || "")) + ' · ' + esc(MOOD_LABEL[a.mode] || a.mode || "") + ' · ' + esc(MODE_LABEL[a.answerMode] || "") + '</span><em>' + esc(d) + '</em></div>';
      });
      h += '</div>';
    }
    var notes = S.notes.slice().sort(function (a, b) { return (b.count || 0) - (a.count || 0); }).slice(0, 5);
    h += '<div class="o3-rec-hd">📝 자주 빠뜨리는 것 TOP 5</div>';
    if (!notes.length) h += '<div class="o3-empty">오답 노트가 비어 있습니다. 결과지에서 [📝 오답 노트 담기]를 눌러 보세요.</div>';
    else {
      h += '<ol class="o3-notes">';
      notes.forEach(function (n) { var q = QMAP[n.questionId]; h += '<li><b>' + esc(n.keyword) + '</b> <small>' + esc(q ? q.id + " " + q.topic : "") + ' · ' + esc(n.count || 1) + '회</small></li>'; });
      h += '</ol>';
    }
    box.innerHTML = h;
  }

  /* ---------- 빠른 학습 (오답·개정 팩트체크 62선 · 2026 개정 수치 치트시트 · 상황별 답변 틀) ---------- */
  function studyTabs() {
    var st = S.study; if (!st) return [];
    if (st.kind === "facts") {
      var f = FACTS || { items: [], part1: 0, part2: 0 };
      return [["all", "전체 " + ((f.items || []).length)], ["p1", "1차 " + (f.part1 || 0)], ["p2", "2차 " + (f.part2 || 0)]];
    }
    if (st.kind === "cheat") {
      var c = CHEAT || { groups: [] };
      var out = [["all", "전체"]];
      (c.groups || []).forEach(function (g) { out.push([g, g]); });
      return out;
    }
    return [["frames", "답변 틀 6"], ["time", "3분 시간표"], ["pressure", "압박 질문 24"], ["sudden", "돌발 상황 10"], ["sudden50", "돌발 질문 50"], ["templates", "모범 문장"], ["plines", "압박 표현 6"]];
  }
  function openStudy(kind) {
    S.study = { kind: kind || "facts", tab: (kind === "cheat") ? "all" : (kind === "frames" ? "frames" : "all"), q: "" };
    var md = $("o3StudyModal"); if (!md) return;
    paintStudy(); md.hidden = false;
    var box = $("o3StudyBox"); if (box) { try { box.scrollTop = 0; } catch (e) {} }
  }
  function closeStudy() { var md = $("o3StudyModal"); if (md) md.hidden = true; S.study = null; }
  function paintStudy() {
    var box = $("o3StudyBox"), st = S.study; if (!box || !st) return;
    var tabs = studyTabs();
    var title = st.kind === "facts" ? ((FACTS && FACTS.title) || "오답·개정 팩트체크") : st.kind === "cheat" ? ((CHEAT && CHEAT.title) || "2026 개정 수치 치트시트") : ((FRAMES && FRAMES.title) || "상황별 답변 틀");
    var sub = st.kind === "facts" ? ((FACTS && FACTS.sub) || "") : st.kind === "cheat" ? ((CHEAT && CHEAT.sub) || "") : ((FRAMES && FRAMES.sub) || "");
    var ico = st.kind === "facts" ? "🔍 " : st.kind === "cheat" ? "🧭 " : "🗣️ ";
    var h = '<div class="o3-studyhd"><div><b>' + ico + esc(title) + '</b><span>' + esc(sub) + '</span></div>' +
      '<button type="button" class="o3-sbtn o3-studyx" data-act="study-close" id="o3StudyClose" aria-label="빠른 학습 닫기">✕ 닫기</button></div>';
    h += '<div class="o3-stabs" role="tablist" aria-label="빠른 학습 갈래">';
    tabs.forEach(function (t) {
      var on = st.tab === t[0];
      h += '<button type="button" class="o3-stab' + (on ? " on" : "") + '" data-act="study-tab" data-tab="' + esc(t[0]) + '" role="tab" aria-selected="' + (on ? "true" : "false") + '">' + esc(t[1]) + '</button>';
    });
    h += '</div>';
    if (st.kind !== "frames") h += '<input type="search" id="o3StudyQ" class="o3-studyq" inputmode="search" autocomplete="off" placeholder="검색 — 예: 4타, 한 손 퍼팅, 220mm" value="' + esc(st.q || "") + '" aria-label="빠른 학습 검색">';
    h += '<div id="o3StudyList" class="o3-studylist"></div>';
    box.innerHTML = h;
    paintStudyList();
  }
  function paintStudyList() {
    var el = $("o3StudyList"), st = S.study; if (!el || !st) return;
    var qn = norm(st.q || "");
    function hit(a) { return !qn || norm(a).indexOf(qn) >= 0; }
    var h = "", i;
    if (st.kind === "facts") {
      var F = FACTS || { items: [] };
      var items = (F.items || []).filter(function (it) {
        if (st.tab === "p1" && it.part !== 1) return false;
        if (st.tab === "p2" && it.part !== 2) return false;
        return hit([it.myth, it.fact, it.basis, it.src].join(" "));
      });
      if (st.tab === "all" && F.tip && !qn) h += '<p class="o3-studyjet">💡 ' + esc(F.tip) + '</p>';
      h += '<p class="o3-studycnt">' + items.length + '건 표시' + (qn ? ' (검색: ' + esc(st.q) + ')' : '') + '</p>';
      items.forEach(function (it) {
        h += '<div class="o3-fact">' +
          '<div class="o3-fact-top"><span class="o3-fact-n">' + (it.part === 1 ? '#' + esc(it.code || it.n) : '2차 ' + esc(it.code || it.n)) + '</span>' + (it.src ? '<span class="o3-fact-src">' + esc(it.src) + '</span>' : '') + '</div>' +
          '<div class="o3-fact-myth"><b>❌ 흔한 오개념</b><span>' + esc(it.myth) + '</span></div>' +
          '<div class="o3-fact-true"><b>✅ 원문 팩트</b><span>' + esc(it.fact) + '</span></div>' +
          '<div class="o3-fact-basis">근거 · ' + esc(it.basis) + '</div></div>';
      });
      if (!items.length) h += '<div class="o3-empty">검색 결과가 없습니다. 다른 낱말로 찾아보세요.</div>';
      el.innerHTML = h; return;
    }
    if (st.kind === "cheat") {
      var C = CHEAT || { items: [] };
      var ci = (C.items || []).filter(function (it) {
        if (st.tab !== "all" && it.g !== st.tab) return false;
        return hit([it.k, it.v, it.b, it.g].join(" "));
      });
      h += '<p class="o3-studycnt">' + ci.length + '건 표시' + (qn ? ' (검색: ' + esc(st.q) + ')' : '') + '</p>';
      ci.forEach(function (it) {
        h += '<div class="o3-cheat"><div class="o3-cheat-top"><b>' + esc(it.k) + '</b><span>' + esc(it.g) + '</span></div><p>' + esc(it.v) + '</p><small>조문 · ' + esc(it.b) + '</small></div>';
      });
      if (!ci.length) h += '<div class="o3-empty">검색 결과가 없습니다. 다른 낱말로 찾아보세요.</div>';
      el.innerHTML = h; return;
    }
    if (st.tab === "frames") {
      ((FRAMES && FRAMES.items) || []).forEach(function (f) {
        h += '<div class="o3-frame"><div class="o3-frame-hd"><b>' + esc(f.name) + '</b><em>' + esc(f.code) + '</em>' + (f.tail ? '<small>' + esc(f.tail) + '</small>' : '') + '</div><ol>';
        (f.steps || []).forEach(function (s) { h += '<li>' + (s.k ? '<b>' + esc(s.k) + '</b>' : '') + '<span>' + esc(s.v) + '</span></li>'; });
        h += '</ol>' + (f.note ? '<p class="o3-frame-note">💬 ' + esc(f.note) + '</p>' : '') + '</div>';
      });
    } else if (st.tab === "time") {
      h += '<p class="o3-studycnt">시작 신호부터 3:00 — 문제를 펼치는 순간부터 타이머가 돕니다.</p>';
      ((TIMEPLAN && TIMEPLAN.rows) || []).forEach(function (r) {
        h += '<div class="o3-tp"><div class="o3-tp-hd"><b>' + esc(r.seg) + '</b><em>' + esc(r.t) + '</em></div><span>' + esc(r.what) + '</span><small>⏱ ' + esc(r.stop) + '</small></div>';
      });
    } else if (st.tab === "pressure") {
      ((PRESSURE && PRESSURE.rows) || []).forEach(function (r, k) {
        h += '<div class="o3-pq"><div class="o3-pq-hd"><span>#' + (k + 1) + ' · ' + esc(r.type) + '</span></div><b>“' + esc(r.q) + '”</b>' +
          '<small>왜 묻나 · ' + esc(r.why) + '</small><p>' + esc(r.a) + '</p></div>';
      });
    } else if (st.tab === "sudden") {
      ((SUDDEN && SUDDEN.rows) || []).forEach(function (r) {
        h += '<div class="o3-pq"><div class="o3-pq-hd"><span>돌발 #' + esc(r.n) + '</span></div><b>' + esc(r.s) + '</b><p>' + esc(r.a) + '</p></div>';
      });
    } else if (st.tab === "sudden50") {
      ((SUDDEN50 && SUDDEN50.rows) || []).forEach(function (r) {
        h += '<div class="o3-q50"><b>' + esc(r.n) + '. ' + esc(r.q) + '</b><span>' + esc(r.a) + '</span></div>';
      });
    } else if (st.tab === "templates") {
      ((TEMPLATES && TEMPLATES.rows) || []).forEach(function (r) {
        h += '<div class="o3-tpl"><b>' + esc(r.k) + '</b><span>' + esc(r.v) + '</span></div>';
      });
    } else if (st.tab === "plines") {
      ((PLINES && PLINES.rows) || []).forEach(function (r) {
        h += '<div class="o3-pq">' + (r.q ? '<b>' + esc(r.q) + '</b>' : '') + '<p>' + esc(r.a) + '</p></div>';
      });
    }
    el.innerHTML = h;
  }

  /* ---------- 고사장 HUD ---------- */
  function goStage(st) { S.stage = st; if (S.sess) S.sess.stage = st; var w = $("o3Wrap"); if (w) w.setAttribute("data-stage", st); paintStage(); }
  function allDrawn() { return S.sess && S.sess.drawn.length >= (S.sess.quick ? 1 : 4); }
  function drawnCount(box) { if (!S.sess) return 0; var n = 0; S.sess.drawn.forEach(function (d) { if (d.box === box) n++; }); return n; }
  function curQi() { if (!S.sess) return null; var i = S.sess.cur; return i >= 0 && i < S.sess.qs.length ? S.sess.qs[i] : null; }

  function paintStage() {
    if (!S.sess) { paintLobby(); return; }
    var lob = $("o3Lobby"), stg = $("o3Stage"), rw = $("o3ResultWrap");
    if (lob) lob.hidden = true; if (rw) rw.hidden = true; if (stg) stg.hidden = false;
    /* 시점 버튼 */
    var viewNow = S.sess.view === "2d" ? "2d" : D.view;
    ["fp", "wide", "speaker"].forEach(function (v) { var b = $({ fp: "o3ViewFp", wide: "o3ViewWide", speaker: "o3ViewSpk" }[v]); if (b) { b.classList.toggle("on", v === viewNow); b.setAttribute("aria-pressed", v === viewNow ? "true" : "false"); } });
    /* 2D 패널 */
    var two = $("o3TwoD");
    if (two) { two.hidden = S.sess.view !== "2d"; paint2D(); }
    var cv = $("o3Canvas"); if (cv) cv.style.visibility = S.sess.view === "2d" ? "hidden" : "visible";
    var note = $("o3CvNote"); if (note) { note.textContent = S.stage === "draw" ? "통에 꽂힌 카드를 탭하거나, 아래 [카드 뽑기] 버튼을 눌러도 됩니다 · 좌우로 끌면 고개가 돌아갑니다" : (S.stage === "next" ? "펼칠 카드를 탭하거나 아래 [펼치기] 버튼을 누르세요" : "화면을 좌우로 끌면 고개를 돌려 봅니다"); note.hidden = S.sess.view === "2d"; }
    paintTimer(); paintProg(); paintStrip(); paintQHead(); paintCue(); paintAnswer(); paintActions(); paintViewbar(); paintFsBar(); paintFsFoot();
    if (S.sess.view === "3d" && D.ok) { if (D.view === "wide" && D.controls) D.controls.enabled = true; startLoop(); applyDrawnCards3D(); }
  }
  function paintViewbar() {
    var vb = document.querySelector(".o3-viewbar"); if (!vb) return;
    vb.hidden = S.sess && S.sess.view === "2d";
  }
  function paintProg() {
    var el = $("o3Prog"); if (!el) return;
    if (!S.sess) { el.textContent = ""; return; }
    if (S.sess.quick) { el.textContent = "45초 스프린트 · " + S.sess.qs[0].q.id + " " + S.sess.qs[0].q.topic; return; }
    el.textContent = "규정 " + drawnCount("규정") + "/2 · 지도방법 " + drawnCount("지도방법") + "/2";
  }
  function paintStrip() {
    var el = $("o3Strip"); if (!el) return;
    if (!S.sess || S.stage === "enter") { el.hidden = true; return; }
    el.hidden = false;
    var h = "";
    for (var i = 0; i < (S.sess.quick ? 1 : 4); i++) {
      var d = S.sess.drawn[i];
      var box = d ? d.box : (i < 2 ? "규정" : "지도방법");
      var col = box === "규정" ? "reg" : "gui";
      var qi = S.sess.qs[i];
      var stateTxt = qi && qi.revealAt != null ? (qi.done ? "✓ 답변" : "● 답변 중") : (d ? "뒷면" : "—");
      h += '<div class="o3-slot ' + col + (qi && qi.revealAt != null ? (qi.done ? " done" : " live") : "") + '"><b>' + (i + 1) + '</b><span>' + box + (d && d.q ? " · " + esc(d.q.topic) : "") + '</span><em>' + stateTxt + '</em></div>';
    }
    el.innerHTML = h;
  }
  function paintQHead() {
    var el = $("o3QHead"); if (!el) return;
    var qi = curQi();
    if (!qi || qi.revealAt == null) { el.hidden = true; el.innerHTML = ""; return; }
    el.hidden = false;
    var jd = JUDGES[qi.judge];
    el.innerHTML = '<div class="o3-qtag ' + (qi.box === "규정" ? "reg" : "gui") + '">문항 ' + (qi.idx + 1) + ' · ' + qi.box + ' · ' + esc(qi.q.id) + '</div>' +
      '<div class="o3-qtx">' + esc(qi.q.question) + '</div>' +
      '<div class="o3-qmeta"><span>질문 ' + esc(jd.name) + '</span><span>' + esc(qi.q.topic) + '</span><span>' + esc(qi.q.freq || "") + '</span></div>' +
      (qi.q.comicLink ? '<div class="o3-qcomic">🎬 ' + esc(qi.q.comicLink) + '</div>' : "");
  }
  function paintTimer() {
    var big = $("o3TimerBig"), fill = $("o3TimerFill"), lab = $("o3TimerLab"), bar = $("o3TimerBar");
    if (!S.sess) return;
    var rem = Math.max(0, S.sess.limit - (S.sess.elapsed || 0));
    var txt = fmtT(rem);
    var fsHot = !!(S.sess.started && S.sess.timerOn && rem <= 10);
    if (big) { big.textContent = S.sess.started ? txt : fmtT(S.sess.limit); big.classList.toggle("run", !!S.sess.timerOn); big.classList.toggle("warn", S.sess.started && rem <= 30); big.classList.toggle("low", S.sess.started && rem <= 60 && rem > 30); big.classList.toggle("hot", fsHot); }
    var fst = $("o3FsTime");
    if (fst) { fst.textContent = "⏱ " + (S.sess.started ? txt : fmtT(S.sess.limit)); fst.classList.toggle("hot", fsHot); }
    var qi = curQi();
    var showBar = !!(qi && qi.revealAt != null);
    if (bar) bar.hidden = !showBar;
    if (showBar) {
      var qt = Math.max(0, (S.sess.elapsed || 0) - (qi.revealAt || 0));
      if (fill) fill.style.width = Math.min(100, qt / 45 * 100) + "%";
      if (lab) lab.textContent = "이 문제 " + Math.floor(qt) + "초 / 권장 45초" + (qt > 45 ? " — 다음 문제로 넘어가도 좋아요" : "");
      if (bar) bar.classList.toggle("over", qt > 45);
    }
    if (D.ok) {
      var sec = Math.ceil(rem);
      if (sec !== D.timerSec || fsHot) { D.timerSec = sec; var blink = S.sess.timerOn && rem <= 30 && (Math.floor(Date.now() / 400) % 2 === 0); drawTimer3D(txt, blink, fsHot); }
    }
  }
  function paintCue() {
    var el = $("o3Cue"); if (!el) return;
    var qi = curQi();
    if (!qi || qi.revealAt == null || S.sess.stage !== "answer") { el.hidden = true; return; }
    el.hidden = false;
    var qt = (S.sess.elapsed || 0) - (qi.revealAt || 0);
    var active;
    if (qi.ans.via === "card" && qi.ans.picks.length) {
      active = 0; qi.ans.picks.forEach(function (id) { var c = chipById(qi, id); if (c && c.kind === "k") active = Math.max(active, c.bucket); if (c && c.kind === "L") active = 3; });
    } else active = qt < 12 ? 0 : qt < 24 ? 1 : qt < 36 ? 2 : 3;
    var h = "";
    CUES.forEach(function (c, i) { h += '<span class="' + (i === active ? "on" : (i < active ? "past" : "")) + '">' + (i + 1) + ". " + c + '</span>'; });
    el.innerHTML = h;
  }

  function paint2D() {
    var el = $("o3TwoD"); if (!el || !S.sess) return;
    if (S.sess.view !== "2d") { el.hidden = true; return; }
    el.hidden = false;
    var h = "";
    if (S.stage === "enter") { h = '<div class="o3-2dnote">간단 뽑기(2D) 모드 — 아래 [🙇 인사하고 앉기]를 누르면 문제가 준비됩니다.</div>'; el.innerHTML = h; return; }
    if (S.stage === "draw") {
      h += '<div class="o3-2dbins">';
      ["규정", "지도방법"].forEach(function (box) {
        var rem = S.sess.bins[box].cards.filter(function (c) { return !c.drawn; });
        h += '<div class="o3-2dbin ' + (box === "규정" ? "reg" : "gui") + '"><b>' + (box === "규정" ? "🟩 규정 통" : "🟥 지도방법 통") + '</b><div class="o3-2dgrid">';
        rem.forEach(function (c, i) { h += '<button type="button" class="o3-2dcard back" data-act="drawslot" data-box="' + box + '" data-slot="' + c.slot + '">?</button>'; });
        if (!rem.length) h += '<em>다 뽑았습니다</em>';
        h += '</div></div>';
      });
      h += '</div>';
    } else {
      h += '<div class="o3-2ddrawn">';
      var n = S.sess.quick ? 1 : 4;
      for (var i = 0; i < n; i++) {
        var qi = S.sess.qs[i], d = S.sess.drawn[i];
        if (!d) { h += '<div class="o3-2dpos empty"><b>' + (i + 1) + '</b><span>빈 자리</span></div>'; continue; }
        if (qi && qi.revealAt != null) {
          h += '<div class="o3-2dpos open ' + (d.box === "규정" ? "reg" : "gui") + '"><b>' + (i + 1) + ' · ' + esc(d.box) + '</b><span>' + esc(qi.q.question) + '</span><em>' + esc(qi.q.id + " " + qi.q.topic) + '</em></div>';
        } else if (S.stage === "next" && qi && qi.idx === S.sess.nextIdx) {
          h += '<button type="button" class="o3-2dpos next ' + (d.box === "규정" ? "reg" : "gui") + '" data-act="flip"><b>' + (i + 1) + ' · ' + esc(d.box) + '</b><span>뒷면 — 눌러서 펼치기</span><em>📄 펼치기</em></button>';
        } else {
          h += '<div class="o3-2dpos back ' + (d.box === "규정" ? "reg" : "gui") + '"><b>' + (i + 1) + ' · ' + esc(d.box) + '</b><span>뒷면</span></div>';
        }
      }
      h += '</div>';
    }
    el.innerHTML = h;
  }

  /* ---------- 답변 UI ---------- */
  function paintAnswer() {
    var el = $("o3Answer"); if (!el) return;
    var qi = curQi();
    if (!qi || qi.revealAt == null || S.stage !== "answer" || qi.done) { el.hidden = true; el.innerHTML = ""; return; }
    el.hidden = false;
    if (!qi.chips) buildChips(qi);
    var via = qi.ans.via || S.sess.answerMode || "card";
    var h = "";
    /* 답변 방식 전환 */
    h += '<div class="o3-modesw" role="group" aria-label="답변 방식 바꾸기"><span>답변 방식</span>';
    [["card", "🃏 카드"], ["mic", "🎤 마이크"], ["self", "🗣 자가채점"]].forEach(function (m) {
      h += '<button type="button" class="o3-mbtn' + (via === m[0] ? " on" : "") + '" data-act="mode" data-val="' + m[0] + '" aria-pressed="' + (via === m[0] ? "true" : "false") + '">' + m[1] + '</button>';
    });
    h += '</div>';
    if (via === "card") {
      var picks = qi.ans.picks;
      h += '<div class="o3-picked" id="o3Picked">';
      if (picks.length) {
        picks.forEach(function (id, i) { var c = chipById(qi, id); if (!c) return; h += '<button type="button" class="o3-pk' + (c.kind === "r" ? " rf" : "") + '" data-act="chip-pick" data-id="' + id + '"><b>' + (i + 1) + '</b>' + (c.kind === "r" ? "⚠ " : "") + esc(c.text) + '</button>'; });
      } else h += '<span class="o3-ph">탭한 순서대로 답변이 됩니다 — 정의 → 처리 → 벌타·주의 → 지도자 한마디</span>';
      h += '</div>';
      h += '<div class="o3-chips2" id="o3ChipGrid">';
      qi.chips.forEach(function (c) {
        var sel = picks.indexOf(c.id) >= 0;
        h += '<button type="button" class="o3-achip' + (sel ? " sel" : "") + (sel && c.kind === "r" ? " rf" : "") + (c.kind === "L" ? " ld" : "") + '" data-act="chip-pick" data-id="' + c.id + '" aria-pressed="' + (sel ? "true" : "false") + '">' + (sel && c.kind === "r" ? "⚠ " : "") + esc(c.text) + '</button>';
      });
      h += '</div>';
      h += '<button type="button" class="o3-unk' + (qi.ans.unknown ? " on" : "") + '" data-act="unknown" aria-pressed="' + (qi.ans.unknown ? "true" : "false") + '">🤷 모르겠습니다 (솔직하게 — 태도 점수)</button>';
    } else if (via === "mic") {
      h += '<div class="o3-micbox">';
      h += '<button type="button" class="o3-big green" data-act="mic-start" id="o3MicBtn"' + (micActive ? ' disabled' : '') + '>🎤 답변 시작 (응답 중…)</button>';
      h += '<button type="button" class="o3-sbtn" data-act="mic-stop"' + (micActive ? '' : ' disabled') + '>■ 말하기 끝</button>';
      h += '<div class="o3-transcript" id="o3Transcript" aria-live="polite">' + (qi.ans.text || qi.ans.interim ? esc(qi.ans.text) + '<i>' + esc(qi.ans.interim) + '</i>' : '<span class="o3-ph">[🎤 답변 시작]을 누르고 말하면 여기에 자막이 나옵니다</span>') + '</div>';
      h += '<div class="o3-klights" id="o3Kl">';
      qi.q.keywords.forEach(function (k, ki) { var on = kwHit(k[0], (qi.ans.text || "") + " " + (qi.ans.interim || "")); h += '<span class="' + (on ? "on" : "") + '">' + (on ? "🟢 " : "⚪ ") + esc(k[0]) + '</span>'; });
      h += '</div></div>';
    } else {
      /* 자가채점 */
      if (!qi.ans.submitted) {
        h += '<div class="o3-selfbox"><p class="o3-selflead">문제를 보고 <b>소리 내어 답</b>한 뒤, 아래 [✅ 답변 마치기]를 누르면 <b>자가점검 5문항</b>이 열립니다.</p><div class="o3-klights">';
        qi.q.keywords.forEach(function (k) { h += '<span>💡 ' + esc(k[0]) + '</span>'; });
        h += '</div></div>';
      } else {
        h += '<div class="o3-selfchk"><b>🙋 자가점검 — 스스로에게 정직하게</b><div class="o3-selfgrid">';
        ["정의로 시작했는가", "기준점·거리를 말했는가", "2벌타(또는 예외)를 말했는가", "3분을 넘기지 않고 답했는가", "지도자 관점 한 문장을 넣었는가"].forEach(function (t, i) {
          h += '<button type="button" class="o3-selfit' + (qi.ans.selfChecks[i] ? " on" : "") + '" data-act="self-chk" data-i="' + i + '" aria-pressed="' + (qi.ans.selfChecks[i] ? "true" : "false") + '"><i>✓</i>' + esc(t) + '</button>';
        });
        h += '</div><b>말한 핵심 키워드에 표시하세요</b><div class="o3-klights">';
        qi.q.keywords.forEach(function (k, ki) { h += '<button type="button" class="o3-kchip' + (qi.ans.selfKw[ki] ? " on" : "") + '" data-act="self-kw" data-i="' + ki + '" aria-pressed="' + (qi.ans.selfKw[ki] ? "true" : "false") + '">' + (qi.ans.selfKw[ki] ? "✅ " : "⬜ ") + esc(k[0]) + '</button>'; });
        h += '</div></div>';
      }
    }
    el.innerHTML = h;
  }
  function paintActions() {
    var el = $("o3Actions"); if (!el) return;
    var s = S.sess; if (!s) { el.innerHTML = ""; return; }
    var h = "";
    if (S.stage === "enter") {
      h += '<div class="o3-enterbox"><b>입실 준비</b><span>모자 벗기 · 단정한 복장 · 밝은 목소리 · 판정관을 보고 인사</span></div>';
      h += '<button type="button" class="o3-big gold" data-act="enter-greet" id="o3GreetBtn">🙇 인사하고 앉기</button>';
      if (micSupported()) h += '<button type="button" class="o3-big" data-act="enter-mic" id="o3GreetMicBtn">🎤 직접 인사하기</button>';
      if (s.micGreetText) h += '<div class="o3-transcript">🎤 ' + esc(s.micGreetText) + '</div>';
    } else if (S.stage === "draw") {
      var rc = drawnCount("규정"), gc = drawnCount("지도방법");
      h += '<div class="o3-drawbar">';
      h += '<button type="button" class="o3-big green" data-act="draw" data-box="규정"' + (rc >= 2 ? ' disabled' : '') + '>🟩 규정 카드 뽑기 (' + (2 - rc) + '장 남음)</button>';
      h += '<button type="button" class="o3-big red" data-act="draw" data-box="지도방법"' + (gc >= 2 ? ' disabled' : '') + '>🟥 지도방법 카드 뽑기 (' + (2 - gc) + '장 남음)</button>';
      h += '</div><div class="o3-subbar">';
      h += '<button type="button" class="o3-sbtn" data-act="undo"' + (s.drawn.length && !s.undoUsed ? '' : ' disabled') + '>↩ 되돌리기' + (s.undoUsed ? " (사용함)" : " (1회)") + '</button>';
      h += '<button type="button" class="o3-sbtn" data-act="to2d">' + (s.view === "2d" ? "🎭 3D로 보기" : "🙈 간단히 뽑기(2D)") + '</button>';
      h += '</div>';
      if (allDrawn()) h += '<button type="button" class="o3-big gold" data-act="start" id="o3StartBtn">📄 펼치기 시작 — 1번 카드 (타이머 3:00 시작)</button>';
      if (s.binNote) h += '<p class="o3-hint">' + esc(s.binNote) + '</p>';
    } else if (S.stage === "next") {
      var nx = s.qs[s.nextIdx]; if (!nx) { el.innerHTML = ""; return; }
      h += '<button type="button" class="o3-big gold" data-act="flip" id="o3FlipBtn">📄 ' + (nx.idx + 1) + '번 카드 펼치기 — ' + nx.box + ' · ' + esc(nx.q.topic) + '</button>';
      h += '<p class="o3-hint">' + (s.timerOn ? "타이머가 흐르고 있습니다 — 남은 " + fmtT(Math.max(0, s.limit - s.elapsed)) : "펼치는 순간 타이머가 시작됩니다") + '</p>';
    } else if (S.stage === "answer") {
      var qi = curQi();
      if (qi && !qi.done) {
        if (qi.ans.via === "self" && !qi.ans.submitted) h += '<button type="button" class="o3-big gold" data-act="finish" id="o3FinishBtn">✅ 답변 마치기 → 자가점검 열기</button>';
        else if (qi.ans.via === "self") h += '<button type="button" class="o3-big gold" data-act="finish" id="o3FinishBtn">📊 이 답변으로 채점하고 계속</button>';
        else h += '<button type="button" class="o3-big gold" data-act="finish" id="o3FinishBtn">✅ 답변 마치기' + (qi.idx + 1 < s.qs.length ? " → 다음 문제" : " → 채점") + '</button>';
      }
    } else if (S.stage === "score") {
      h += '<div class="o3-enterbox"><b>채점 중…</b><span>세 위원이 점수판을 뒤집습니다</span></div>';
    }
    el.innerHTML = h;
  }

  /* ---------- 동작 핸들러 ---------- */
  function micSupported() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
  function onAct(act, btn) {
    if (act === "chip") {
      var grp = btn.getAttribute("data-grp"), val = btn.getAttribute("data-val");
      if (grp && val) { S.settings[grp] = val; saveSettings(); paintLobby(); if (grp === "mood") { /* default probe stays */ } }
      return;
    }
    if (act === "fs-exit") { showExitConfirm(); return; }
    if (act === "fs-stay") { S.exitConfirm = false; closeModal(); return; }
    if (act === "fs-leave") { S.exitConfirm = false; closeModal(); exitFs(); leaveSession(); return; }
    if (act === "fs-sound") { fsToggleSound(); return; }
    if (act === "fs-voice") { fsVoiceToggle(); return; }
    if (act === "fs-voice-close") { fsVoiceToggle(false); return; }
    if (act === "voice-preview") { voicePreview(); if (S.stage === "lobby" && !S.fs) { var vl = $("o3VoiceNowLbl"); if (vl) vl.textContent = voiceNowLine(); var ml = $("o3ModelNowLbl"); if (ml) ml.textContent = modelNowLine(); } syncFsVoicePop(); return; }
    if (act === "voice-pick") {
      var vg = btn.getAttribute("data-grp"), vv = btn.getAttribute("data-val");
      if (vg === "voice") {
        if (vv !== "default" && vv !== "shuffle" && !VOICE_DEF[vv]) return;
        S.settings.voice = vv; saveSettings();
        if (vv === "shuffle") rotateShuffle();
        toast(vv === "shuffle" ? "🔀 매 문항 자동 교체 — 문항이 바뀔 때마다 다른 성우로 읽습니다." : (vv === "default" ? "🎙️ 기본 성우 — 심사위원별 고정 목소리로 읽습니다." : "🎙️ 성우: " + vName(vv) + " — 질문·안내·꼬리질문·판정을 이 성우로 통일합니다."));
      } else if (vg === "modelVoice") {
        if (vv !== "same" && !VOICE_DEF[vv]) return;
        S.settings.modelVoice = vv; saveSettings();
        toast(vv === "same" ? "📖 모범답안 — 위 성우 선택을 따라갑니다." : "📖 모범답안 목소리: " + vName(vv));
      } else return;
      refreshVoiceUI();
      return;
    }
    if (act === "fs-replay") { fsReplay(); return; }
    if (act === "fs-main") { fsMain(); return; }
    if (act === "fs-next") { fsNext(); return; }
    if (act === "fs-again") { fsAgain(); return; }
    if (act === "fs-done") { fsGoOriginal(); return; }
    if (act === "go") { S.pendingQuick = null; startSession(null); return; }
    if (act === "quick-go") { var qid = S.pendingQuick; S.pendingQuick = null; startSession(qid); return; }
    if (act === "rec-toggle") { S.recordsOpen = !S.recordsOpen; paintRecords(); return; }
    if (act === "ai-prep") { aiPrep(); return; }
    if (act === "enter-greet") { doGreet(false); return; }
    if (act === "enter-mic") { doGreet(true); return; }
    if (act === "draw") { doDraw(btn.getAttribute("data-box"), null); return; }
    if (act === "drawslot") { doDraw(btn.getAttribute("data-box"), parseInt(btn.getAttribute("data-slot"), 10)); return; }
    if (act === "undo") { doUndo(); return; }
    if (act === "to2d") { S.sess.view = S.sess.view === "2d" ? "3d" : "2d"; if (S.sess.view === "3d" && !ensure3D()) { S.sess.view = "2d"; toast("3D를 열지 못해 간단 뽑기(2D)로 진행합니다."); } paintStage(); return; }
    if (act === "start") { doStart(); return; }
    if (act === "flip") { doFlipNext(); return; }
    if (act === "view") { setView(btn.getAttribute("data-val")); return; }
    if (act === "chip-pick") { pickChip(btn.getAttribute("data-id")); return; }
    if (act === "unknown") { toggleUnknown(); return; }
    if (act === "mode") { switchMode(btn.getAttribute("data-val")); return; }
    if (act === "finish") { onFinish(); return; }
    if (act === "mic-start") { micStartAnswer(); return; }
    if (act === "mic-stop") { micStopAnswer(); return; }
    if (act === "self-chk") { var qi = curQi(); if (!qi) return; var i = parseInt(btn.getAttribute("data-i"), 10); qi.ans.selfChecks[i] = !qi.ans.selfChecks[i]; paintAnswer(); paintCue(); return; }
    if (act === "self-kw") { var qj = curQi(); if (!qj) return; var k = parseInt(btn.getAttribute("data-i"), 10); qj.ans.selfKw[k] = !qj.ans.selfKw[k]; paintAnswer(); return; }
    if (act === "probe-ok") { probeAnswer(); return; }
    if (act === "probe-show") { var pa = $("o3ProbeA"); if (pa) pa.hidden = false; return; }
    if (act === "consent-yes") { S.consent = true; closeModal(); var f = S.consentThen; S.consentThen = null; S.consentNoThen = null; if (f) f(); return; }
    if (act === "consent-no") { closeModal(); S.consentThen = null; var f2 = S.consentNoThen; S.consentNoThen = null; toast("카드 선택 모드로 연습합니다."); if (f2) f2(); return; }
    if (act === "read-model") { var qr = S.sess.qs[parseInt(btn.getAttribute("data-qi"), 10)]; if (qr) { toast("🔊 모범답안을 읽습니다 — 따라 말해 보세요."); speakModel(qr.q.model); } return; }
    if (act === "stop-read") { stopSpeak(); return; }
    if (act === "read-sentence") { var qs2 = S.sess.qs[parseInt(btn.getAttribute("data-qi"), 10)]; if (qs2) readSentenceFor(qs2.q, btn.getAttribute("data-kw")); return; }
    if (act === "save-notes") { saveNotesFromResult(); return; }
    if (act === "again") { startSession(S.sess && S.sess.quick ? S.sess.qs[0].q.id : null); return; }
    if (act === "again-scope") { startSession(null); return; }
    if (act === "lobby") { leaveSession(); return; }
    if (act === "rec-toggle2") { leaveSession(); S.recordsOpen = true; paintLobby(); return; }
    if (act === "read-all") { readAllModels(); return; }
    if (act === "study") { openStudy(btn.getAttribute("data-kind")); return; }
    if (act === "study-tab") { if (S.study) { S.study.tab = btn.getAttribute("data-tab"); paintStudy(); } return; }
    if (act === "study-close") { closeStudy(); return; }
  }
  function aiPrep() {
    if (!window.PG_TTS) { toast("AI 성우 엔진을 열지 못했습니다 — 폰 성우로 읽습니다."); return; }
    try {
      if (window.PG_TTS.ready() && window.PG_TTS.engine() === "ai") { toast("🤖 AI 성우가 이미 준비되어 있습니다."); return; }
      window.PG_TTS.setEngine("ai");
      toast("🤖 AI 성우 준비를 시작합니다 — 처음 1회 약 277MB");
      window.PG_TTS.prepare().then(function (ok) { paintAiSt(); toast(ok ? "🤖 AI 성우 준비 완료" : "AI 성우를 준비하지 못했습니다 — 폰 성우로 읽습니다."); }).catch(function () { paintAiSt(); });
      paintAiSt();
    } catch (e) { toast("AI 성우를 열지 못했습니다 — 폰 성우로 읽습니다."); }
  }
  function setView(v) {
    if (!S.sess) return;
    if (v === "2d") { S.sess.view = "2d"; paintStage(); return; }
    if (!ensure3D()) { toast("3D를 열지 못해 간단 뽑기(2D)로 진행합니다."); return; }
    S.sess.view = "3d"; D.view = v; D.vp = {};
    if (D.controls) {
      if (v === "wide") { D.controls.enabled = true; D.camera.position.set(1.5, 2.25, 2.45); D.controls.target.set(0, 0.86, -0.8); try { D.controls.update(); } catch (e) {} }
      else D.controls.enabled = false;
    }
    if (v === "wide" && !D.controls) D.wYaw = 0.5;
    if (v !== "wide") D.wYaw = 0;
    if (v === "fp") { D.yaw = 0; D.pitch = -0.25; }
    resize3D(); paintStage();
  }

  /* ---------- 입실·인사 ---------- */
  function doGreet(byMic) {
    var s = S.sess; if (!s || S.stage !== "enter") return;
    if (byMic && !micSupported()) { toast("이 브라우저는 마이크 음성인식을 지원하지 않아 인사 버튼으로 진행합니다."); byMic = false; }
    if (byMic && !S.consent) { S.consentThen = function () { doGreetMic(); }; S.consentNoThen = function () { doGreet(false); }; showConsent(); return; }
    if (byMic) { doGreetMic(); return; }
    finishGreet("안녕하십니까. 수험번호 " + s.no + (s.name ? " " + s.name : "") + "입니다.");
  }
  function finishGreet(said) {
    var s = S.sess; if (!s) return;
    s.greetDone = true;
    if (D.ok) { D.fpDip = performance.now(); D.greetT = performance.now(); }
    bubble(2, said || ("안녕하십니까. 수험번호 " + s.no + "입니다."));
    speakLine((s.name || s.no) + ", 안녕하십니까.", resolveVoice("sys", "v2"), 1.0);
    if (D.ok) { for (var i = 0; i < D.examiners.length; i++) judgeNod(i, 0.8); setJState("invite", 0); }
    setTimeout(function () { if (S.sess !== s || S.stage !== "enter") return; greetingInvite(); }, 1050);
  }
  function greetingInvite() {
    var s = S.sess; if (!s) return;
    if (s.quick) { goStage("next"); setJState("invite", 0); return; }
    goStage("draw");
    var line = s.mood === "mild" ? LINES.inviteMild : (s.mood === "pressure" ? LINES.invitePress : LINES.invite);
    bubble(0, LINES.invite); setJState("invite", 0);
    judgeSpeak(0, s.mood === "mild" ? LINES.invite + " " + LINES.inviteMild : (s.mood === "pressure" ? LINES.invite + " " + LINES.invitePress : LINES.invite));
  }
  function doGreetMic() {
    /* 직접 인사하기 — 4초 듣고 자막으로 보여 준 뒤 진행 */
    var s = S.sess; if (!s) return;
    if (D.ok) { D.fpDip = performance.now(); }
    var got = "";
    s.micGreetText = "🎤 인사 듣는 중…";
    paintActions();
    startRecognition(function (txt, isFinal) {
      got = txt; s.micGreetText = "🎤 " + txt; paintActions();
    }, function (err) {
      if (err) { toast("마이크 인사를 알아듣지 못해 기본 인사로 진행합니다."); }
      stopRecognition();
      finishGreet(got ? got : ("안녕하십니까. 수험번호 " + s.no + "입니다."));
    }, 4200);
  }

  /* ---------- 뽑기 ---------- */
  function doDraw(box, slot) {
    var s = S.sess; if (!s || S.stage !== "draw") return;
    if (drawnCount(box) >= 2) { toast("이 통에서는 이미 " + box + " 2장을 뽑았습니다."); return; }
    var bins = s.bins[box]; if (!bins) return;
    var card = null;
    if (slot != null) card = bins.cards[slot];
    if (!card || card.drawn) { var rem = bins.cards.filter(function (c) { return !c.drawn; }); if (!rem.length) return; card = rem[Math.floor(Math.random() * rem.length)]; }
    card.drawn = true;
    s.drawn.push({ box: box, q: card.q, slot: card.slot });
    var k = s.drawn.length - 1;
    /* 3D 카드 이동 */
    if (D.ok && s.view === "3d") {
      var dc = D.drawnCards[k], bc = D.binCards[box][card.slot];
      if (dc && bc) {
        setCardQuestion(dc, card.q, k + 1, box);
        dc.group.visible = true; dc.group.position.set(bc.group.position.x, bc.group.position.y, bc.group.position.z); dc.group.rotation.set(bc.group.rotation.x, 0, bc.group.rotation.z); dc.group.scale.set(1, 1, 1);
        dc.backTex = box === "규정" ? GREEN_BACK : RED_BACK;
        dc.isBack = true; dc.mat.map = dc.backTex.tex; dc.mat.needsUpdate = true;
        D.slotAnims.push({ kind: "move", card: dc, t0: performance.now(), dur: 420, arc: 0.10, from: { x: bc.group.position.x, y: bc.group.position.y, z: bc.group.position.z, rx: CARD_FLAT_X + 0.34, rz: bc.group.rotation.z }, to: { x: D.slotX[k], y: D.slotY + 0.001 * k, z: D.slotZ, rx: CARD_FLAT_X, rz: 0 } });
        bc.group.visible = false; bc.drawn = true;
      }
    }
    vibe(8);
    paintStage();
    if (allDrawn()) { setJState("invite", 0); if (D.ok) judgeNod(0, 0.5); }
  }
  function doUndo() {
    var s = S.sess; if (!s || S.stage !== "draw" || !s.drawn.length || s.undoUsed) return;
    var last = s.drawn.pop(); s.undoUsed = true;
    var b = (s.bins[last.box] || { cards: [] }).cards[last.slot]; if (b) b.drawn = false;
    if (D.ok) applyDrawnCards3D();
    toast("↩ 마지막 카드를 통에 돌려넣었습니다 (되돌리기 1회 사용).");
    paintStage();
  }
  function doStart() {
    var s = S.sess; if (!s || S.stage !== "draw" || !allDrawn()) return;
    s.qs = s.drawn.map(function (d, i) { return makeQi(d.q, i); });
    s.started = true; s.nextIdx = 0;
    bubble(0, LINES.start); setJState("greet", 0);
    judgeSpeak(0, s.mood === "pressure" ? LINES.start + " 바로 시작하십시오." : LINES.start);
    doFlipNext();
  }
  function doFlipNext() {
    var s = S.sess; if (!s) return;
    if (S.stage !== "next" && S.stage !== "draw") { if (S.stage !== "answer") return; }
    var idx = s.nextIdx; if (!s.qs.length) { s.qs = s.drawn.map(function (d, i) { return makeQi(d.q, i); }); }
    var qi = s.qs[idx]; if (!qi) { finishExam(false); return; }
    if (qi.revealAt != null) return;
    if (!s.started) s.started = true;
    if (!s.timerOn) startTimer();
    qi.revealAt = s.elapsed || 0;
    s.cur = idx;
    if (voiceMode() === "shuffle") rotateShuffle();   /* v2.73 : 문항이 바뀌면 직전과 다른 성우로 */
    if (!S.fs) enterFs();   /* v2.71 : 본격 구술시험 시작 → 화면 전체 몰입 구술시험장 */
    goStage("answer");
    flipCardVisual(idx);
    var jd = JUDGES[qi.judge];
    setJState("question", qi.judge);
    var numTxt = (SAY.qnumKo && SAY.qnumKo[idx]) ? SAY.qnumKo[idx] : (idx + 1) + "번";
    var readTxt = (idx === 0 ? "1번. " : numTxt + ". ") + qi.q.question;
    bubble(qi.judge, (idx === 0 ? "1번. " : numTxt + ". ") + qi.q.question);
    judgeSpeak(qi.judge, readTxt, function () {
      if (S.sess !== s || s.cur !== idx || S.stage !== "answer" || qi.done) return;
      setJState("listen", qi.judge);
      if (qi.q.probes && qi.q.probes.length && s.probe === "on" && s.mood !== "mild") bubble(qi.judge, qi.q.question);
    });
  }
  function flipCardVisual(idx) {
    var s = S.sess; if (!s) return;
    if (D.ok && s.view === "3d") {
      var dc = D.drawnCards[idx]; if (!dc || !dc.frontTex) return;
      dc.group.scale.x = 1; dc.isBack = false; dc.mat.map = dc.frontTex.tex; dc.mat.needsUpdate = true;
      D.slotAnims.push({ kind: "flip", card: dc, t0: performance.now(), dur: 360, swapped: true });
    }
    paintStage();
  }
  function startTimer() {
    var s = S.sess; if (!s || s.timerOn) return;
    s.timerOn = true; s.t0 = Date.now() - (s.elapsed || 0) * 1000; s.announced = {}; s._tickSec = -1;
    setTimeout(tickTimer, 150);
  }
  function stopTimer() { var s = S.sess; if (!s) return; s.timerOn = false; }
  function tickTimer() {
    var s = S.sess; if (!s || !s.timerOn) return;
    s.elapsed = Math.min(s.limit, (Date.now() - s.t0) / 1000);
    var left = s.limit - s.elapsed;
    /* v2.71 ① : 종료 10초 전부터 부드러운 시계 틱 (음소거가 아닐 때만, 볼륨 작게) */
    if (left <= 10 && left > 0 && soundOn()) {
      var tickNow = Math.ceil(left);
      if (tickNow !== s._tickSec) { s._tickSec = tickNow; audioTick(tickNow <= 3); }
    }
    if (s.limit >= 180) {
      if (left <= 30 && !s.announced.a30) { s.announced.a30 = 1; announceWarn(LINES.t30); }
      if (left <= 10 && !s.announced.a10) { s.announced.a10 = 1; announceWarn(LINES.t10); }
    } else {
      if (left <= 15 && !s.announced.a30) { s.announced.a30 = 1; announceWarn(LINES.t15q); }
      if (left <= 5 && !s.announced.a10) { s.announced.a10 = 1; announceWarn(LINES.t05q); }
    }
    var qi = curQi();
    if (qi && qi.revealAt != null && !qi.done && S.stage === "answer") {
      var qt = s.elapsed - qi.revealAt;
      if (qt > 45 && !qi.overCued) { qi.overCued = true; var fb = $("o3FinishBtn"); if (fb) fb.classList.add("pulse"); }
    }
    paintTimer(); paintCue();
    if (s.elapsed >= s.limit) { onTimeUp(); return; }
    setTimeout(tickTimer, 200);
  }
  function announceWarn(txt) {
    bubble("sys", txt); setJState("warn", 0);
    if (D.ok && D.examiners[0]) D.examiners[0].mouthUntil = performance.now() + Math.max(600, txt.length * 170);
    speakLine(txt, resolveVoice("sys", "v2"), moodMul(), function () { if (S.sess && S.sess.timerOn) setJState("listen", D.jfocus); });
    if (D.ok) judgeNod(0, 0.4); vibe(12);
  }
  function onTimeUp() {
    var s = S.sess; if (!s) return;
    stopTimer(); s.elapsed = s.limit;
    stopMic();
    var qi = curQi();
    if (qi && qi.revealAt != null && !qi.done) {
      var via = qi.ans.via || "card";
      var tried = (via === "card" && (qi.ans.picks.length > 0 || qi.ans.unknown)) || (via === "mic" && !!(qi.ans.text || qi.ans.interim)) || (via === "self" && qi.ans.submitted);
      qi.answerSec = Math.max(0, s.limit - qi.revealAt); qi.done = true;
      qi.comp = tried ? computeComp(qi) : zeroComp(qi);
    }
    bubble("sys", LINES.timeup); if (D.ok && D.examiners[0]) D.examiners[0].mouthUntil = performance.now() + 1400; speakLine(LINES.timeup, resolveVoice("sys", "v2"), moodMul());
    toast("⏱ 3분 종료 — 채점으로 넘어갑니다.");
    vibe([20, 40, 20]);
    setTimeout(function () { if (S.sess === s) finishExam(true); }, 900);
  }

  /* ---------- 답변 ---------- */
  function pickChip(id) {
    var qi = curQi(); if (!qi || qi.done || S.stage !== "answer") return;
    if ((qi.ans.via || "card") !== "card") return;
    var i = qi.ans.picks.indexOf(id);
    var c = chipById(qi, id);
    if (i >= 0) qi.ans.picks.splice(i, 1);
    else {
      qi.ans.picks.push(id);
      var jd = JUDGES[qi.judge];
      if (c && c.kind === "r") { /* red flag */ }
      else { judgeHit(qi.judge); if (D.ok) judgeNod(qi.judge, 0.4); }
      vibe(6);
      if (id === "L" || (c && c.kind === "k" && LEADER_RE.test(c.text))) { /* leader cue */ }
    }
    paintAnswer(); paintCue();
  }
  function toggleUnknown() {
    var qi = curQi(); if (!qi || qi.done) return;
    qi.ans.unknown = !qi.ans.unknown; paintAnswer();
  }
  function switchMode(m) {
    var qi = curQi(); if (!qi || qi.done) return;
    if (m === "mic") {
      if (!micSupported()) { toast("이 브라우저는 마이크 음성인식을 지원하지 않아 카드 모드로 연습합니다."); m = "card"; }
      else if (!S.consent) { S.consentThen = function () { switchMode("mic"); }; S.consentNoThen = function () { switchMode("card"); }; showConsent(); return; }
    }
    qi.ans.via = m; qi.ans.submitted = false; qi.ans.selfChecks = [false, false, false, false, false];
    stopMic();
    if (m !== "card") qi.ans.picks = [];
    paintStage();
  }
  function showConsent() {
    var box = $("o3ModalBox"), md = $("o3Modal");
    if (!box || !md) return;
    box.innerHTML = '<b>🎤 마이크 음성 답변 전 안내</b><p class="o3-mtx">' + esc(LINES.sttNotice) + '</p><div class="o3-mbtns">' +
      '<button type="button" class="o3-big green" data-act="consent-yes" id="o3ConsentYes">동의하고 시작</button>' +
      '<button type="button" class="o3-sbtn" data-act="consent-no" id="o3ConsentNo">카드 모드로</button></div>';
    md.hidden = false;
  }
  function closeModal() { var md = $("o3Modal"); if (md) md.hidden = true; }

  /* ---------- 마이크 인식 ---------- */
  var rec = null, recActive = false, recStopCb = null, recOnText = null, micActive = false;
  function startRecognition(onText, onEnd, ms) {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { onEnd("unsupported"); return; }
    try {
      rec = new SR(); rec.lang = "ko-KR"; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
      var finalTxt = "", interim = "";
      rec.onresult = function (ev) {
        finalTxt = ""; interim = "";
        for (var i = 0; i < ev.results.length; i++) { var r = ev.results[i]; if (r.isFinal) finalTxt += r[0].transcript + " "; else interim += r[0].transcript + " "; }
        recOnText && recOnText(finalTxt, interim);
      };
      rec.onerror = function (ev) {
        var er = ev.error || "error";
        if (er === "no-speech" || er === "aborted") return;
        try { rec.abort(); } catch (e) {}
        recActive = false; stopTimerRec();
        if (onEnd) { var cb = onEnd; onEnd = null; cb(er); }
      };
      rec.onend = function () { if (recActive) { try { rec.start(); } catch (e) {} } };
      recActive = true; recOnText = onText;
      rec.start();
      stopTimerRec();
      recTimer = setTimeout(function () { if (recActive) { recActive = false; try { rec.stop(); } catch (e) {} } if (onEnd) { var cb2 = onEnd; onEnd = null; cb2(""); } }, ms || 60000);
    } catch (e) { if (onEnd) onEnd("error"); }
  }
  var recTimer = 0;
  function stopTimerRec() { if (recTimer) { clearTimeout(recTimer); recTimer = 0; } }
  function stopRecognition() { stopTimerRec(); recActive = false; try { if (rec) rec.stop(); } catch (e) {} recOnText = null; }
  function micStartAnswer() {
    var qi = curQi(); if (!qi || qi.done) return;
    if (!S.consent) { S.consentThen = function () { micStartAnswer(); }; S.consentNoThen = function () { switchMode("card"); }; showConsent(); return; }
    micActive = true; qi.ans.text = ""; qi.ans.interim = "";
    paintAnswer(); paintFsFoot();
    startRecognition(function (fin, itr) {
      if (curQi() !== qi) return;
      if (fin) qi.ans.text = fin.trim(); qi.ans.interim = (itr || "").trim();
      var tr = $("o3Transcript"); if (tr) tr.innerHTML = esc(qi.ans.text) + '<i>' + esc(qi.ans.interim) + '</i>';
      var kl = $("o3Kl");
      if (kl) { var on = {}; qi.q.keywords.forEach(function (k) { on[k[0]] = kwHit(k[0], (qi.ans.text || "") + " " + (qi.ans.interim || "")); }); kl.innerHTML = qi.q.keywords.map(function (k) { return '<span class="' + (on[k[0]] ? "on" : "") + '">' + (on[k[0]] ? "🟢 " : "⚪ ") + esc(k[0]) + '</span>'; }).join(""); }
      var hitN = 0; qi.q.keywords.forEach(function (k) { if (kwHit(k[0], (qi.ans.text || "") + " " + (qi.ans.interim || ""))) hitN++; });
      if (hitN) judgeHit(qi.judge);
    }, function (err) {
      micActive = false;
      if (err) {
        qi.ans.via = "card";
        toast(err === "unsupported" ? "이 브라우저는 마이크 음성인식을 지원하지 않아 카드 선택 모드로 바꿉니다." : (err === "not-allowed" || err === "service-not-allowed" || err === "audio-capture" ? "마이크를 쓸 수 없어 카드 선택 모드로 바꿉니다." : "음성인식을 쓰지 못해(" + err + ") 카드 선택 모드로 바꿉니다."));
      }
      if (qi.ans.interim) { qi.ans.text = (qi.ans.text + " " + qi.ans.interim).trim(); qi.ans.interim = ""; }
      paintStage();
    }, Math.max(4000, (S.sess.limit - (S.sess.elapsed || 0)) * 1000));
  }
  function micStopAnswer() {
    var qi = curQi(); if (!qi) return;
    micActive = false; stopRecognition();
    if (qi.ans.interim) { qi.ans.text = (qi.ans.text + " " + qi.ans.interim).trim(); qi.ans.interim = ""; }
    paintStage();
  }
  function stopMic() { micActive = false; recActive = false; stopTimerRec(); try { if (rec) rec.stop(); } catch (e) {} rec = null; }

  function onFinish() {
    var qi = curQi(); var s = S.sess; if (!qi || !s || qi.done) return;
    var via = qi.ans.via || "card";
    if (via === "self" && !qi.ans.submitted) { qi.ans.submitted = true; paintAnswer(); paintActions(); paintFsFoot(); return; }
    finishQuestion(qi, false);
  }
  function finishQuestion(qi, auto) {
    var s = S.sess; if (!s || qi.done) return;
    stopMic();
    var via = qi.ans.via || "card";
    if (via === "mic" && qi.ans.interim) { qi.ans.text = (qi.ans.text + " " + qi.ans.interim).trim(); qi.ans.interim = ""; }
    qi.answerSec = Math.max(0, (s.elapsed || 0) - (qi.revealAt || 0));
    qi.done = true;
    qi.comp = computeComp(qi);
    if (D.ok) judgeHit(qi.judge);
    if (!auto && s.probe === "on" && s.mood !== "mild" && qi.q.probes && qi.q.probes.length && !qi.probeAsked) {
      showProbe(qi); return;
    }
    advanceAfterQuestion();
  }
  function showProbe(qi) {
    var raw = qi.q.probes[Math.floor(Math.random() * qi.q.probes.length)];
    var parts = String(raw).split(/\s+—\s+/); var pq = parts[0], pa = parts.slice(1).join(" — ");
    qi.probeText = pq;
    var box = $("o3ModalBox"), md = $("o3Modal");
    box.innerHTML = '<b>💬 ' + esc(JUDGES[qi.judge].name) + ' 꼬리질문</b><p class="o3-mtx o3-probeq">' + esc(pq) + '</p>' +
      '<p class="o3-mtx o3-probea" id="o3ProbeA" hidden><b>모범 답:</b> ' + esc(pa) + '</p>' +
      '<div class="o3-mbtns"><button type="button" class="o3-big gold" data-act="probe-ok" id="o3ProbeOk">👍 답했어요 — 계속</button>' +
      '<button type="button" class="o3-sbtn" data-act="probe-show" id="o3ProbeShow">💡 모범 답 보기</button></div>';
    md.hidden = false;
    setJState("question", qi.judge); bubble(qi.judge, pq);
    judgeSpeak(qi.judge, SAY.probeIntro + pq, function () { if (S.sess && S.sess === S.sess) setJState("listen", qi.judge); });
  }
  function probeAnswer() {
    var qi = curQi(); if (!qi) return;
    qi.probeAsked = true; closeModal(); stopSpeak();
    advanceAfterQuestion();
  }
  function advanceAfterQuestion() {
    var s = S.sess; if (!s) return;
    s.cur = s.cur; s.nextIdx = (s.cur < 0 ? 0 : s.cur) + 1;
    if (s.nextIdx < s.qs.length) { setJState("listen", D.jfocus); goStage("next"); }
    else { finishExam(false); }
  }

  /* ---------- 채점 · 결과 ---------- */
  function finishExam(byTime) {
    var s = S.sess; if (!s || s.finished) return;
    s.finished = true; stopTimer(); stopMic(); stopSpeak();
    s.timeUsedSec = Math.round(Math.min(s.limit, s.elapsed || 0));
    for (var i = 0; i < s.qs.length; i++) { var qi = s.qs[i]; if (!qi.comp) { if (qi.revealAt != null && qi.done) qi.comp = computeComp(qi); else qi.comp = zeroComp(qi); } }
    var res = gradeAll();
    res.at = new Date(); res.timeUsed = s.timeUsedSec; res.byTime = !!byTime;
    s.result = res; S.lastResult = res;
    /* 결과 문장 */
    var gradeKey = res.gradeKey === "sprint" ? "pass" : res.gradeKey;
    var vtxt = (VERDICT[gradeKey] || VERDICT.pass).replace("{no}", s.no).replace("{score}", String(res.score));
    if (s.quick) vtxt = "45초 스프린트 — 이 문항 " + Math.round(res.avgRaw * 10) / 10 + "점입니다. 빠뜨린 키워드를 확인해 보세요.";
    if (res.gradeKey === "near" && s.mood === "mild") vtxt = "점수는 조금 모자랐지만 답변 태도는 좋았습니다. 세 가지만 채우면 다음에는 충분합니다.";
    res.verdictText = vtxt;
    /* 저장 */
    var att = buildAttempt(res);
    res.attemptId = att.id;
    S.attempts.unshift(att); S.attempts = S.attempts.slice(0, 60);
    idbPut("attempts", att).catch(function () {});
    mirrorSummary();
    /* 채점 연출 */
    goStage("score");
    closeModal();
    if (D.ok && s.view === "3d") {
      D.jstate = "score";
      var order = [0, 1, 2];
      for (var j = 0; j < 3; j++) (function (jj) {
        setTimeout(function () { if (S.sess !== s) return; revealScoreBoard(jj, res.judges[jj].score); if (D.examiners[jj]) { D.examiners[jj].nodAt = performance.now(); D.examiners[jj].nodPow = 0.6; } }, 500 + jj * 620);
      })(j);
      setTimeout(function () {
        if (S.sess !== s) return;
        setJState("verdict", 0); bubble(0, vtxt); judgeSpeak(0, vtxt);
        if (res.pass || res.quick) { var stp = $("o3Stamp"); if (stp) { stp.textContent = res.quick ? "45초" : (res.gradeKey === "high" ? "우수 합격" : "합격"); stp.classList.add("show"); } }
        showResult(res);
      }, 500 + 3 * 620 + 500);
    } else {
      setTimeout(function () { if (S.sess === s) { S.stage = "score"; showResult(res); } }, 700);
    }
  }
  function zeroComp(qi) {
    return { kwRate: 0, struct: 0, time: 0, att: 0, leader: 0, redN: 0, hits: [], missed: qi.q.keywords.map(function (k) { return k[0]; }), redFlags: [], hitIdx: [], redIdx: [], via: qi.ans.via || "card", answered: false };
  }
  function revealScoreBoard(j, score) {
    if (!D.ok || !D.examiners[j] || !D.examiners[j].scoreBoard) return;
    var sb = D.examiners[j].scoreTex, x = sb.ctx;
    x.clearRect(0, 0, 192, 144); drawScore(x, 192, 144, String(score), D.examiners[j].cfg.ring, false); sb.tex.needsUpdate = true;
  }
  function resetJudges(toQ) {
    if (!D.ok) return;
    for (var j = 0; j < D.examiners.length; j++) {
      var e = D.examiners[j]; e.glow = 0.25;
      if (e.scoreTex) { var x = e.scoreTex.ctx; x.clearRect(0, 0, 192, 144); drawScore(x, 192, 144, "?", e.cfg.ring, true); e.scoreTex.tex.needsUpdate = true; }
    }
    D.jstate = "idle"; D.jfocus = 0; D.timerSec = -1; if (D.timerCtx) drawTimer3D("3:00", false);
    var stp = $("o3Stamp"); if (stp) stp.classList.remove("show");
    D.yaw = 0; D.pitch = -0.25; D.view = "fp"; if (D.controls) D.controls.enabled = false;
    applyDrawnCards3D();
  }
  function buildAttempt(res) {
    var s = S.sess, d = new Date();
    var id = "att_" + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + "_" + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds()) + "_" + Math.floor(Math.random() * 900 + 100);
    return {
      id: id, at: d.toISOString(), quick: !!s.quick, mode: s.mood, answerMode: s.answerMode, scope: s.scope,
      duration: s.limit, timeUsed: res.timeUsed, no: s.no, name: s.name,
      questions: s.qs.map(function (qi, i) {
        return { id: qi.q.id, box: qi.box, topic: qi.q.topic, order: i + 1, openSec: Math.round(qi.revealAt || 0), answerSec: Math.round(qi.answerSec || 0), hits: qi.comp ? qi.comp.hits : [], missed: qi.comp ? qi.comp.missed : [], redFlags: qi.comp ? qi.comp.redFlags : [], raw: (qi.ans.text || "").slice(0, 400), via: qi.ans.via || "card", probeAsked: !!qi.probeAsked, done: !!qi.done, score: qi.comp ? Math.round((judgeScore25(qi.comp, PERSP.chair) + judgeScore25(qi.comp, PERSP.coach) + judgeScore25(qi.comp, PERSP.safety)) / 3 * 10) / 10 : 0 };
      }),
      judges: res.judges.map(function (j) { return { role: j.role, score: j.score }; }),
      score: res.score, pass: res.pass, grade: res.gradeKey
    };
  }
  function showResult(res) {
    var s = S.sess; if (!s) return;
    S.vpopOpen = false; var vp1 = $("o3FsVoicePop"); if (vp1) vp1.hidden = true;
    goStage("result");
    var wrap = $("o3ResultWrap"), stg = $("o3Stage");
    if (wrap) wrap.innerHTML = resultHtml(res);
    if (S.fs) {
      /* v2.71 ③ : 전체화면 결과 — 문항별 '잘 맞춘 점 + 놓친 키워드 한 줄' 복습 카드 */
      if (stg) stg.hidden = false; if (wrap) wrap.hidden = true;
      var fr = $("o3FsResult");
      if (fr) { fr.innerHTML = fsResultHtml(res); fr.hidden = false; try { fr.scrollTop = 0; } catch (e) {} }
      paintFsBar(); paintFsFoot();
      return;
    }
    if (stg) stg.hidden = true; if (wrap) wrap.hidden = false;
    try {
      var bar = document.getElementById("crtSubtabs"), hd = document.querySelector(".header"), tb = document.querySelector(".tabs");
      var sb = (hd ? hd.getBoundingClientRect().height : 0) + (tb ? tb.getBoundingClientRect().height : 0) + (bar ? bar.offsetHeight : 0);
      var top = Math.max(bar ? bar.getBoundingClientRect().bottom : 0, sb) + 6;
      var y = wrap.getBoundingClientRect().top + (window.pageYOffset || 0) - top;
      window.scrollTo(0, Math.max(0, y));
    } catch (e) {}
  }
  function resultHtml(res) {
    var s = S.sess, h = "", i;
    var d = res.at || new Date();
    var when = d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
    h += '<div class="o3-rescard">';
    h += '<div class="o3-reshd"><div><b>⚖️ 3D 구술 고사장 · ' + (s.quick ? "45초 스프린트 결과" : "모의 구술시험 결과지") + '</b><span>' + esc(when) + ' · ' + esc(MOOD_LABEL[s.mood] || "") + ' · ' + esc(MODE_LABEL[s.answerMode] || "") + ' · ' + (s.quick ? "1문항 · 45초" : "규정 2 + 지도방법 2") + '</span></div></div>';
    if (!s.quick) {
      h += '<div class="o3-scorebox ' + (res.gradeKey) + '"><div class="o3-scoreline"><span>합격 기준 <b>70점</b> (2026 공고)</span><span>세 위원 평균</span></div>' +
        '<div class="o3-scorebig"><b id="o3ScoreNum">' + esc(res.score) + '</b><em>점</em></div>' +
        '<div class="o3-gradel">' + esc(GRADE_LABEL[res.gradeKey] || "") + (res.gradeKey === "near" ? " — " + (Math.round((70 - res.score) * 10) / 10) + "점만 더!" : "") + (res.byTime ? " · ⏱ 3분 종료로 자동 채점" : "") + '</div>' +
        '<div class="o3-judges">' + res.judges.map(function (j, k) { return '<div class="o3-jbox"><b>' + esc(j.tag) + '</b><em>' + esc(j.score) + '</em><span>' + esc(JUDGES[k].name) + '</span></div>'; }).join("") + '</div>' +
        '<div class="o3-areas"><span>규정 50점 중 <b>' + esc(res.reg) + '</b></span><span>지도방법 50점 중 <b>' + esc(res.guide) + '</b></span><span>⏱ ' + fmtT(res.timeUsed) + ' 사용</span></div>';
      h += '<div class="o3-verdict">💬 ' + esc(res.verdictText) + '</div></div>';
    } else {
      var j0 = res.judges.map(function (j) { return Math.round(j.raw * 10) / 10; });
      h += '<div class="o3-scorebox ' + (res.avgRaw >= 17.5 ? "pass" : "near") + '"><div class="o3-scoreline"><span>45초 스프린트 — ' + esc(s.qs[0].q.id + " " + s.qs[0].q.topic) + '</span></div>' +
        '<div class="o3-scorebig"><b id="o3ScoreNum">' + (Math.round(res.avgRaw * 10) / 10) + '</b><em>/ 25점</em></div>' +
        '<div class="o3-judges">' + res.judges.map(function (j, k) { return '<div class="o3-jbox"><b>' + esc(j.tag) + '</b><em>' + j0[k] + '</em><span>' + esc(JUDGES[k].name) + '</span></div>'; }).join("") + '</div>' +
        '<div class="o3-verdict">💬 ' + esc(res.verdictText) + '</div></div>';
    }
    /* 문항별 */
    for (i = 0; i < s.qs.length; i++) {
      var qi = s.qs[i], c = res.comps[i] || zeroComp(qi);
      var avgQ = Math.round(((res.judges[0].byQ[i] + res.judges[1].byQ[i] + res.judges[2].byQ[i]) / 3) * 10) / 10;
      var cmt = perQuestionComment(qi, c, qi.judge);
      h += '<div class="o3-rq" data-qid="' + esc(qi.q.id) + '">';
      h += '<div class="o3-rq-hd"><span class="o3-qtag ' + (qi.box === "규정" ? "reg" : "gui") + '">문항 ' + (i + 1) + ' · ' + qi.box + ' · ' + esc(qi.q.id) + '</span><b>' + esc(qi.q.topic) + '</b><em>' + avgQ + ' <small>/ 25</small></em></div>';
      h += '<div class="o3-rq-q">' + esc(qi.q.question) + '</div>';
      h += '<div class="o3-rq-kw">';
      c.hits.forEach(function (k) { h += '<span class="hit">✅ ' + esc(k) + '</span>'; });
      c.missed.forEach(function (k) { h += '<button type="button" class="miss" data-act="read-sentence" data-qi="' + i + '" data-kw="' + esc(k) + '">❌ ' + esc(k) + ' <small>▸ 듣기</small></button>'; });
      h += '</div>';
      if (c.redFlags.length) { h += '<div class="o3-rq-rf">' + c.redFlags.map(function (r) { return '<div>⚠️ "' + esc(r) + '"이라고 답했습니다 — 감점 신호입니다. 바른 기준을 확인하세요.</div>'; }).join("") + '</div>'; }
      h += '<div class="o3-rq-time">⏱ ' + (qi.answerSec ? Math.round(qi.answerSec) + "초" : "응답 없음") + ' (권장 45초) · 키워드 ' + c.hits.length + '/' + qi.q.keywords.length + ' · ' + esc(MODE_LABEL[c.via] || "") + (qi.probeAsked ? " · 꼬리질문 답함" : "") + '</div>';
      h += '<details class="o3-rq-model"><summary>📖 모범 답안 펼치기 (약 45초)</summary><p>' + esc(qi.q.model) + '</p><button type="button" class="o3-sbtn" data-act="read-model" data-qi="' + i + '">🔊 모범답안 듣기</button></details>';
      if (qi.q.probes && qi.q.probes.length) h += '<details class="o3-rq-model"><summary>💬 꼬리질문 ' + qi.q.probes.length + '개 보기</summary><ul>' + qi.q.probes.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join("") + '</ul></details>';
      h += '<div class="o3-rq-cmt">💬 ' + esc(JUDGES[qi.judge].name) + ': “' + esc(cmt) + '”</div>';
      h += '</div>';
    }
    if (!s.quick) {
      h += '<details class="o3-old"><summary>📐 구 배점(2024~2025: 규정 40 + 지도방법 40 + 태도 20)으로 보기</summary>' +
        '<p>규정 <b>' + esc(res.old.reg) + '</b>/40 · 지도방법 <b>' + esc(res.old.guide) + '</b>/40 · 태도 <b>' + esc(res.old.att) + '</b>/20 → 합계 <b>' + (Math.round((res.old.reg + res.old.guide + res.old.att) * 10) / 10) + '</b>/100</p>' +
        '<p><small>※ 2026년부터 태도 별도 배점은 없어지고 규정 50 + 지도방법 50 구조입니다. 참고용 환산입니다.</small></p></details>';
    }
    h += '<div class="o3-resbtns">';
    h += '<button type="button" class="o3-big gold" data-act="save-notes" id="o3SaveNotesBtn">📝 오답 노트 담기</button>';
    h += '<button type="button" class="o3-sbtn" data-act="read-all">🔊 모범답안 이어 듣기</button>';
    if (s.quick) h += '<button type="button" class="o3-sbtn" data-act="again">🔁 이 문제로 다시 (45초)</button>';
    h += '<button type="button" class="o3-sbtn" data-act="again-scope">🔁 같은 범위로 다시 뽑기</button>';
    h += '<button type="button" class="o3-sbtn" data-act="lobby" id="o3LobbyBtn">🏠 로비로</button>';
    h += '<button type="button" class="o3-sbtn" data-act="stop-read">⏹ 읽기 멈추기</button>';
    h += '</div>';
    h += '<p class="o3-note">' + esc(LINES.resultNote || "이 연습은 학습용입니다.") + ' · 저장: 이 폰 IndexedDB(parkgolf_oral3d_v1)</p>';
    h += '</div>';
    return h;
  }
  function speakModel(text) { stopSpeak(); speakLine(text, resolveVoice("model", "v4"), 1.0); }
  function readAllModels() {
    var s = S.sess; if (!s) return;
    stopSpeak();
    var txt = s.qs.map(function (qi, i) { return (i + 1) + "번. " + qi.q.model; }).join(" ");
    toast("🔊 모범답안을 이어서 읽습니다 — [⏹ 읽기 멈추기]로 멈춥니다.");
    speakLine(txt, resolveVoice("model", "v4"), 1.0);
  }
  function readSentenceFor(q, kw) {
    var parts = String(q.model || "").replace(/([.!?])\s+/g, "$1|").split("|");
    var kwTok = String(kw || "").split(/[\s·,\/]+/).filter(function (t) { return norm(t).length >= 2; });
    var pick = "";
    for (var i = 0; i < parts.length; i++) { for (var t = 0; t < kwTok.length; t++) { if (norm(parts[i]).indexOf(norm(kwTok[t])) >= 0) { pick = parts[i]; break; } } if (pick) break; }
    if (!pick) pick = parts[0] || q.model;
    stopSpeak(); toast("🔊 빠뜨린 키워드가 든 모범 문장을 읽습니다.");
    speakLine(pick, resolveVoice("model", "v4"), 1.0);
  }
  function saveNotesFromResult() {
    var r = S.lastResult; if (!r || !S.sess) return;
    var added = 0, now = new Date().toISOString();
    S.sess.qs.forEach(function (qi, i) {
      var c = r.comps[i]; if (!c) return;
      var items = [];
      c.missed.forEach(function (k) { items.push({ kw: k, qid: qi.q.id }); });
      c.redFlags.forEach(function (k) { items.push({ kw: k, qid: qi.q.id }); });
      items.forEach(function (it) {
        var ex = null; for (var j = 0; j < S.notes.length; j++) if (S.notes[j].keyword === it.kw) { ex = S.notes[j]; break; }
        if (ex) { ex.count = (ex.count || 1) + 1; ex.lastAt = now; ex.questionId = it.qid; }
        else { ex = { keyword: it.kw, questionId: it.qid, count: 1, lastAt: now }; S.notes.push(ex); }
        added++;
        try { idbPut("notes", ex).catch(function () {}); } catch (e) {}
      });
    });
    S.notes.sort(function (a, b) { return (b.count || 0) - (a.count || 0); });
    mirrorSummary();
    toast(added ? "📝 오답 노트에 " + added + "개를 담았습니다 — 자주 빠뜨리는 것은 로비 [📊 내 기록]에서 볼 수 있어요." : "📝 빠뜨린 키워드·감점 신호가 없어 담을 것이 없습니다. 훌륭해요!");
  }
  function leaveSession() {
    if (S.fs) exitFs();
    S.exitConfirm = false; S.vpopOpen = false;
    var vp2 = $("o3FsVoicePop"); if (vp2) vp2.hidden = true;
    stopSpeak(); stopMic(); stopTimer(); closeModal(); closeStudy();
    var fr = $("o3FsResult"); if (fr) { fr.hidden = true; fr.innerHTML = ""; }
    var stp = $("o3Stamp"); if (stp) stp.classList.remove("show");
    S.sess = null; S.stage = "lobby"; S.pendingQuick = null;
    var w = $("o3Wrap"); if (w) w.setAttribute("data-stage", "lobby");
    paintLobby();
    try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e) {}
  }

  /* ================================================================ v2.71 전체화면 몰입 구술시험장 */
  function enterFs() {
    if (S.fs) return;
    S.fs = true;
    S.fsScroll = window.pageYOffset || document.documentElement.scrollTop || 0;
    try { document.documentElement.classList.add("o3-fs"); document.body.classList.add("o3-fs"); } catch (e) {}
    if (!S.fsEscBound) { S.fsEscBound = true; document.addEventListener("keydown", onFsKey); }
    var bar = $("o3FsBar"); if (bar) bar.hidden = false;
    var foot = $("o3FsFoot"); if (foot) foot.hidden = false;
    paintFsBar(); paintFsFoot();
    try { resize3D(); } catch (e) {}
    setTimeout(function () { if (S.fs) { try { resize3D(); } catch (e) {} } }, 80);
    setTimeout(function () { if (S.fs) { try { resize3D(); } catch (e) {} } }, 320);
  }
  function exitFs() {
    if (!S.fs) return;
    S.fs = false; S.exitConfirm = false; S.vpopOpen = false;
    var vp0 = $("o3FsVoicePop"); if (vp0) vp0.hidden = true;
    var vb0 = $("o3FsVoice"); if (vb0) vb0.setAttribute("aria-expanded", "false");
    try { document.documentElement.classList.remove("o3-fs"); document.body.classList.remove("o3-fs"); } catch (e) {}
    var bar = $("o3FsBar"); if (bar) bar.hidden = true;
    var foot = $("o3FsFoot"); if (foot) foot.hidden = true;
    var fr = $("o3FsResult"); if (fr) fr.hidden = true;
    try { window.scrollTo(0, S.fsScroll || 0); } catch (e) {}
    try { resize3D(); } catch (e) {}
  }
  function onFsKey(ev) {
    if (!S.fs) return;
    if (ev.key !== "Escape" && ev.key !== "Esc") return;
    var md = $("o3Modal");
    if (md && !md.hidden) { if (S.exitConfirm) { S.exitConfirm = false; closeModal(); } return; }
    if (S.vpopOpen) { ev.preventDefault(); fsVoiceToggle(false); return; }
    ev.preventDefault();
    showExitConfirm();
  }
  function showExitConfirm() {
    var box = $("o3ModalBox"), md = $("o3Modal"); if (!box || !md) return;
    stopSpeak();
    S.exitConfirm = true;
    box.innerHTML = '<b>🚪 구술시험을 나갈까요?</b><p class="o3-mtx">지금 나가면 이번 응시는 채점되지 않습니다.<br>계속 답하려면 [계속 응시]를 눌러 주세요.</p>' +
      '<div class="o3-mbtns"><button type="button" class="o3-big gold" data-act="fs-stay" id="o3FsStay">계속 응시</button>' +
      '<button type="button" class="o3-sbtn" data-act="fs-leave" id="o3FsLeave">🚪 시험 종료하고 나가기</button></div>';
    md.hidden = false;
  }
  function paintFsBar() {
    var bar = $("o3FsBar"); if (!bar) return;
    var s = S.sess;
    if (!S.fs || !s) { bar.hidden = true; return; }
    bar.hidden = false;
    var total = (s.qs && s.qs.length) ? s.qs.length : (s.quick ? 1 : 4);
    var qi = curQi(), cur = 1;
    if (S.stage === "next") cur = (s.nextIdx || 0) + 1;
    else if (qi && qi.revealAt != null) cur = qi.idx + 1;
    else if (typeof s.nextIdx === "number") cur = s.nextIdx + 1;
    cur = clamp(cur, 1, total);
    var q = $("o3FsQ"); if (q) q.textContent = "문항 " + cur + "/" + total;
    var sb = $("o3FsSound");
    if (sb) { var on = s.sound !== "off"; sb.textContent = on ? "🔊 음성 ON" : "🔇 음성 OFF"; sb.classList.toggle("off", !on); sb.setAttribute("aria-pressed", on ? "true" : "false"); }
    var t = $("o3FsTime");
    if (t) { var rem = Math.max(0, s.limit - (s.elapsed || 0)); t.textContent = "⏱ " + (s.started ? fmtT(rem) : fmtT(s.limit)); t.classList.toggle("hot", !!(s.started && s.timerOn && rem <= 10)); }
    paintFsVoiceBtn();
  }
  function paintFsFoot() {
    var foot = $("o3FsFoot"); if (!foot) return;
    var s = S.sess;
    if (!S.fs || !s || S.stage === "result") { foot.hidden = true; return; }
    foot.hidden = false;
    var bMain = $("o3FsMain"), bNext = $("o3FsNext"), bRep = $("o3FsReplay");
    if (bRep) { bRep.disabled = !(S.stage === "answer" || S.stage === "next"); bRep.textContent = "🔊 다시 듣기"; }
    var mainDis = true, mainTxt = "🎤 답변";
    var qi = curQi();
    if (S.stage === "answer" && qi && !qi.done) {
      var via = qi.ans.via || s.answerMode || "card";
      if (via === "mic") {
        if (micActive) { mainDis = false; mainTxt = "⏹ 답변 끝내기"; }
        else if (String(qi.ans.text || "").trim()) { mainDis = false; mainTxt = "📊 채점하기"; }
        else { mainDis = false; mainTxt = "🎤 답변 시작"; }
      } else if (via === "self") {
        mainDis = false; mainTxt = qi.ans.submitted ? "📊 채점하기" : "✅ 답변 마치기";
      } else { mainDis = false; mainTxt = "📊 채점하기"; }
    } else if (S.stage === "score") { mainTxt = "⏳ 채점 중…"; }
    if (bMain) { bMain.disabled = mainDis; bMain.textContent = mainTxt; }
    var nextDis = true, nextTxt = "➡ 다음 문항";
    if (S.stage === "next" && s.nextIdx < s.qs.length) { nextDis = false; nextTxt = s.nextIdx === 0 ? "➡ 1번 문항 시작" : "➡ 다음 문항"; }
    if (bNext) { bNext.disabled = nextDis; bNext.textContent = nextTxt; }
  }
  function fsToggleSound() {
    var s = S.sess; if (!s) return;
    if (s.sound === "off") {
      s.sound = S.lastSoundOn || ((S.settings && S.settings.sound && S.settings.sound !== "off") ? S.settings.sound : "ai");
      toast(s.sound === "ai" ? "🔊 음성을 켰습니다 — AI 성우가 준비되지 않았으면 폰 성우로 읽습니다." : "🔊 음성을 켰습니다.");
    } else {
      S.lastSoundOn = s.sound; s.sound = "off"; stopSpeak();
      toast("🔇 음성을 껐습니다 — 자막으로 진행합니다.");
    }
    paintFsBar();
  }
  function fsReplay() {
    var s = S.sess; if (!s) return;
    var qi = curQi();
    if (!qi || qi.revealAt == null) { for (var i = s.qs.length - 1; i >= 0; i--) { if (s.qs[i] && s.qs[i].revealAt != null) { qi = s.qs[i]; break; } } }
    if (!qi) return;
    var numTxt = (SAY.qnumKo && SAY.qnumKo[qi.idx]) ? SAY.qnumKo[qi.idx] : (qi.idx + 1) + "번";
    var showTxt = (qi.idx === 0 ? "1번. " : numTxt + ". ") + qi.q.question;
    stopSpeak();
    bubble(qi.judge, showTxt);
    setJState("question", qi.judge);
    if (!soundOn()) toast("🔇 음성이 꺼져 있어 자막만 보입니다 — 상단 [🔇 음성 OFF]를 누르면 다시 들을 수 있어요.");
    judgeSpeak(qi.judge, showTxt, function () { if (S.sess === s && S.stage === "answer" && !qi.done) setJState("listen", qi.judge); });
    vibe(6);
  }
  function fsMain() {
    var s = S.sess; if (!s) return;
    var qi = curQi();
    if (S.stage !== "answer" || !qi || qi.done) return;
    var via = qi.ans.via || s.answerMode || "card";
    if (via === "mic") {
      if (micActive) { micStopAnswer(); return; }
      if (String(qi.ans.text || "").trim()) { onFinish(); return; }
      micStartAnswer(); return;
    }
    onFinish();
  }
  function fsNext() {
    var s = S.sess; if (!s) return;
    if (S.stage === "next") doFlipNext();
  }
  function fsAgain() {
    var s = S.sess;
    var qid = (s && s.quick && s.qs && s.qs[0]) ? s.qs[0].q.id : null;
    stopSpeak();
    exitFs();
    startSession(qid);
    scrollStageIntoView();
  }
  function fsGoOriginal() {
    var wasResult = S.stage === "result";
    var fr = $("o3FsResult"); if (fr) fr.hidden = true;
    exitFs();
    if (wasResult) {
      var wrap = $("o3ResultWrap"), stg = $("o3Stage");
      if (stg) stg.hidden = true; if (wrap) wrap.hidden = false;
      scrollStageIntoView(wrap);
    }
  }
  function scrollStageIntoView(el) {
    try {
      var wrap = el || $("o3Stage") || $("o3ResultWrap"); if (!wrap) return;
      var bar = document.getElementById("crtSubtabs"), hd = document.querySelector(".header"), tb = document.querySelector(".tabs");
      var sb = (hd ? hd.getBoundingClientRect().height : 0) + (tb ? tb.getBoundingClientRect().height : 0) + (bar ? bar.offsetHeight : 0);
      var top = Math.max(bar ? bar.getBoundingClientRect().bottom : 0, sb) + 6;
      var y = wrap.getBoundingClientRect().top + (window.pageYOffset || 0) - top;
      window.scrollTo(0, Math.max(0, y));
    } catch (e) {}
  }
  /* v2.71 ① : 종료 10초 전 부드러운 시계 틱 — 자체 Web Audio, 볼륨 작게 */
  var AC = null;
  function audioTick(urgent) {
    D.tickCount = (D.tickCount || 0) + 1;
    if (!soundOn()) return;
    try {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      if (!AC) AC = new C();
      if (AC.state === "suspended") { try { AC.resume(); } catch (e0) {} }
      var t0 = AC.currentTime;
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = urgent ? "triangle" : "sine";
      o.frequency.setValueAtTime(urgent ? 1040 : 820, t0);
      o.frequency.exponentialRampToValueAtTime(urgent ? 640 : 560, t0 + 0.07);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(urgent ? 0.08 : 0.055, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
      o.connect(g); g.connect(AC.destination);
      o.start(t0); o.stop(t0 + 0.13);
    } catch (e) {}
  }
  /* v2.71 ③ : 전체화면 결과 — 문항별 '잘 맞춘 점 + 놓친 키워드 한 줄' 복습 카드 */
  function fsGoodLine(qi, c) {
    var N = qi.q.keywords.length, hn = c.hits.length, parts = [];
    parts.push("핵심 키워드 " + hn + "/" + N + " 적중" + (hn ? " (" + c.hits.slice(0, 3).join(", ") + (hn > 3 ? " 외 " + (hn - 3) + "개" : "") + ")" : ""));
    if (c.struct >= 0.75) parts.push("답변 순서 좋음");
    else if (c.struct >= 0.5) parts.push("답변 순서 보통");
    parts.push(c.redN ? "감점 표현 " + c.redN + "개 주의" : "감점 표현 없음");
    if (c.leader) parts.push("지도자 관점 포함");
    return parts.join(" · ");
  }
  function fsMissedLine(qi, c) { return c.missed.length ? c.missed.join(" · ") : "없음 — 핵심 키워드를 모두 말했어요"; }
  function fsResultHtml(res) {
    var s = S.sess, h = "", i;
    var g = res.gradeKey === "sprint" ? (res.avgRaw >= 17.5 ? "pass" : "near") : res.gradeKey;
    h += '<div class="o3-fsr">';
    h += '<div class="o3-fsr-hd"><span class="o3-fsr-crest" aria-hidden="true">⚖️</span><div><b>구술시험 결과 · 복습 카드</b><small>' + (s.quick ? "45초 스프린트" : "규정 2 + 지도방법 2 · 3:00 · 판정관 3인") + ' · 합격 기준 70점</small></div></div>';
    h += '<div class="o3-fsr-score ' + (g || "near") + '">';
    if (s.quick) h += '<div class="o3-fsr-num"><b>' + (Math.round(res.avgRaw * 10) / 10) + '</b><em>/ 25점</em></div>';
    else h += '<div class="o3-fsr-num"><b>' + esc(res.score) + '</b><em>점</em></div>';
    h += '<div class="o3-fsr-grade">' + esc(s.quick ? (res.avgRaw >= 17.5 ? "✅ 좋아요" : "🟡 조금 더") : (GRADE_LABEL[res.gradeKey] || "")) + (res.byTime ? ' <small>⏱ 3분 종료 자동 채점</small>' : '') + '</div>';
    if (!s.quick) h += '<div class="o3-fsr-j">' + res.judges.map(function (j) { return '<span><b>' + esc(j.tag) + '</b>' + esc(j.score) + '</span>'; }).join("") + '</div>';
    h += '<div class="o3-fsr-verdict">💬 ' + esc(res.verdictText || "") + '</div></div>';
    h += '<div class="o3-fsr-list">';
    for (i = 0; i < s.qs.length; i++) {
      var qi = s.qs[i], c = res.comps[i] || zeroComp(qi);
      var avgQ = Math.round(((res.judges[0].byQ[i] + res.judges[1].byQ[i] + res.judges[2].byQ[i]) / 3) * 10) / 10;
      h += '<div class="o3-fsr-q" data-qid="' + esc(qi.q.id) + '">';
      h += '<div class="o3-fsr-qh"><span class="o3-qtag ' + (qi.box === "규정" ? "reg" : "gui") + '">문항 ' + (i + 1) + ' · ' + esc(qi.box) + ' · ' + esc(qi.q.id) + '</span><b>' + esc(qi.q.topic) + '</b><em>' + avgQ + '<small>/25</small></em></div>';
      h += '<p class="o3-fsr-qq">' + esc(qi.q.question) + '</p>';
      h += '<div class="o3-fsr-good"><b>✅ 잘 맞춘 점</b><span>' + esc(fsGoodLine(qi, c)) + '</span></div>';
      h += '<div class="o3-fsr-miss' + (c.missed.length ? "" : " none") + '"><b>🎯 놓친 키워드 한 줄</b><span>' + esc(fsMissedLine(qi, c)) + '</span></div>';
      if (c.redFlags.length) h += '<div class="o3-fsr-rf"><b>⚠️ 감점 표현</b><span>' + esc(c.redFlags.join(" / ")) + '</span></div>';
      h += '</div>';
    }
    h += '</div>';
    h += '<div class="o3-fsr-btns">';
    h += '<button type="button" class="o3-big gold" data-act="fs-again" id="o3FsAgain">🔁 다시 응시</button>';
    h += '<button type="button" class="o3-big" data-act="fs-done" id="o3FsDone">↩ 원래 화면으로</button>';
    h += '<button type="button" class="o3-sbtn" data-act="save-notes" id="o3FsSaveNotes">📝 오답 노트 담기</button>';
    h += '</div>';
    h += '<p class="o3-fsr-note">' + esc(LINES.resultNote || "이 연습은 학습용입니다.") + ' · 이 폰에만 저장(parkgolf_oral3d_v1)</p>';
    h += '</div>';
    return h;
  }

  /* ================================================================ 바깥에 여는 함수 */
  function boot() {
    if (S.booted) return true;
    injectCss();
    if (!bootBank()) { var r0 = rootEl(); if (r0) r0.innerHTML = '<div class="o3-loading">⚖️ 3D 구술 고사장을 준비하는 중… (문제은행을 불러오지 못했습니다)</div>'; return false; }
    loadLocal();
    paintShell();
    S.booted = true;
    refreshStore().then(function () { if (S.stage === "lobby") { var rec = $("o3Rec"); if (rec) rec.textContent = recommendLine(); } paintRecords(); });
    return true;
  }
  function open(quickId) {
    if (!boot()) return;
    S.on = true; D.visible = true;
    if (quickId && QMAP[quickId]) { S.pendingQuick = quickId; }
    if (S.stage === "lobby") paintLobby();
    if (D.ok) { resize3D(); startLoop(); }
  }
  function onShow() {
    S.on = true; D.visible = true;
    if (S.booted && S.stage === "lobby") { var rec = $("o3Rec"); if (rec) rec.textContent = recommendLine(); }
    if (D.ok) { resize3D(); startLoop(); }
    if (S.sess && S.sess.timerOn) { /* 시각 기준이라 자동으로 맞음 */ paintTimer(); }
  }
  function onHide() {
    S.on = false; stopSpeak();
    if (D.raf) { try { cancelAnimationFrame(D.raf); } catch (e) {} D.raf = 0; }
  }
  function state() {
    var s = S.sess;
    return {
      version: VER, booted: S.booted, stage: S.stage, view: D.ok ? S.sess && S.sess.view : (S.sess ? S.sess.view : S.settings.view),
      three: D.ok, threeFailed: D.failed, jstate: D.jstate, jfocus: D.jfocus,
      settings: S.settings,
      voice: (S.settings && S.settings.voice) || "default", modelVoice: (S.settings && S.settings.modelVoice) || "same",
      voiceCur: S.voiceCur || null, voicePrev: S.voicePrev || null, voicePop: !!S.vpopOpen,
      lastSpeak: S.lastSpeak ? { key: S.lastSpeak.key, name: S.lastSpeak.name, text: S.lastSpeak.text, engine: S.lastSpeak.engine, devPitch: S.lastSpeak.devPitch, devRate: S.lastSpeak.devRate, devVoice: S.lastSpeak.devVoice, multi: S.lastSpeak.multi } : null,
      sess: s ? {
        quick: s.quick, limit: s.limit, mood: s.mood, answerMode: s.answerMode, scope: s.scope, probe: s.probe, sound: s.sound, view: s.view,
        started: s.started, timerOn: s.timerOn, elapsed: Math.round((s.elapsed || 0) * 10) / 10, greetDone: s.greetDone,
        drawn: s.drawn.map(function (d) { return { box: d.box, id: d.q.id, slot: d.slot }; }),
        bins: { "규정": ((s.bins["규정"] && s.bins["규정"].cards) || []).map(function (c) { return c.q.id + (c.drawn ? "*" : ""); }), "지도방법": ((s.bins["지도방법"] && s.bins["지도방법"].cards) || []).map(function (c) { return c.q.id + (c.drawn ? "*" : ""); }) },
        cur: s.cur, nextIdx: s.nextIdx, finished: s.finished,
        qs: s.qs.map(function (qi) { return { id: qi.q.id, box: qi.box, judge: qi.judge, revealAt: qi.revealAt, answerSec: Math.round((qi.answerSec || 0) * 10) / 10, done: qi.done, probeAsked: qi.probeAsked, via: qi.ans.via, picks: qi.ans.picks.slice(), unknown: qi.ans.unknown, text: qi.ans.text, selfChecks: qi.ans.selfChecks.slice(), submitted: qi.ans.submitted, comp: qi.comp ? { kwRate: qi.comp.kwRate, struct: qi.comp.struct, time: qi.comp.time, att: qi.comp.att, leader: qi.comp.leader, redN: qi.comp.redN } : null }; }),
        result: s.result ? { score: s.result.score, pass: s.result.pass, grade: s.result.gradeKey, judges: s.result.judges.map(function (j) { return j.score; }), reg: s.result.reg, guide: s.result.guide, attemptId: s.result.attemptId } : null
      } : null,
      attempts: S.attempts.length, notes: S.notes.length, fs: !!S.fs, ticks: D.tickCount || 0, microNods: D.microCnt || 0, exitConfirm: !!S.exitConfirm,
      bankCount: QS.length, factsCount: (FACTS && FACTS.items) ? FACTS.items.length : 0, cheatCount: (CHEAT && CHEAT.items) ? CHEAT.items.length : 0,
      scope: S.settings ? S.settings.scope : null, study: S.study ? { kind: S.study.kind, tab: S.study.tab, q: S.study.q || "" } : null
    };
  }
  window.ORAL3D = {
    version: VER, open: open, quick: function (qid) { open(qid); }, onShow: onShow, onHide: onHide, state: state,
    _dbg: { D: D, S: S, startSession: startSession, finishExam: finishExam, gradeAll: gradeAll, computeComp: computeComp, QMAP: function () { return QMAP; }, revealScoreBoard: revealScoreBoard, openStudy: openStudy, closeStudy: closeStudy, scopeMatch: scopeMatch, scopeOpts: scopeOpts, leave: leaveSession, resolveVoice: resolveVoice, voiceMode: voiceMode, rotateShuffle: rotateShuffle, voicePreview: voicePreview, deviceProfile: deviceProfile }
  };
})();
