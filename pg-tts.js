/* ============================================================================
   pg-tts.js — 파크골프 경기위원장 비밀병기 v1.89
   🤖 실시간 AI 성우 (Supertone Supertonic 2 · ONNX Runtime Web)

   v1.89 : 🎧 AI 캐디 [구장 전체듣기]의 홀 단위 낭독도 이 파일의 speak·synth 를
     speedMul(구장공략 배속)로 부릅니다 — 파일 동작은 v1.88 그대로이고,
     앱만 바뀌었으니 캐시를 새로 받도록 ?v=189 로 올렸습니다.

   v1.87 : ⚡ 읽기 배속 — 기본 1.01배(예전 1.2배)로 낮추고, 앱은 0.1 단위 눈금
     (0.7·0.8·0.9·1.01·1.1·1.2·1.3·1.4·1.5·1.6)의 speedMul 을 넘긴다.
     speak·synth 는 style.speed * speedMul 로 합성 속도를 계산한다(허용 0.6~1.9배).
     속도는 매 호출마다 새로 계산해 styleCache 를 덮어쓰지 않는다.

   v1.86 : ⚡ 읽기 배속 — speak·synth 가 opts.speedMul 을 받는다.

   · 완전 무료·온디바이스: 모델을 허깅페이스 CDN에서 한 번만 받아 브라우저
     CacheStorage 에 보관하고, 그 뒤로는 인터넷 없이도 합성한다.
   · 미리 녹음한 MP3가 아니라, 지금 화면의 글(티샷·어프로치·퍼팅·조건 변경
     공략·AI 캐디 답변)을 그 자리에서 곧바로 합성해 읽는다.
   · 성우 6명(v1·v2·v3·v4·v5·v8)을 Supertonic 화자 프리셋 M1~M3·F1~F3 과
     1:1 로 묶고, 앱 성우 프로필의 속도(rate)를 합성 속도에 반영한다.
   · 모델을 아직 못 받았거나 브라우저가 지원하지 않으면 false 를 돌려주어
     앱이 폰 내장 speechSynthesis 로 그대로 폴백하게 한다.

   저작권·라이선스
     음성 합성: Supertone Supertonic 2 — 모델 OpenRAIL-M / 예제코드 MIT
     추론 엔진: ONNX Runtime Web — MIT
     모델 파일은 저장소에 넣지 않고 런타임에만 내려받습니다.
   ========================================================================== */
