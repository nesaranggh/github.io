# -*- coding: utf-8 -*-
import io, sys, re

NEW = r'''/* ================= 6. 집결 안내 일러스트 (v1.76) ================= */
var ART_GATHER_H = 800;
function drawArtGathering(ctx, W, H, n, phase) {
  var key = noticeImgKey("gathering", n);
  var im = noticeImgGet(key);
  if (noticeImgReady(im)) {
    var sc = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    ctx.drawImage(im, (W - im.naturalWidth * sc) / 2, (H - im.naturalHeight * sc) / 2, im.naturalWidth * sc, im.naturalHeight * sc);
  } else {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#8ed3f4"); g.addColorStop(0.5, "#c7edc9"); g.addColorStop(1, "#166534");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    artText(ctx, "\uD83C\uDF05 집결 안내", W / 2, 110, "400 44px " + ART_HEAVY, "#14532d", "center");
  }
  if (n.rawImage) return;

  var mctx = noticeMeasureCtx();
  var k = W / 800;

  /* ---- 가운데 큰 배너 : 달력(날짜) + 시간 + 장소 ---- */
  var bx = 12 * k, by = 280 * k, bw = 776 * k, bh = 212 * k;
  ctx.save();
  artShadow(ctx, 20 * k, 7 * k, "rgba(15,35,20,0.38)");
  ctx.fillStyle = "#fffbee";
  artRound(ctx, bx, by, bw, bh, 26 * k);
  ctx.fill();
  artNoShadow(ctx);
  ctx.strokeStyle = "#e2b13c";
  ctx.lineWidth = 4 * k;
  artRound(ctx, bx, by, bw, bh, 26 * k);
  ctx.stroke();
  ctx.restore();

  /* 달력 카드 */
  var cx = 32 * k, cy = 298 * k, cw = 176 * k, ch = 176 * k;
  ctx.save();
  ctx.fillStyle = "#ffffff";
  artRound(ctx, cx, cy, cw, ch, 12 * k);
  ctx.fill();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2 * k;
  artRound(ctx, cx, cy, cw, ch, 12 * k);
  ctx.stroke();
  ctx.save();
  artRound(ctx, cx, cy, cw, 46 * k, 12 * k);
  ctx.clip();
  ctx.fillStyle = "#e03131";
  ctx.fillRect(cx, cy, cw, 46 * k);
  ctx.restore();
  artText(ctx, "\uD83D\uDCC5 날짜", cx + cw / 2, cy + 23 * k, "900 " + Math.round(20 * k) + "px " + ART_SANS, "#ffffff", "center");
  var dateTxt = (n.date || "").trim() || "날짜";
  var dfs = Math.round(25 * k), dlines = [dateTxt];
  while (dfs > Math.round(13 * k)) {
    mctx.font = "900 " + dfs + "px " + ART_SANS;
    dlines = artWrap(mctx, dateTxt, cw - 18 * k);
    if (dlines.length <= 3) break;
    dfs -= 1;
  }
  var dlh = dfs * 1.14;
  var dy = cy + 46 * k + (ch - 46 * k) / 2 - (dlines.length - 1) * dlh / 2;
  dlines.slice(0, 3).forEach(function (l) {
    artText(ctx, l, cx + cw / 2, dy, "900 " + dfs + "px " + ART_SANS, "#111827", "center");
    dy += dlh;
  });

  /* 오른쪽 글 : 제목 · 시간 · 장소 · 한 줄 */
  var rx = 226 * k, rw = 546 * k;
  var title = (n.title || "").trim();
  var time = (n.time || "").trim();
  var place = (n.place || "").trim();
  var fee = (n.fee || "").trim();
  var ry = 322 * k;
  if (!title) ry = 342 * k;
  if (title) {
    var tfs = artFit(mctx, title, rw, 21 * k, 12 * k, function (s) { return "800 " + s + "px " + ART_SANS; });
    artText(ctx, title, rx, ry, "800 " + tfs + "px " + ART_SANS, "#475569", "left");
    ry += 38 * k;
  }
  if (time) {
    var tt = "\uD83D\uDD52 " + time;
    var bfs = artFit(mctx, tt, rw, 48 * k, 22 * k, function (s) { return "400 " + s + "px " + ART_HEAVY; });
    artText(ctx, tt, rx, ry, "400 " + bfs + "px " + ART_HEAVY, "#d92b1c", "left");
    ry += 58 * k;
  }
  if (place) {
    var pt = "\uD83D\uDCCD " + place;
    var pfs = artFit(mctx, pt, rw, 26 * k, 14 * k, function (s) { return "900 " + s + "px " + ART_SANS; });
    artText(ctx, pt, rx, ry, "900 " + pfs + "px " + ART_SANS, "#1d4ed8", "left");
    ry += 34 * k;
  }
  if (place || fee) {
    var noteTxt = "모여주시기 바랍니다";
    if (fee) noteTxt += "  ·  회비 " + fee;
    var nfs = artFit(mctx, noteTxt, rw, 18 * k, 12 * k, function (s) { return "700 " + s + "px " + ART_SANS; });
    artText(ctx, noteTxt, rx, ry, "700 " + nfs + "px " + ART_SANS, "#475569", "left");
  }

  /* ---- 오른쪽 점선 말풍선 : 본문 ---- */
  var px = 304 * k, py = 494 * k, pw = 490 * k, ph = 150 * k;
  ctx.save();
  artShadow(ctx, 14 * k, 5 * k, "rgba(20,35,20,0.25)");
  ctx.fillStyle = "#fffdf2";
  artRound(ctx, px, py, pw, ph, 26 * k);
  ctx.fill();
  artNoShadow(ctx);
  ctx.save();
  ctx.setLineDash([9 * k, 7 * k]);
  ctx.strokeStyle = "#d3a03c";
  ctx.lineWidth = 2.6 * k;
  artRound(ctx, px, py, pw, ph, 26 * k);
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  var items = artBodyItems(n.body);
  if (items.length) {
    var bf = Math.round(20 * k), lines = [];
    while (bf > Math.round(12 * k)) {
      mctx.font = "700 " + bf + "px " + ART_SANS;
      lines = [];
      items.forEach(function (t) {
        artWrap(mctx, t, pw - 56 * k).forEach(function (l, i) { lines.push({ t: l, b: i === 0 }); });
      });
      if (lines.length <= 5) break;
      bf -= 1;
    }
    lines = lines.slice(0, 5);
    var blh = bf * 1.32;
    var by2 = py + ph / 2 - (lines.length - 1) * blh / 2;
    lines.forEach(function (ln) {
      if (ln.b) {
        ctx.save();
        ctx.fillStyle = "#d97706";
        ctx.beginPath();
        ctx.arc(px + 24 * k, by2, 3.4 * k, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      artText(ctx, ln.t, px + (ln.b ? 36 : 36) * k, by2, "700 " + bf + "px " + ART_SANS, "#1f2937", "left");
      by2 += blh;
    });
  }

  /* ---- 아래 띠 : 인사말(초록) · 서명(노랑) ---- */
  var gx = 286 * k, gy = 650 * k, gw = 398 * k, gh = 80 * k;
  ctx.save();
  artShadow(ctx, 12 * k, 4 * k, "rgba(15,35,20,0.3)");
  ctx.fillStyle = "#1c7a3f";
  artRound(ctx, gx, gy, gw, gh, 18 * k);
  ctx.fill();
  artNoShadow(ctx);
  ctx.restore();
  var greet = (n.greeting || "").trim();
  if (greet) {
    var gfs = Math.round(20 * k), glines = [greet];
    while (gfs > Math.round(11 * k)) {
      mctx.font = "800 " + gfs + "px " + ART_SANS;
      glines = artWrap(mctx, greet, gw - 36 * k);
      if (glines.length <= 2) break;
      gfs -= 1;
    }
    glines = glines.slice(0, 2);
    var glh = gfs * 1.3;
    var gy2 = gy + gh / 2 - (glines.length - 1) * glh / 2;
    glines.forEach(function (l) {
      artText(ctx, l, gx + gw / 2, gy2, "800 " + gfs + "px " + ART_SANS, "#f0fdf4", "center");
      gy2 += glh;
    });
  }

  var yx = 318 * k, yy = 736 * k, yw = 458 * k, yh = 58 * k;
  ctx.save();
  ctx.fillStyle = "#ffd43b";
  artRound(ctx, yx, yy, yw, yh, 14 * k);
  ctx.fill();
  ctx.restore();
  var sg = (n.sign || "").trim() || "경기위원장";
  var signTxt = "감사합니다!  \u270D\uFE0F " + sg;
  var sfs = artFit(mctx, signTxt, yw - 28 * k, 24 * k, 13 * k, function (s) { return "400 " + s + "px " + ART_BRUSH; });
  artText(ctx, signTxt, yx + yw / 2, yy + yh / 2, "400 " + sfs + "px " + ART_BRUSH, "#3b2a06", "center");
}

'''

for p in ("v124-k7f9m2.html", "index.html"):
    s = io.open(p, encoding="utf-8").read()
    start = s.index("/* ================= 6. 집결 안내 일러스트")
    end = s.index("/* ================= 3. 스포츠 신문 특보")
    s = s[:start] + NEW + s[end:]
    io.open(p, "w", encoding="utf-8", newline="").write(s)
    print("replaced in", p)