(function () {
  "use strict";
  if (window.PG_TTS) return;

  var HF_BASE = "https://huggingface.co/Supertone/supertonic-2/resolve/main/";
  var ORT_VER = "1.31.1";
  var ORT_DIST = "https://cdn.jsdelivr.net/npm/onnxruntime-web@" + ORT_VER + "/dist/";
  /* v1.83 : 엔진 파일도 기기에 보관해 '인터넷 없이 합성'을 실제로 되게 한다
     (jsep 판 30MB 대신 wasm 전용 판 15MB — WebGPU 없이 CPU 로 돌린다) */
  var ORT_JS = "ort.wasm.min.js";
  var ORT_MJS = "ort-wasm-simd-threaded.mjs";
  var ORT_WASM = "ort-wasm-simd-threaded.wasm";
  var ORT_MB = 15;
  var CACHE_NAME = "pg-supertonic-2-v1";
  var ENABLE_KEY = "parkgolf_ai_voice_v183";     /* "1" 켜짐 · "0" 꺼짐 */
  var STYLE_KEY = "parkgolf_ai_voice_style_v183"; /* 마지막 화자 프리셋 */
  var ENGINE_KEY = "parkgolf_voice_engine_v183";  /* "ai" 실시간 AI 성우 · "device" 폰 기본 성우 */

  /* ---- 성우 6명 ↔ Supertonic 프리셋 -------------------------------------
     M1·M2·M3 = 남 3명, F1·F2·F3 = 여 3명.
     speed 는 앱 성우 프로필의 말 빠르기를 그대로 옮긴 값이다. */
  var VOICE_MAP = {
    v1: { preset: "M1", speed: 1.00, nick: "남 · 차분" },   /* 실측 기본음 142Hz */
    v2: { preset: "F1", speed: 1.00, nick: "여 · 다정" },   /* 195Hz */
    v3: { preset: "M2", speed: 0.90, nick: "남 · 묵직" },   /* 98Hz — 가장 낮은 남성 */
    v4: { preset: "M3", speed: 1.06, nick: "남 · 활기" },   /* 118Hz */
    v5: { preset: "F2", speed: 1.05, nick: "여 · 밝음" },   /* 261Hz — 가장 높은 여성 */
    v8: { preset: "F3", speed: 1.12, nick: "여 · 빠름" }    /* 190Hz */
  };

  var MODELS = [
    { key: "duration_predictor", label: "말 빠르기 모델", path: "onnx/duration_predictor.onnx", mb: 1.5 },
    { key: "text_encoder", label: "문장 읽기 모델", path: "onnx/text_encoder.onnx", mb: 27.4 },
    { key: "vector_estimator", label: "목소리 합성 모델", path: "onnx/vector_estimator.onnx", mb: 132 },
    { key: "vocoder", label: "소리 만들기 모델", path: "onnx/vocoder.onnx", mb: 101 }
  ];
  var TOTAL_MB = 277;   /* 음성 모델 262MB + 추론 엔진 15MB */

  /* v1.88 : ⚡ 배속 — 호출할 때 넘긴 speedMul 을 성우 기본 속도에 곱한다.
     기본 1.0배 = 원배속(녹음 그대로의 기준), 허용 0.6~1.9배.
     구장공략·AI 캐디는 1.0(원배속), 팟캐스트는 1.01 을 앱이 명시적으로 넘긴다. */
  var DEFAULT_SPEED_MUL = 1.0;
  function speedMulOf(opts) {
    var m = (opts && typeof opts.speedMul === "number") ? opts.speedMul : DEFAULT_SPEED_MUL;
    if (!isFinite(m) || m <= 0) m = DEFAULT_SPEED_MUL;
    return Math.max(0.5, Math.min(2.0, m));
  }
  /* 성우 기본 속도 × 배속 — 매 호출마다 계산한다(styleCache 는 건드리지 않는다) */
  function effSpeed(style, mul) {
    var base = (style && typeof style.speed === "number" && style.speed > 0) ? style.speed : 1;
    var m = (typeof mul === "number" && isFinite(mul) && mul > 0) ? mul : DEFAULT_SPEED_MUL;
    return Math.max(0.6, Math.min(1.9, base * m));
  }

  var S = {
    state: "idle",          /* idle | loading | ready | error | unsupported */
    progress: 0,
    lastSpeed: 0,           /* v1.86 : 마지막으로 합성한 실제 속도 */
    note: "",
    cacheWarn: false,
    error: "",
    enabled: true,
    engine: "ai",           /* ai = Supertonic 실시간 · device = 폰 내장 TTS */
    voiceKey: "v1",
    speaking: false,
    steps: 6,
    stage: "",
    lastSynthMs: 0,
    lastText: "",
    loadedMb: 0
  };

  var ort = null, cfgs = null, indexer = null;
  var sess = { dp: null, enc: null, est: null, voc: null };
  var styleCache = {};
  var preparePromise = null;
  var ctx = null;
  var gen = 0;                 /* 재생 세대 — stop() 이 올리면 진행 중 합성·재생을 버린다 */
  var currentSource = null;
  var barEl = null, barFill = null, barText = null;

  /* ------------------------------------------------ 저장값 */
  try {
    var e = localStorage.getItem(ENABLE_KEY);
    if (e === "0") S.enabled = false;
    var st = localStorage.getItem(STYLE_KEY);
    if (st && VOICE_MAP[st]) S.voiceKey = st;
    var en = localStorage.getItem(ENGINE_KEY);
    if (en === "device" || en === "ai") S.engine = en;
  } catch (err) {}

  function supported() {
    try {
      return !!(window.fetch && window.WebAssembly && window.AudioContext || window.webkitAudioContext);
    } catch (e2) { return false; }
  }
  function pickVoiceKey(k) {
    if (k && VOICE_MAP[k]) return k;
    if (k && VOICE_MAP[String(k).toLowerCase()]) return String(k).toLowerCase();
    return S.voiceKey;
  }
  function addr(key) {
    var m = VOICE_MAP[key] || VOICE_MAP[S.voiceKey] || VOICE_MAP.v1;
    return m;
  }

  /* ------------------------------------------------ 진행률 바 (앱 화면 위에 얹는 알림) */
  function ensureBar() {
    if (barEl && document.body.contains(barEl)) return barEl;
    barEl = document.createElement("div");
    barEl.id = "pgTtsBar";
    barEl.setAttribute("role", "status");
    barEl.style.cssText = "position:fixed;left:10px;right:10px;bottom:150px;z-index:2147483000;" +
      "background:#0f172a;color:#f8fafc;border-radius:14px;padding:11px 13px 10px;" +
      "box-shadow:0 8px 26px rgba(0,0,0,.38);display:none;font-family:inherit;" +
      "border:1px solid rgba(255,255,255,.14);";
    var t = document.createElement("div");
    t.style.cssText = "font-size:12.5px;line-height:1.45;font-weight:700;letter-spacing:-.2px;";
    var track = document.createElement("div");
    track.style.cssText = "margin-top:7px;height:7px;border-radius:99px;background:rgba(255,255,255,.18);overflow:hidden;";
    var fill = document.createElement("div");
    fill.style.cssText = "height:100%;width:0%;border-radius:99px;background:linear-gradient(90deg,#34d399,#fbbf24);transition:width .25s;";
    track.appendChild(fill);
    barEl.appendChild(t);
    barEl.appendChild(track);
    document.body.appendChild(barEl);
    barText = t; barFill = fill;
    return barEl;
  }
  function showBar(text, pct) {
    ensureBar();
    barEl.style.display = "block";
    if (typeof text === "string") barText.textContent = text;
    if (typeof pct === "number") barFill.style.width = Math.max(2, Math.min(100, pct)) + "%";
  }
  function hideBar(delay) {
    if (!barEl) return;
    var el = barEl;
    setTimeout(function () { if (el) el.style.display = "none"; }, delay || 0);
  }

  /* ------------------------------------------------ ONNX Runtime 로드 */
  function loadOrt() {
    if (ort) return Promise.resolve(ort);
    if (window.ort) { ort = window.ort; return afterOrt(false); }
    /* ① 기기 보관본(오프라인 가능) 먼저 → ② 실패하면 CDN 직접 로드(온라인 전용) */
    return loadOrtCached().catch(function () { return loadOrtCdn(); });
  }
  function loadOrtCdn() {
    return new Promise(function (resolve, reject) {
      var sc = document.createElement("script");
      sc.src = ORT_DIST + ORT_JS;
      sc.async = true;
      sc.crossOrigin = "anonymous";
      sc.onload = function () {
        if (!window.ort) { reject(new Error("ONNX Runtime Web 를 열지 못했습니다")); return; }
        ort = window.ort;
        afterOrt(true).then(resolve, reject);
      };
      sc.onerror = function () { reject(new Error("ONNX Runtime Web 내려받기 실패")); };
      document.head.appendChild(sc);
    });
  }
  var ortPrep = null;
  function loadOrtCached() {
    if (ortPrep) return ortPrep;
    ortPrep = grabOrt(ORT_JS).then(function (jsBuf) {
      var js = new TextDecoder().decode(jsBuf);
      var sc = document.createElement("script");
      sc.textContent = js;
      document.head.appendChild(sc);
      if (!window.ort) throw new Error("ONNX Runtime Web 초기화 실패");
      ort = window.ort;
      return grabOrt(ORT_MJS);
    }).then(function (mjsBuf) {
      var mjs = mjsBuf;
      return grabOrt(ORT_WASM).then(function (buf) {
        ort.env.wasm.wasmPaths = { mjs: URL.createObjectURL(new Blob([mjs], { type: "text/javascript" })) };
        ort.env.wasm.wasmBinary = buf;
        return afterOrt(false);
      });
    });
    return ortPrep;
  }
  /* 엔진 파일 하나 — CacheStorage 에 있으면 즉시, 없으면 받아서 보관 */
  function grabOrt(name) {
    var url = ORT_DIST + name;
    return readCache(url).then(function (hit) {
      if (hit) return hit;
      return fetch(url).then(function (res) {
        if (!res.ok) throw new Error(name + " HTTP " + res.status);
        return res.blob().then(function (blob) {
          writeCache(url, blob);
          return new Response(blob).arrayBuffer();
        });
      });
    }).then(function (data) {
      if (data instanceof Response) return data.arrayBuffer();
      return data;
    });
  }
  function afterOrt(useCdnPath) {
    try {
      if (useCdnPath) ort.env.wasm.wasmPaths = ORT_DIST;
      var sab = (typeof SharedArrayBuffer === "function");
      ort.env.wasm.numThreads = sab ? Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 4) - 1)) : 1;
      ort.env.wasm.proxy = false;
      ort.env.logLevel = "error";
    } catch (e) {}
    return Promise.resolve(ort);
  }

  /* ------------------------------------------------ 내려받기(진행률·캐시) */
  function cacheable() {
    try { return !!(window.caches && caches.open); } catch (e) { return false; }
  }
  function readCache(url) {
    if (!cacheable()) return Promise.resolve(null);
    return caches.open(CACHE_NAME).then(function (c) { return c.match(url); })
      .then(function (r) { return r || null; }).catch(function () { return null; });
  }
  function writeCache(url, blob) {
    if (!cacheable()) return Promise.resolve();
    return caches.open(CACHE_NAME).then(function (c) {
      return c.put(new Request(url), new Response(blob, { headers: { "content-type": "application/octet-stream" } }));
    }).catch(function () { S.cacheWarn = true; });   /* 저장 공간이 모자라면 오프라인 보관만 못 할 뿐 재생은 된다 */
  }

  /* 파일 하나 받기 — 기기 보관본이 있으면 즉시(오프라인 가능), 없으면 진행률을 알리며 받아 보관한다 */
  function fetchBytes(path, onProgress) {
    var url = HF_BASE + path;
    return readCache(url).then(function (hit) {
      if (hit) {
        return hit.arrayBuffer().then(function (b) {
          return { buf: new Uint8Array(b), cached: true };
        });
      }
      return fetchNet(url, onProgress).then(function (res) {
        return writeCache(url, new Blob([res.buf])).then(function () { return res; });
      });
    });
  }
  function fetchNet(url, onProgress) {
    return fetch(url, { mode: "cors", cache: "default" }).then(function (res) {
      if (!res.ok) throw new Error(url.split("/").pop() + " HTTP " + res.status);
      if (!res.body || !res.body.getReader) {
        return res.arrayBuffer().then(function (b) { return { buf: new Uint8Array(b), cached: false }; });
      }
      var reader = res.body.getReader();
      var total = Number(res.headers.get("content-length") || 0);
      var chunks = [], got = 0;
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) {
            var all = new Uint8Array(got), off = 0;
            for (var i = 0; i < chunks.length; i++) { all.set(chunks[i], off); off += chunks[i].length; }
            return { buf: all, cached: false };
          }
          chunks.push(r.value); got += r.value.length;
          if (onProgress) onProgress(got, total);
          return pump();
        });
      }
      return pump();
    });
  }

  /* ------------------------------------------------ 모델·설정 준비 */
  function loadConfig() {
    if (cfgs && indexer) return Promise.resolve();
    return fetchBytes("onnx/tts.json").then(function (r) {
      cfgs = JSON.parse(new TextDecoder().decode(r.buf));
      return fetchBytes("onnx/unicode_indexer.json");
    }).then(function (r) {
      indexer = JSON.parse(new TextDecoder().decode(r.buf));
    });
  }

  function createSession(name, bytes) {
    var opts = { executionProviders: ["wasm"], graphOptimizationLevel: "all" };
    return ort.InferenceSession.create(bytes, opts);
  }

  function prepare() {
    /* 이미 준비됐으면 다시 내려받지 않는다 (이 검사가 없으면 모델을 두 번 받아 메모리가 터졌다) */
    if (S.state === "ready" && sess.dp && sess.voc) return Promise.resolve(true);
    if (preparePromise) return preparePromise;
    if (!S.enabled) return Promise.resolve(false);
    if (!supported()) { S.state = "unsupported"; return Promise.resolve(false); }
    S.state = "loading"; S.progress = 0; S.error = "";
    showBar("🤖 AI 성우 준비 중… 음성 엔진·설정 받는 중 (최초 1회 약 277MB · 이후 오프라인 가능)", 2);

    preparePromise = loadOrt().then(function () {
      S.loadedMb = ORT_MB;
      showBar("🤖 AI 성우 준비 중… 음성 모델 준비 (최초 1회 약 277MB · 이후 오프라인 가능)", (ORT_MB / TOTAL_MB) * 96 + 2);
      return loadConfig();
    }).then(function () {
      var i = 0, loaded = ORT_MB;
      function step() {
        if (i >= MODELS.length) return Promise.resolve();
        var m = MODELS[i];
        showBar("🤖 AI 성우 준비 중… " + (m.label || m.key) + " (" + (i + 1) + "/4) · " +
          Math.round(loaded) + "MB / " + TOTAL_MB + "MB", (loaded / TOTAL_MB) * 96 + 2);
        return fetchBytes(m.path, function (got, total) {
          var mb = got / 1048576;
          var pct = ((loaded + (total ? (got / total) * m.mb : mb)) / TOTAL_MB) * 96 + 2;
          S.progress = Math.min(0.97, pct / 100);
          showBar("🤖 AI 성우 준비 중… " + Math.round(pct) + "% (" + (loaded + mb).toFixed(0) + "MB / " +
            TOTAL_MB + "MB · 최초 1회, 이후 오프라인 가능)", pct);
        }).then(function (r) {
          loaded += m.mb;
          S.loadedMb = loaded;
          return createSession(m.key, r.buf).then(function (s) {
            if (m.key === "duration_predictor") sess.dp = s;
            else if (m.key === "text_encoder") sess.enc = s;
            else if (m.key === "vector_estimator") sess.est = s;
            else sess.voc = s;
          });
        }).then(function () { i++; return step(); });
      }
      return step();
    }).then(function () {
      return ensureStyle(S.voiceKey);
    }).then(function () {
      S.state = "ready"; S.progress = 1;
      S.note = "준비 완료 · " + presetName();
      showBar("🤖 AI 성우 준비 완료 — 이제 고른 성우가 실시간으로 읽습니다", 100);
      hideBar(1600);
      return true;
    }).catch(function (err) {
      S.state = "error";
      S.error = (err && err.message) ? err.message : String(err);
      preparePromise = null;
      showBar("🙁 AI 성우를 준비하지 못했습니다 — 폰 음성으로 읽습니다. (" + S.error + ")", 0);
      hideBar(4200);
      return false;
    });
    return preparePromise;
  }

  function presetName() {
    var m = addr(S.voiceKey);
    return "Supertonic " + m.preset + " · " + m.nick;
  }

  /* ------------------------------------------------ 화자 스타일 */
  function ensureStyle(key) {
    var m = addr(key);
    var id = m.preset;
    if (styleCache[id]) { styleCache[id].speed = m.speed; return Promise.resolve(styleCache[id]); }
    return fetchBytes("voice_styles/" + id + ".json").then(function (r) {
      var j = JSON.parse(new TextDecoder().decode(r.buf));
      var ttl = j.style_ttl, dp = j.style_dp;
      var ttlData = flatten(ttl.data), dpData = flatten(dp.data);
      var st = {
        ttl: new ort.Tensor("float32", new Float32Array(ttlData), ttl.dims),
        dp: new ort.Tensor("float32", new Float32Array(dpData), dp.dims),
        preset: id, speed: m.speed
      };
      styleCache[id] = st;
      return st;
    });
  }
  function flatten(a) {
    if (!Array.isArray(a)) return [a];
    var out = [];
    (function walk(x) {
      if (Array.isArray(x)) { for (var i = 0; i < x.length; i++) walk(x[i]); }
      else out.push(x);
    })(a);
    return out;
  }

  /* ------------------------------------------------ 텍스트 전처리 (공식 웹 예제와 같은 규칙) */
  var LANGS = { ko: 1 };
  function preprocess(text, lang) {
    text = String(text || "");
    try { text = text.normalize("NFKD"); } catch (e) {}
    text = text.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}]+/gu, "");
    var rep = { "–": "-", "‑": "-", "—": "-", "_": " ", "\u201C": '"', "\u201D": '"', "\u2018": "'", "\u2019": "'", "´": "'", "`": "'", "[": " ", "]": " ", "|": " ", "/": " ", "#": " ", "→": " ", "←": " " };
    for (var k in rep) { if (Object.prototype.hasOwnProperty.call(rep, k)) text = text.split(k).join(rep[k]); }
    text = text.replace(/[♥☆♡©\\]/g, "");
    text = text.replace(/ ,/g, ",").replace(/ \./g, ".").replace(/ !/g, "!").replace(/ \?/g, "?")
      .replace(/ ;/g, ";").replace(/ :/g, ":").replace(/ '/g, "'");
    while (text.indexOf('""') >= 0) text = text.replace('""', '"');
    while (text.indexOf("''") >= 0) text = text.replace("''", "'");
    text = text.replace(/\s+/g, " ").trim();
    if (!/[.!?;:,'")\]}>…。」』】〉》›»]$/.test(text)) text += ".";
    return "<" + (lang || "ko") + ">" + text + "</" + (lang || "ko") + ">";
  }

  function encode(text) {
    var t = preprocess(text, "ko");
    var ids = [];
    for (var i = 0; i < t.length; i++) {
      var cp = t.codePointAt(i);
      if (cp > 0xFFFF) i++;            /* 서로게이트 쌍은 두 칸을 차지한다 */
      ids.push(cp < indexer.length ? indexer[cp] : -1);
    }
    return ids;
  }

  /* ------------------------------------------------ 한 문장 합성 */
  function sampleLatent(duration, sampleRate) {
    var ae = cfgs.ae, ttl = cfgs.ttl;
    var chunkSize = ae.base_chunk_size * ttl.chunk_compress_factor;
    var latentDim = ttl.latent_dim * ttl.chunk_compress_factor;
    var wavLen = Math.floor(duration * sampleRate);
    var latentLen = Math.floor((wavLen + chunkSize - 1) / chunkSize);
    var data = new Float32Array(latentDim * latentLen);
    for (var i = 0; i < data.length; i++) {
      var u1 = Math.max(0.0001, Math.random()), u2 = Math.random();
      data[i] = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    }
    var mask = new Float32Array(latentLen);
    var mlen = Math.min(latentLen, Math.floor((wavLen + chunkSize - 1) / chunkSize));
    for (var j = 0; j < mlen; j++) mask[j] = 1;
    for (var d = 0; d < latentDim; d++) {
      for (var tt = 0; tt < latentLen; tt++) data[d * latentLen + tt] *= mask[tt];
    }
    return { data: data, dims: [1, latentDim, latentLen], mask: mask, maskLen: latentLen };
  }

  function synthSentence(text, style, speedIn) {
    var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    var ids = encode(text);
    if (!ids.length) return Promise.resolve(null);
    var len = ids.length;
    var idArr = new BigInt64Array(len);
    for (var i = 0; i < len; i++) idArr[i] = BigInt(ids[i]);
    var idsT = new ort.Tensor("int64", idArr, [1, len]);
    var maskT = new ort.Tensor("float32", new Float32Array(len).fill(1), [1, 1, len]);
    /* v1.86 : 호출마다 계산된 실제 속도 — style.speed 를 직접 고치지 않는다 */
    var speed = (typeof speedIn === "number" && isFinite(speedIn)) ? speedIn : (style.speed || 1);
    speed = Math.max(0.6, Math.min(1.9, speed));
    S.lastSpeed = speed;

    S.stage = "dp";
    return sess.dp.run({ text_ids: idsT, style_dp: style.dp, text_mask: maskT }).then(function (o) {
      S.stage = "enc";
      var dur = Array.from(o.duration.data);
      for (var i2 = 0; i2 < dur.length; i2++) dur[i2] = dur[i2] / speed;
      return sess.enc.run({ text_ids: idsT, style_ttl: style.ttl, text_mask: maskT }).then(function (eo) {
        var lat = sampleLatent(dur[0], cfgs.ae.sample_rate);
        var latentMaskT = new ort.Tensor("float32", lat.mask, [1, 1, lat.maskLen]);
        var totalStepT = new ort.Tensor("float32", new Float32Array([S.steps]), [1]);
        var xt = lat.data;
        var chain = Promise.resolve();
        var stepCount = S.steps;
        for (var s = 0; s < stepCount; s++) {
          (function (step) {
            chain = chain.then(function () {
              S.stage = "est" + step;
              var xtT = new ort.Tensor("float32", xt, lat.dims);
              return sess.est.run({
                noisy_latent: xtT,
                text_emb: eo.text_emb,
                style_ttl: style.ttl,
                latent_mask: latentMaskT,
                text_mask: maskT,
                current_step: new ort.Tensor("float32", new Float32Array([step]), [1]),
                total_step: totalStepT
              }).then(function (vo) {
                xt = new Float32Array(vo.denoised_latent.data);
              });
            });
          })(s);
        }
        return chain.then(function () {
          S.stage = "voc";
          return sess.voc.run({ latent: new ort.Tensor("float32", xt, lat.dims) }).then(function (wo) {
            S.stage = "pcm";
            var all = wo.wav_tts.data;
            var n = Math.max(1, Math.floor(cfgs.ae.sample_rate * dur[0]));
            var pcm = new Float32Array(n);
            for (var k2 = 0; k2 < n && k2 < all.length; k2++) pcm[k2] = all[k2];
            var t1 = (window.performance && performance.now) ? performance.now() : Date.now();
            S.lastSynthMs = Math.round(t1 - t0);
            return pcm;
          });
        });
      });
    });
  }

  /* ------------------------------------------------ 문장 나누기 */
  function splitSentences(text) {
    var src = String(text || "").replace(/\s+/g, " ").trim();
    if (!src) return [];
    var parts = src.split(/(?<=[.!?。！？])\s+/);
    var out = [];
    parts.forEach(function (p) {
      p = p.trim();
      if (!p) return;
      if (p.length <= 120) { out.push(p); return; }
      /* 120자 넘는 긴 문장은 쉼표·중간에서 끊는다 */
      var buf = "";
      p.split(/(?<=[,、·])\s*/).forEach(function (q) {
        if ((buf + q).length > 110 && buf) { out.push(buf.trim()); buf = q; }
        else buf += q;
      });
      if (buf.trim()) out.push(buf.trim());
    });
    return out;
  }

  /* ------------------------------------------------ 재생 */
  function audioCtx() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }
  function playPcm(pcm, rate, myGen) {
    return new Promise(function (resolve) {
      var c = audioCtx();
      if (!c) { resolve(false); return; }
      var go = function () {
        if (myGen !== gen) { resolve(false); return; }
        var buf = c.createBuffer(1, pcm.length, rate);
        buf.copyToChannel ? buf.copyToChannel(pcm, 0) : buf.getChannelData(0).set(pcm);
        var src = c.createBufferSource();
        src.buffer = buf;
        src.connect(c.destination);
        currentSource = src;
        src.onended = function () { if (currentSource === src) currentSource = null; resolve(true); };
        try { src.start(0); } catch (e) { resolve(false); }
      };
      if (c.state === "suspended" && c.resume) c.resume().then(go, go);
      else go();
    });
  }

  /* ------------------------------------------------ 공개 동작 */
  function speakFlow(text, myGen, styleIn, speedIn) {
    var sentences = splitSentences(text);
    if (!sentences.length) { S.speaking = false; return Promise.resolve(); }
    var style = styleIn || styleCache[addr(S.voiceKey).preset];
    var speed = (typeof speedIn === "number" && isFinite(speedIn)) ? speedIn : effSpeed(style, DEFAULT_SPEED_MUL);
    speed = Math.max(0.6, Math.min(1.9, speed));
    var rate = cfgs.ae.sample_rate;
    S.speaking = true;
    var next = null;
    var i = 0;
    function loop() {
      if (myGen !== gen) { S.speaking = false; return Promise.resolve(); }
      var job = next || synthSentence(sentences[i], style, speed);
      next = null;
      return job.then(function (pcm) {
        if (myGen !== gen) { S.speaking = false; return; }
        if (i + 1 < sentences.length) next = synthSentence(sentences[i + 1], style, speed);
        if (!pcm) { i++; return (i < sentences.length) ? loop() : null; }
        return playPcm(pcm, rate, myGen).then(function (ok) {
          i++;
          if (myGen !== gen || i >= sentences.length) { S.speaking = false; return; }
          if (!ok) { S.speaking = false; return; }
          return loop();
        });
      });
    }
    return loop().then(function () { if (myGen === gen) S.speaking = false; })
      .catch(function () { S.speaking = false; });
  }

  /* 앱에서 부르는 진입점 — true 를 돌려주면 앱은 폰 음성을 쓰지 않는다 */
  function trySpeak(text, opts) {
    opts = opts || {};
    if (S.engine === "device") return false;      /* 폰 기본 성우를 고르면 내려받지도 않는다 */
    if (!S.enabled || !supported()) return false;
    var t = String(text || "").trim();
    if (!t) return false;
    var key = pickVoiceKey(opts.voiceKey);
    if (key !== S.voiceKey) { S.voiceKey = key; try { localStorage.setItem(STYLE_KEY, key); } catch (e) {} }
    var speedMul = speedMulOf(opts);   /* v1.86 : ⚡ 이번 발화의 배속 */

    /* 새로 읽기 전에 지금 나오던 소리를 즉시 끊는다(성우를 바꾸거나 다른 버튼을 눌렀을 때 겹치지 않게) */
    try { if (currentSource) { currentSource.onended = null; currentSource.stop(0); currentSource = null; } } catch (e0) {}
    var myGen = ++gen;
    S.lastText = t;
    if (opts.onstart) { try { opts.onstart(); } catch (e) {} }

    if (S.state === "ready") {
      /* 성우를 막 바꾼 직후일 수 있으니 그 프리셋 스타일을 확인한 뒤 읽는다 */
      ensureStyle(S.voiceKey).then(function (st) {
        return speakFlow(t, myGen, st, effSpeed(st, speedMul));
      }).then(function () { if (opts.onend) { try { opts.onend(); } catch (e2) {} } });
      return true;
    }
    if (S.state === "unsupported") return false;
    if (S.state === "error") {
      /* 한 번 실패해도 다음 기회에 다시 준비할 수 있게 두되, 이번 재생은 폰 음성으로 */
      S.state = "idle";
      return false;
    }
    /* 아직 준비 전 — 준비를 시작하고, 끝나면 기다리던 문장을 읽는다 */
    if (!preparePromise) {
      prepare().then(function (ok) {
        if (myGen !== gen) return;
        if (ok) {
          ensureStyle(S.voiceKey).then(function (st) {
            styleCache[addr(S.voiceKey).preset] = st;
            speakFlow(t, myGen, st, effSpeed(st, speedMul)).then(function () { if (opts.onend) { try { opts.onend(); } catch (e3) {} } });
          });
        } else if (opts.onfallback) {
          try { opts.onfallback(S.error); } catch (e4) {}
        }
      });
    } else {
      preparePromise.then(function (ok) {
        if (myGen !== gen) return;
        if (ok) {
          ensureStyle(S.voiceKey).then(function (st) {
            styleCache[addr(S.voiceKey).preset] = st;
            speakFlow(t, myGen, st, effSpeed(st, speedMul)).then(function () { if (opts.onend) { try { opts.onend(); } catch (e5) {} } });
          });
        } else if (opts.onfallback) {
          try { opts.onfallback(S.error); } catch (e6) {}
        }
      });
    }
    return true;
  }

  function stop() {
    gen++;
    S.speaking = false;
    try { if (currentSource) { currentSource.onended = null; currentSource.stop(0); } } catch (e) {}
    currentSource = null;
    hideBar(0);
  }

  function setEnabled(on) {
    S.enabled = !!on;
    try { localStorage.setItem(ENABLE_KEY, S.enabled ? "1" : "0"); } catch (e) {}
    if (!S.enabled) stop();
    return S.enabled;
  }
  function setEngine(e) {
    S.engine = (e === "device") ? "device" : "ai";
    try { localStorage.setItem(ENGINE_KEY, S.engine); } catch (err) {}
    if (S.engine === "device") stop();
    return S.engine;
  }
  function setVoice(key) {
    var k = pickVoiceKey(key);
    S.voiceKey = k;
    try { localStorage.setItem(STYLE_KEY, k); } catch (e) {}
    if (S.state === "ready") ensureStyle(k);
    return k;
  }
  function ready() { return S.state === "ready"; }
  function engineLabel() {
    if (S.engine === "device") return "📱 폰 기본 성우";
    if (S.state === "ready") return "🤖 AI 성우(실시간)";
    if (S.state === "loading") return "🤖 AI 성우 준비 중";
    if (S.state === "error") return "🤖 AI 성우 준비 실패";
    if (!S.enabled) return "📱 폰 음성";
    return "🤖 AI 성우 대기";
  }

  /* 디버그·검수용: 16bit PCM 을 base64 로 — 합성 결과를 앱이 직접 재생할 때도 쓴다 */
  function packPcm(pcm, key, speed, mul) {
    var n = pcm.length, u8 = new Uint8Array(n * 2), dv = new DataView(u8.buffer);
    for (var i = 0; i < n; i++) {
      var v = Math.max(-1, Math.min(1, pcm[i]));
      dv.setInt16(i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true);
    }
    var bin = "", step = 0x8000;
    for (var j = 0; j < u8.length; j += step) bin += String.fromCharCode.apply(null, u8.subarray(j, j + step));
    return {
      b64: btoa(bin), rate: cfgs.ae.sample_rate, ms: S.lastSynthMs,
      preset: addr(key).preset, speed: speed, speedMul: mul
    };
  }
  /* v1.86 : 문장 하나를 합성해 돌려준다 — opts.speedMul 로 배속을 넘길 수 있다 */
  function synth(text, opts) {
    opts = opts || {};
    var k = pickVoiceKey(opts.voiceKey);
    var mul = speedMulOf(opts);
    var speed = 0;
    return prepare().then(function (ok) {
      if (!ok) throw new Error("not ready: " + S.error);
      return ensureStyle(k);
    }).then(function (st) {
      speed = effSpeed(st, mul);
      return synthSentence(text, st, speed);
    }).then(function (pcm) {
      return packPcm(pcm, k, speed, mul);
    });
  }
  /* v1.83 부터 쓰던 이름 — 두 번째 인자 key, 세 번째 인자로 opts(speedMul) */
  function synthBase64(text, key, opts) {
    var o = {};
    if (opts && typeof opts === "object") { for (var kk in opts) { if (Object.prototype.hasOwnProperty.call(opts, kk)) o[kk] = opts[kk]; } }
    o.voiceKey = key;
    return synth(text, o);
  }

  window.PG_TTS = {
    version: "1.86",
    state: S,
    supported: supported,
    prepare: prepare,
    trySpeak: trySpeak,
    speak: function (text, o) { return trySpeak(text, o); },
    stop: stop,
    setEnabled: setEnabled,
    setEngine: setEngine,
    engine: function () { return S.engine; },
    setVoice: setVoice,
    ready: ready,
    label: engineLabel,
    presetName: presetName,
    voicePreset: function (k) { return addr(k).preset; },
    showBar: showBar,
    hideBar: hideBar,
    synthBase64: synthBase64,
    synth: synth,                                  /* v1.86 : opts.speedMul 지원 */
    speedFor: function (key, mul) { return effSpeed(addr(pickVoiceKey(key)), (typeof mul === "number" ? mul : DEFAULT_SPEED_MUL)); },
    setSteps: function (n) { S.steps = Math.max(2, Math.min(16, n | 0)); },
    info: function () {
      return {
        state: S.state, enabled: S.enabled, engine: S.engine, progress: S.progress, error: S.error,
        mb: S.loadedMb, preset: addr(S.voiceKey).preset, voiceKey: S.voiceKey,
        steps: S.steps, lastSynthMs: S.lastSynthMs, speaking: S.speaking,
        lastSpeed: S.lastSpeed, speedMul: speedMulOf({}),
        note: S.note, cached: cacheable(), cacheWarn: S.cacheWarn, stage: S.stage
      };
    }
  };
})();
