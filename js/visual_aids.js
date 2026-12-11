// 포켓몬 퀴즈 대모험 - 분수·도형·그래프·도형 이동 그림
(function () {
  var G = window.PokeQuizInternal;
  // 다른 파일에서 만든 값
  var state = G.state;
  // 다른 파일의 함수 부르기
  function handleChoiceSelect() { return G.handleChoiceSelect.apply(this, arguments); }
  function renderHangulAssembleInput() { return G.renderHangulAssembleInput.apply(this, arguments); }
  function renderHanjaTraceDojo() { return G.renderHanjaTraceDojo.apply(this, arguments); }
  function renderNumpadInput() { return G.renderNumpadInput.apply(this, arguments); }
  function updateTopBar() { return G.updateTopBar.apply(this, arguments); }


  // ---------------- 분수 표시와 자료 그래프 ----------------
  function escapeHtmlText(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  // 수학 문제의 "3/4", "2와 1/5" 를 위아래로 쌓은 분수 모양으로 바꾼 HTML 을 돌려준다. 분수가 없으면 null.
  function formatMathHtml(text) {
    var t = String(text == null ? "" : text);
    if (!/\d\/\d/.test(t)) return null;
    var F = function (n, d) { return '<span class="frac"><span>' + n + "</span><span>" + d + "</span></span>"; };
    var h = escapeHtmlText(t);
    h = h.replace(/(^|[^\d\/])(\d+)[과와] (\d+)\/(\d+)(?![\d\/])/g, function (m, pre, w, n, d) { return pre + '<span class="mixed-num">' + w + "</span>" + F(n, d); });
    h = h.replace(/(^|[^\d\/])(\d+)\/(\d+)(?![\d\/])/g, function (m, pre, n, d) { return pre + F(n, d); });
    return h;
  }
  function isMathQuiz(quizObj) {
    return !!quizObj && (quizObj.subject || quizObj.category) === "math";
  }
  // "[제목] 가 3명, 나 5명" 처럼 글로 적힌 자료를 단원에 맞는 그래프로 그린다. 그릴 수 없으면 null.
  var AUTO_CHART_UNITS = { mg5: "bar", mh5: "line", mk5: "band" };
  // ---------------- 도형 그림 ----------------
  // 문제 문장에 적힌 도형과 치수를 읽어 그림을 그린다. 그릴 수 없는 문제는 null. (치수의 비율은 보기 좋게 다듬어 그리므로 정확한 축척은 아니다)
  function buildAutoShape(quizObj, questionText) {
    if (!isMathQuiz(quizObj) || quizObj.svg) return null;
    var q = String(questionText || ""), W = 340, H = 168, INK = "#232538", FILL = "#dbeeff", ACC = "#e8590c", m, body = "";
    var f1 = function (v) { return (Math.round(v * 10) / 10).toString(); };
    var T = function (x, y, t, o) { o = o || {}; return '<text x="' + f1(x) + '" y="' + f1(y) + '" text-anchor="' + (o.a || "middle") + '" font-size="' + (o.s || 12) + '" fill="' + (o.c || INK) + '">' + escapeHtmlText(t) + "</text>"; };
    var P = function (pts, o) { o = o || {}; return '<polygon points="' + pts.map(function (p) { return f1(p[0]) + "," + f1(p[1]); }).join(" ") + '" fill="' + (o.f || FILL) + '" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>'; };
    var L = function (a, b, o) { o = o || {}; return '<line x1="' + f1(a[0]) + '" y1="' + f1(a[1]) + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1]) + '" stroke="' + (o.c || INK) + '" stroke-width="' + (o.w || 1.6) + '"' + (o.d ? ' stroke-dasharray="4 3"' : "") + ' stroke-linecap="round"/>'; };
    var clampR = function (r, lo, hi) { return Math.max(lo, Math.min(hi, r)); };
    // 점들을 주어진 상자 안에 비율을 지키며 맞춘다
    var fit = function (pts, bx, by, bw, bh) {
      var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
      var k = Math.min(bw / Math.max(1, x1 - x0), bh / Math.max(1, y1 - y0));
      var ox = bx + (bw - (x1 - x0) * k) / 2, oy = by + (bh - (y1 - y0) * k) / 2;
      return pts.map(function (p) { return [ox + (p[0] - x0) * k, oy + (p[1] - y0) * k]; });
    };
    var regular = function (n, cx, cy, r) { var a = [], off = -Math.PI / 2 + (n % 2 === 0 ? Math.PI / n : 0); for (var i = 0; i < n; i++) a.push([cx + r * Math.cos(off + 2 * Math.PI * i / n), cy + r * Math.sin(off + 2 * Math.PI * i / n)]); return a; };
    var NUM = { "삼": 3, "사": 4, "오": 5, "육": 6, "칠": 7, "팔": 8 };
    var rightMark = function (x, y, sx, sy) { return '<path d="M' + f1(x + 8 * sx) + " " + f1(y) + " L" + f1(x + 8 * sx) + " " + f1(y + 8 * sy) + " L" + f1(x) + " " + f1(y + 8 * sy) + '" fill="none" stroke="' + INK + '" stroke-width="1.2"/>'; };
    var pts, w, h, x, y;

    if ((m = q.match(/가로 (\d+) (c?m), 세로 (\d+) c?m, 높이 (\d+) c?m인 직육면체/)) || (m = q.match(/부피가 \d+ cm³이고 가로 (\d+) (cm), 세로 (\d+) cm인 직육면체/)) || (m = q.match(/한 모서리의 길이가 (\d+) (cm)인 정육면체/))) {
      // 직육면체·정육면체 (비스듬히 본 모양)
      var isCube = /정육면체/.test(m[0]), a = Number(m[1]), b = isCube ? a : Number(m[3]), c = isCube ? a : (m[4] ? Number(m[4]) : 0), u = " " + m[2];
      var mean = (a + b + (c || (a + b) / 2)) / 3, fw = 96 * clampR(a / mean, 0.7, 1.45), fh = 62 * clampR((c || mean) / mean, 0.7, 1.4), dd = 34 * clampR(b / mean, 0.7, 1.4);
      var dx = dd, dy = -dd * 0.55, bx0 = (W - fw - dx) / 2, by0 = 40 - dy + (104 - fh + dy) / 2;
      var A = [bx0, by0 + fh], B = [bx0 + fw, by0 + fh], C = [bx0 + fw, by0], D = [bx0, by0], A2 = [A[0] + dx, A[1] + dy], B2 = [B[0] + dx, B[1] + dy], C2 = [C[0] + dx, C[1] + dy], D2 = [D[0] + dx, D[1] + dy];
      body += P([D, C, C2, D2], { f: "#eef7ff" }) + P([B, B2, C2, C], { f: "#c5e0fb" }) + P([A, B, C, D]) + L(A, A2, { d: 1, w: 1.2 }) + L(A2, B2, { d: 1, w: 1.2 }) + L(A2, D2, { d: 1, w: 1.2 });
      body += T((A[0] + B[0]) / 2, A[1] + 15, a + u) + (isCube ? "" : T(B[0] + dx / 2 + 6, B[1] + dy / 2 + 12, b + u, { a: "start" }) + T(A[0] - 6, (A[1] + D[1]) / 2 + 4, c ? c + u : "?", { a: "end", c: c ? INK : ACC }));
    } else if ((m = q.match(/가로(?:가)? (\d+) (c?m), 세로(?:가)? (\d+) c?m인 직사각형/)) || (m = q.match(/넓이가 (\d+) (cm)²이고 가로가 (\d+) cm인 직사각형/)) || (m = q.match(/한 변의 길이가 (\d+) (cm)인 정사각형/))) {
      var kindR = /정사각형/.test(m[0]) ? "sq" : (/넓이가/.test(m[0]) ? "area" : "rect");
      var ra = kindR === "area" ? Number(m[3]) : Number(m[1]), rb = kindR === "sq" ? ra : (kindR === "area" ? Number(m[1]) / Number(m[3]) : Number(m[3])), r = clampR(ra / rb, 0.5, 2.6);
      w = 200; h = w / r; if (h > 96) { h = 96; w = h * r; }
      x = (W - w) / 2; y = 30 + (100 - h) / 2;
      body += P([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]) + T(x + w / 2, y + h + 15, ra + " " + m[2]);
      if (kindR !== "sq") body += T(x + w + 7, y + h / 2 + 4, kindR === "area" ? "?" : rb + " " + m[2], { a: "start", c: kindR === "area" ? ACC : INK });
      if (kindR === "area") body += T(x + w / 2, y + h / 2 + 4, "넓이 " + m[1] + " cm²", { s: 11 });
    } else if ((m = q.match(/밑변의 길이가 (\d+) cm, 높이가 (\d+) cm인 (평행사변형|삼각형)/)) || (m = q.match(/넓이가 (\d+) cm²이고 밑변의 길이가 (\d+) cm인 (삼각형)/))) {
      var rev = /넓이가/.test(m[0]), base = rev ? Number(m[2]) : Number(m[1]), hv = rev ? 0 : Number(m[2]), isTri = m[3] === "삼각형";
      var rr = clampR(base / (hv || base * 0.7), 0.7, 2.6); w = 180; h = w / rr; if (h > 92) { h = 92; w = h * rr; }
      x = (W - w) / 2 - (isTri ? 0 : 14); y = 36 + (92 - h) / 2;
      var fx = isTri ? x + w * 0.68 : x + 28;
      pts = isTri ? [[x, y + h], [x + w, y + h], [fx, y]] : [[x, y + h], [x + w, y + h], [x + w + 28, y], [x + 28, y]];
      body += P(pts) + L([fx, y], [fx, y + h], { d: 1, c: ACC }) + rightMark(fx, y + h, 1, -1) + T(x + w / 2, y + h + 15, "밑변 " + base + " cm") + T(isTri ? (fx + x + w) / 2 + 8 : fx + 6, y + h / 2 + 4, "높이 " + (rev ? "?" : hv + " cm"), { a: "start", c: ACC, s: 11 });
      if (rev) body += T(W / 2, 22, "넓이 " + m[1] + " cm²", { s: 10, c: "#555b70" });
    } else if ((m = q.match(/두 대각선의 길이가 (\d+) cm, (\d+) cm인 마름모/))) {
      var d1 = Number(m[1]), d2 = Number(m[2]), r2 = clampR(d1 / d2, 0.5, 2.6); w = 200; h = w / r2; if (h > 104) { h = 104; w = h * r2; }
      var cx = W / 2, cy = 86;
      body += P([[cx - w / 2, cy], [cx, cy - h / 2], [cx + w / 2, cy], [cx, cy + h / 2]]) + L([cx - w / 2, cy], [cx + w / 2, cy], { d: 1, c: ACC }) + L([cx, cy - h / 2], [cx, cy + h / 2], { d: 1, c: ACC }) +
        T(cx + w / 4, cy - 5, d1 + " cm", { c: ACC, s: 11 }) + T(cx + 5, cy + h / 4 + 4, d2 + " cm", { a: "start", c: ACC, s: 11 });
    } else if ((m = q.match(/윗변 (\d+) cm, 아랫변 (\d+) cm, 높이 (\d+) cm인 사다리꼴/))) {
      var ta = Number(m[1]), tb = Number(m[2]), th = Number(m[3]), bw2 = 190, tw = bw2 * clampR(ta / tb, 0.3, 0.92); h = clampR(bw2 * th / tb, 52, 92);
      x = (W - bw2) / 2; y = 40 + (92 - h) / 2; var tx = x + (bw2 - tw) * 0.35;
      body += P([[x, y + h], [x + bw2, y + h], [tx + tw, y], [tx, y]]) + L([tx, y], [tx, y + h], { d: 1, c: ACC }) + rightMark(tx, y + h, 1, -1) + T(tx + tw / 2, y - 6, ta + " cm") + T(x + bw2 / 2, y + h + 15, tb + " cm") + T(tx + 6, y + h / 2 + 4, th + " cm", { a: "start", c: ACC, s: 11 });
    } else if ((m = q.match(/반지름이 (\d+) cm인 원 (\d+)개를 서로 맞닿게/))) {
      var nC = Number(m[2]), rc = Math.min(40, 280 / (2 * nC)), sx = (W - 2 * rc * nC) / 2;
      for (var ci = 0; ci < nC; ci++) body += '<circle cx="' + f1(sx + rc + 2 * rc * ci) + '" cy="82" r="' + f1(rc) + '" fill="' + FILL + '" stroke="' + INK + '" stroke-width="2"/>';
      body += L([sx + rc, 82], [sx + 2 * rc, 82], { c: ACC }) + T(sx + rc * 1.5, 77, m[1] + " cm", { c: ACC, s: 10 }) + L([sx, 82 + rc + 12], [sx + 2 * rc * nC, 82 + rc + 12], { w: 1.2 }) + L([sx, 82 + rc + 7], [sx, 82 + rc + 17], { w: 1.2 }) + L([sx + 2 * rc * nC, 82 + rc + 7], [sx + 2 * rc * nC, 82 + rc + 17], { w: 1.2 }) + T(W / 2, 82 + rc + 27, "?", { c: ACC });
    } else if ((q.match(/지름이 \d+ cm인/g) || []).length === 1 && (m = q.match(/(반지름|지름)이 (\d+) cm인 (원|구)의/))) {
      var ccx = W / 2, ccy = 88, R0 = 58, isR = m[1] === "반지름";
      body += '<circle cx="' + ccx + '" cy="' + ccy + '" r="' + R0 + '" fill="' + FILL + '" stroke="' + INK + '" stroke-width="2"/>' + (m[3] === "구" ? '<ellipse cx="' + ccx + '" cy="' + ccy + '" rx="' + R0 + '" ry="24" fill="none" stroke="' + INK + '" stroke-width="1.1" stroke-dasharray="4 3"/>' : "") +
        L([isR ? ccx : ccx - R0, ccy], [ccx + R0, ccy], { c: ACC, w: 2 }) + '<circle cx="' + ccx + '" cy="' + ccy + '" r="2.6" fill="' + INK + '"/>' + T(isR ? ccx + R0 / 2 : ccx + R0 / 2, ccy - 6, m[2] + " cm", { c: ACC, s: 11 }) + T(ccx, 24, m[1], { s: 10, c: "#555b70" });
    } else if ((m = q.match(/삼각형의 두 각이 (\d+)°, (\d+)°/)) || (m = q.match(/나머지 한 각이 (\d+)°예요\. 크기가 같은 두 각/)) || (m = q.match(/같은 두 각이 각각 (\d+)°예요\. 나머지 한 각/))) {
      var Aa, Bb, la, lb, lc;
      if (/두 각이 \d+°, /.test(m[0])) { Aa = Number(m[1]); Bb = Number(m[2]); la = Aa + "°"; lb = Bb + "°"; lc = "?"; }
      else if (/나머지 한 각이/.test(m[0])) { Aa = Bb = (180 - Number(m[1])) / 2; la = lb = "?"; lc = m[1] + "°"; }
      else { Aa = Bb = Number(m[1]); la = lb = m[1] + "°"; lc = "?"; }
      if (Aa + Bb >= 178 || Aa <= 0 || Bb <= 0) return null;
      var ra1 = Aa * Math.PI / 180, rb1 = Bb * Math.PI / 180, hh = 100 / (1 / Math.tan(ra1) + 1 / Math.tan(rb1));
      pts = fit([[0, 0], [100, 0], [hh / Math.tan(ra1), -hh]], 46, 40, 248, 92);
      var gcx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, gcy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
      var inward = function (p, t) { return [p[0] + (gcx - p[0]) * t, p[1] + (gcy - p[1]) * t]; };
      var narrow = pts[1][0] - pts[0][0] < 90;
      body += P(pts) + [[0, la], [1, lb], [2, lc]].map(function (e) { if (narrow && e[0] < 2) return T(pts[e[0]][0] + (e[0] ? 7 : -7), pts[e[0]][1] - 3, e[1], { s: 12, a: e[0] ? "start" : "end", c: e[1] === "?" ? ACC : INK }); var ip = inward(pts[e[0]], narrow ? 0.42 : 0.3); return T(ip[0], ip[1] + 4, e[1], { s: 12, c: e[1] === "?" ? ACC : INK }); }).join("");
    } else if ((m = q.match(/평행사변형의 한 각이 (\d+)°일 때/))) {
      var pa = Number(m[1]) * Math.PI / 180;
      pts = fit([[0, 0], [130, 0], [130 + 72 * Math.cos(pa), -72 * Math.sin(pa)], [72 * Math.cos(pa), -72 * Math.sin(pa)]], 50, 38, 240, 92);
      var pcx = (pts[0][0] + pts[2][0]) / 2, pcy = (pts[0][1] + pts[2][1]) / 2;
      body += P(pts) + T(pts[0][0] + (pcx - pts[0][0]) * 0.24, pts[0][1] + (pcy - pts[0][1]) * 0.24 + 4, m[1] + "°") + T(pts[1][0] + (pcx - pts[1][0]) * 0.24, pts[1][1] + (pcy - pts[1][1]) * 0.24 + 4, "?", { c: ACC });
    } else if ((m = q.match(/^(\d+)°는 어떤 각/))) {
      var av = Number(m[1]), ar = av * Math.PI / 180, vx = av > 90 ? 180 : 120, vy = 132, len = 120, ex = vx + len * Math.cos(ar), ey = vy - len * Math.sin(ar), arcR = 30;
      body += L([vx, vy], [vx + 140, vy], { w: 2.4 }) + L([vx, vy], [ex, ey], { w: 2.4 }) + '<path d="M' + f1(vx + arcR) + " " + vy + " A" + arcR + " " + arcR + " 0 0 0 " + f1(vx + arcR * Math.cos(ar)) + " " + f1(vy - arcR * Math.sin(ar)) + '" fill="none" stroke="' + ACC + '" stroke-width="2"/>' +
        T(vx + (av < 35 ? 100 : arcR + 20) * Math.cos(ar / 2), vy - (av < 35 ? 100 : arcR + 20) * Math.sin(ar / 2) + 4, av + "°", { c: ACC });
    } else if ((m = q.match(/길이가 같은 두 변이 각각 (\d+) cm이고 나머지 한 변이 (\d+) cm인 이등변삼각형/))) {
      var s1 = Number(m[1]), b1 = Number(m[2]); if (b1 >= 2 * s1) return null;
      var hi = Math.sqrt(s1 * s1 - b1 * b1 / 4);
      pts = fit([[0, 0], [b1, 0], [b1 / 2, -clampR(hi, b1 * 0.45, b1 * 1.6)]], 60, 34, 220, 96);
      body += P(pts) + T((pts[0][0] + pts[1][0]) / 2, pts[0][1] + 15, b1 + " cm") + T((pts[0][0] + pts[2][0]) / 2 - 6, (pts[0][1] + pts[2][1]) / 2, s1 + " cm", { a: "end" }) + T((pts[1][0] + pts[2][0]) / 2 + 6, (pts[1][1] + pts[2][1]) / 2, s1 + " cm", { a: "start" });
    } else if ((m = q.match(/세 변의 길이가 (\d+) cm, (\d+) cm, (\d+) cm인 삼각형/))) {
      var sa = Number(m[1]), sb = Number(m[2]), sc = Number(m[3]);
      if (sa + sb <= sc || sa + sc <= sb || sb + sc <= sa) return null;
      var px = (sa * sa + sc * sc - sb * sb) / (2 * sc), py = Math.sqrt(Math.max(0, sa * sa - px * px));
      pts = fit([[0, 0], [sc, 0], [px, -py]], 56, 34, 228, 96);
      body += P(pts) + T((pts[0][0] + pts[1][0]) / 2, pts[0][1] + 15, sc + " cm") + T((pts[0][0] + pts[2][0]) / 2 - 6, (pts[0][1] + pts[2][1]) / 2, sa + " cm", { a: "end" }) + T((pts[1][0] + pts[2][0]) / 2 + 6, (pts[1][1] + pts[2][1]) / 2, sb + " cm", { a: "start" });
    } else if ((m = q.match(/이웃한 두 변의 길이가 (\d+) cm, (\d+) cm인 평행사변형/))) {
      var qa = Number(m[1]), qb = Number(m[2]), sl = 64 * clampR(qb / qa, 0.55, 1.2);
      pts = fit([[0, 0], [130, 0], [130 + sl * 0.5, -sl * 0.87], [sl * 0.5, -sl * 0.87]], 56, 38, 228, 90);
      body += P(pts) + T((pts[0][0] + pts[1][0]) / 2, pts[0][1] + 15, qa + " cm") + T((pts[1][0] + pts[2][0]) / 2 + 7, (pts[1][1] + pts[2][1]) / 2 + 4, qb + " cm", { a: "start" });
    } else if ((m = q.match(/한 변의 길이가 (\d+) cm인 (마름모)/)) || (m = q.match(/한 변의 길이가 (\d+) cm인 정(삼|오|육|팔)각형/)) || (m = q.match(/모든 변의 길이의 합이 (\d+) cm인 정(삼|사|오|육|팔)각형/))) {
      var isSum = /모든 변/.test(m[0]);
      pts = m[2] === "마름모" ? [[170, 28], [252, 86], [170, 144], [88, 86]] : regular(NUM[m[2]], 170, NUM[m[2]] === 3 ? 96 : 86, NUM[m[2]] === 3 ? 62 : 56);
      var e0 = m[2] === "마름모" ? [pts[1], pts[2]] : [pts[Math.floor(pts.length / 2)], pts[Math.floor(pts.length / 2) + 1] || pts[0]];
      var bot = pts.reduce(function (acc, p, i) { var nx = pts[(i + 1) % pts.length]; return (p[1] + nx[1]) / 2 > acc.y ? { y: (p[1] + nx[1]) / 2, x: (p[0] + nx[0]) / 2 } : acc; }, { y: -1, x: 0 });
      body += P(pts) + (m[2] === "마름모" ? T((e0[0][0] + e0[1][0]) / 2 + 8, (e0[0][1] + e0[1][1]) / 2 + 12, m[1] + " cm", { a: "start" }) : T(bot.x, bot.y + 15, isSum ? "?" : m[1] + " cm", { c: isSum ? ACC : INK }));
      if (isSum) body += T(170, 20, "모든 변의 길이의 합 " + m[1] + " cm", { s: 10, c: "#555b70" });
    } else if ((m = q.match(/^(삼각형|사각형|오각형|육각형|칠각형|팔각형)의 (변|꼭짓점|대각선)/))) {
      var nn = NUM[m[1].charAt(0)];
      pts = nn === 3 ? [[96, 138], [252, 138], [196, 36]] : (nn === 4 ? [[92, 136], [250, 138], [228, 46], [122, 38]] : regular(nn, 170, 88, 58));
      body += P(pts);
      if (m[2] === "꼭짓점") body += pts.map(function (p) { return '<circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="3.4" fill="' + ACC + '"/>'; }).join("");
    } else if ((m = q.match(/^(삼|사|오|육|팔)각(기둥|뿔)의 (면|모서리|꼭짓점)/))) {
      var pn = NUM[m[1]], isPr = m[2] === "기둥", pcx2 = 170, rx = 66, ry = 19, topY = isPr ? 46 : 0, botY = 128, off2 = Math.PI / 2 + Math.PI / pn + 0.22, ang = [], bp = [];
      for (var pi2 = 0; pi2 < pn; pi2++) { var th2 = off2 + 2 * Math.PI * pi2 / pn; ang.push(th2); bp.push([pcx2 + rx * Math.cos(th2), botY + ry * Math.sin(th2)]); }
      var xsb = bp.map(function (p) { return p[0]; }), iMin = xsb.indexOf(Math.min.apply(null, xsb)), iMax = xsb.indexOf(Math.max.apply(null, xsb));
      var hid = ang.map(function (t, i) { return Math.sin(t) < -0.02 && i !== iMin && i !== iMax; });
      var backish = ang.map(function (t, i) { return Math.sin(t) < -0.02 || ((i === iMin || i === iMax) && Math.sin(t) < 0.02); });
      if (isPr) { var tp = bp.map(function (p) { return [p[0], p[1] - (botY - topY)]; }); body += P(tp, { f: "#eef7ff" }); for (var e1 = 0; e1 < pn; e1++) body += L(tp[e1], bp[e1], { d: hid[e1], w: hid[e1] ? 1.2 : 2 }); }
      else { var apex = [pcx2, 30]; for (var e2 = 0; e2 < pn; e2++) body += L(apex, bp[e2], { d: hid[e2], w: hid[e2] ? 1.2 : 2 }); }
      for (var e3 = 0; e3 < pn; e3++) { var n3 = (e3 + 1) % pn, hd = (hid[e3] || hid[n3]) || (backish[e3] && backish[n3]); body += L(bp[e3], bp[n3], { d: hd, w: hd ? 1.2 : 2 }); }
    } else if ((m = q.match(/위에서 본 모양의 각 자리에 쓴 수가 ([\d, ]+)/))) {
      var hs = m[1].split(",").map(function (v) { return Number(v.trim()); }).filter(function (v) { return v > 0; });
      if (hs.length < 2 || hs.length > 7) return null;
      var cs = Math.min(44, 280 / hs.length), sx0 = (W - cs * hs.length) / 2;
      body += T(W / 2, 40, "위에서 본 모양", { s: 11, c: "#555b70" });
      hs.forEach(function (v, i) { body += '<rect x="' + f1(sx0 + cs * i) + '" y="60" width="' + f1(cs) + '" height="' + f1(cs) + '" fill="' + FILL + '" stroke="' + INK + '" stroke-width="2"/>' + T(sx0 + cs * (i + 0.5), 60 + cs / 2 + 6, String(v), { s: 17 }); });
    } else {
      return null;
    }
    return {
      svg: '<svg viewBox="0 0 ' + W + " " + H + '" xmlns="http://www.w3.org/2000/svg" role="img" font-family="inherit" font-weight="700"><rect x="0" y="0" width="' + W + '" height="' + H + '" rx="10" fill="#ffffff" stroke="' + INK + '" stroke-width="2"/>' + body + "</svg>",
      text: questionText
    };
  }

  // ---------------- 2학년 표와 ○ 그래프, 3학년 그림그래프 ----------------
  // 문제 첫 줄들에 적힌 자료를 표·그래프 그림으로 바꾸고, 글에는 물음만 남긴다. 그릴 수 없으면 null.
  function buildAutoPicto(quizObj, questionText) {
    if (!isMathQuiz(quizObj) || quizObj.svg || (quizObj.unit !== "md5" && quizObj.unit !== "mf6")) return null;
    var lines = String(questionText || "").split("\n"), W = 340, H = 168, INK = "#232538", esc = escapeHtmlText, body = "";
    var head = lines[0].match(/^\[(.+?)\] (.+)$/);
    if (!head || lines.length < 2) return null;
    var parseRows = function (t) { var rs = t.split(", ").map(function (x) { var r = x.match(/^(.*?) ?(\d+)(\D*)$/); return r && r[1] ? { name: r[1], v: Number(r[2]), u: r[3].trim() } : null; }); return rs.length >= 1 && rs.every(Boolean) ? rs : null; };
    var T = function (x, y, t, s, a, c) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (a || "middle") + '" font-size="' + (s || 12) + '" fill="' + (c || INK) + '">' + esc(t) + "</text>"; };
    var rows, rest;
    if (quizObj.unit === "md5") {
      rows = parseRows(head[2]); rest = lines.slice(1).join("\n");
      if (!rows || rows.length < 2 || rows.length > 5 || rows.some(function (r) { return r.v > 10 || r.v < 0; })) return null;
      var unit = rows[0].u, n = rows.length;
      if (/가장 (많은|적은)/.test(rest)) {
        // ○를 아래에서부터 쌓아 올린 그래프
        var maxV = Math.max(5, Math.max.apply(null, rows.map(function (r) { return r.v; }))), x0 = 46, y0 = 138, top = 26, rh = (y0 - top) / maxV, cw = (W - x0 - 16) / n, rr = Math.min(6, rh / 2 - 0.8);
        body += T(W / 2, 17, head[1]);
        for (var g = 0; g <= maxV; g++) { var gy = y0 - rh * g; body += '<line x1="' + x0 + '" y1="' + gy.toFixed(1) + '" x2="' + (W - 16) + '" y2="' + gy.toFixed(1) + '" stroke="' + (g === 0 ? INK : "#dfe3ee") + '" stroke-width="' + (g === 0 ? 1.5 : 1) + '"/>'; if (g > 0) body += T(x0 - 5, gy + rh / 2 + 3.5, String(g), 9, "end", "#555b70"); }
        for (var c = 0; c <= n; c++) body += '<line x1="' + (x0 + cw * c).toFixed(1) + '" y1="' + top + '" x2="' + (x0 + cw * c).toFixed(1) + '" y2="' + y0 + '" stroke="' + (c === 0 ? INK : "#dfe3ee") + '" stroke-width="' + (c === 0 ? 1.5 : 1) + '"/>';
        body += T(x0 - 5, top - 3, "(" + unit + ")", 8, "end", "#555b70");
        rows.forEach(function (r, i) {
          var cx = x0 + cw * (i + 0.5);
          for (var k = 0; k < r.v; k++) body += '<circle cx="' + cx.toFixed(1) + '" cy="' + (y0 - rh * (k + 0.5)).toFixed(1) + '" r="' + rr.toFixed(1) + '" fill="#ffd9a8" stroke="#e8590c" stroke-width="1.6"/>';
          body += T(cx, y0 + 15, r.name, r.name.length > 4 ? 10 : 12);
        });
      } else {
        // 표
        var tx = 14, tw = W - 28, hw = 58, cw2 = (tw - hw) / n, ty = 52, th = 34;
        body += T(W / 2, 32, head[1], 13);
        body += '<rect x="' + tx + '" y="' + ty + '" width="' + tw + '" height="' + th + '" fill="#e7f1ff"/><rect x="' + tx + '" y="' + ty + '" width="' + tw + '" height="' + (th * 2) + '" fill="none" stroke="' + INK + '" stroke-width="2"/><line x1="' + tx + '" y1="' + (ty + th) + '" x2="' + (tx + tw) + '" y2="' + (ty + th) + '" stroke="' + INK + '" stroke-width="1.5"/>';
        body += T(tx + hw / 2, ty + th / 2 + 4, "종류", 11) + T(tx + hw / 2, ty + th * 1.5 + 4, "수(" + unit + ")", 11);
        rows.forEach(function (r, i) {
          var lx = tx + hw + cw2 * i;
          body += '<line x1="' + lx.toFixed(1) + '" y1="' + ty + '" x2="' + lx.toFixed(1) + '" y2="' + (ty + th * 2) + '" stroke="' + INK + '" stroke-width="1.5"/>' + T(lx + cw2 / 2, ty + th / 2 + 4, r.name, r.name.length > 4 ? 10 : 12) + T(lx + cw2 / 2, ty + th * 1.5 + 6, String(r.v), 16);
        });
      }
    } else {
      // 그림그래프: ◎ = 10, ○ = 1
      var lg = head[2].match(/^◎ = (\d+)(\D+), ○ = (\d+)/);
      if (!lg || Number(lg[1]) !== 10 || Number(lg[3]) !== 1) return null;
      var dataLines = lines.slice(1, -1); rest = lines[lines.length - 1];
      if (!dataLines.length) return null;
      rows = [];
      if (/◎|○/.test(dataLines[0])) {
        for (var d = 0; d < dataLines.length; d++) { var dm = dataLines[d].match(/^(.+?): ([◎○]+)$/); if (!dm) return null; rows.push({ name: dm[1], big: dm[2].split("◎").length - 1, small: dm[2].split("○").length - 1 }); }
      } else {
        var pr = dataLines.length === 1 ? parseRows(dataLines[0]) : null;
        if (!pr) return null;
        rows = pr.map(function (r) { return { name: r.name, big: Math.floor(r.v / 10), small: r.v % 10 }; });
      }
      if (rows.length > 4 || rows.some(function (r) { return r.big > 9 || r.small > 9; })) return null;
      var nameW = 76, gx = 12, gw = W - 24, gy0 = 26, legH = 20, rh2 = Math.min(30, (H - gy0 - legH - 8) / rows.length), gh = rh2 * rows.length, oy = gy0 + (H - gy0 - legH - 8 - gh) / 2;
      var BIG = function (x, y) { return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="7.5" fill="#ffd9a8" stroke="#e8590c" stroke-width="1.6"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.6" fill="none" stroke="#e8590c" stroke-width="1.4"/>'; };
      var SML = function (x, y) { return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4.4" fill="#ffffff" stroke="#e8590c" stroke-width="1.5"/>'; };
      body += T(W / 2, 17, head[1]);
      body += '<rect x="' + gx + '" y="' + oy.toFixed(1) + '" width="' + nameW + '" height="' + gh.toFixed(1) + '" fill="#e7f1ff"/><rect x="' + gx + '" y="' + oy.toFixed(1) + '" width="' + gw + '" height="' + gh.toFixed(1) + '" fill="none" stroke="' + INK + '" stroke-width="2"/><line x1="' + (gx + nameW) + '" y1="' + oy.toFixed(1) + '" x2="' + (gx + nameW) + '" y2="' + (oy + gh).toFixed(1) + '" stroke="' + INK + '" stroke-width="1.5"/>';
      rows.forEach(function (r, i) {
        var cy = oy + rh2 * (i + 0.5), sx = gx + nameW + 14;
        if (i > 0) body += '<line x1="' + gx + '" y1="' + (oy + rh2 * i).toFixed(1) + '" x2="' + (gx + gw) + '" y2="' + (oy + rh2 * i).toFixed(1) + '" stroke="' + INK + '" stroke-width="1.2"/>';
        body += T(gx + nameW / 2, cy + 4, r.name, r.name.length > 5 ? 10 : 12);
        for (var b = 0; b < r.big; b++) { body += BIG(sx, cy); sx += 18; }
        if (r.big && r.small) sx += 2;
        for (var s2 = 0; s2 < r.small; s2++) { body += SML(sx - 3, cy); sx += 11.5; }
      });
      var ly = H - 13, lx0 = W / 2 - 78;
      body += BIG(lx0, ly - 4) + T(lx0 + 12, ly, "= 10" + lg[2], 11, "start") + SML(lx0 + 92, ly - 4) + T(lx0 + 101, ly, "= 1" + lg[2], 11, "start");
    }
    return {
      svg: '<svg viewBox="0 0 ' + W + " " + H + '" xmlns="http://www.w3.org/2000/svg" role="img" font-family="inherit" font-weight="700"><rect x="0" y="0" width="' + W + '" height="' + H + '" rx="10" fill="#ffffff" stroke="' + INK + '" stroke-width="2"/>' + body + "</svg>",
      text: rest
    };
  }

  // 평면도형의 이동: 보기의 글자 화살표(↑ → ↓ ←)를 문제 그림과 같은 모양의 화살표 그림으로 바꾼다
  function moveChoiceSvg(quizObj, choice) {
    var deg = { "↑": 0, "→": 90, "↓": 180, "←": 270 }[String(choice)];
    if (!quizObj || quizObj.unit !== "mg4" || !isMathQuiz(quizObj) || deg === undefined) return null;
    return '<svg class="move-choice-svg" viewBox="-36 -36 72 72" role="img" aria-label="' + escapeHtmlText(choice) + '"><rect x="-34" y="-34" width="68" height="68" rx="6" fill="#fbfcff" stroke="#c9cfdd" stroke-width="2"/>' +
      '<polygon transform="rotate(' + deg + ')" points="0,-27 20,-4 8,-4 8,25 -8,25 -8,-4 -20,-4" fill="#8ec5ff" stroke="#232538" stroke-width="3" stroke-linejoin="round"/></svg>';
  }

  // ---------------- 4학년 평면도형의 이동 (밀기·뒤집기·돌리기) ----------------
  // 처음 모양, 움직이는 방법, 결과 자리("?")를 그림으로 보여 준다. 그릴 수 없으면 null.
  function buildAutoMove(quizObj, questionText) {
    if (!isMathQuiz(quizObj) || quizObj.svg || quizObj.unit !== "mg4") return null;
    var q = String(questionText || ""), W = 340, H = 168, INK = "#232538", FILL = "#8ec5ff", ACC = "#e8590c", GRID = "#dfe3ee", m, body = "";
    var f1 = function (v) { return (Math.round(v * 10) / 10).toString(); };
    var T = function (x, y, t, s, c, a) { return '<text x="' + f1(x) + '" y="' + f1(y) + '" text-anchor="' + (a || "middle") + '" font-size="' + (s || 12) + '" fill="' + (c || INK) + '">' + escapeHtmlText(t) + "</text>"; };
    var poly = function (pts, fill, extra) { return '<polygon points="' + pts.map(function (p) { return f1(p[0]) + "," + f1(p[1]); }).join(" ") + '" fill="' + (fill || FILL) + '" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"' + (extra || "") + "/>"; };
    // 모눈 상자 (가로 cols칸, 세로 rows칸)
    var box = function (x, y, cols, rows, cell) {
      var s = '<rect x="' + x + '" y="' + y + '" width="' + cols * cell + '" height="' + rows * cell + '" fill="#fbfcff" stroke="' + INK + '" stroke-width="1.5"/>';
      for (var i = 1; i < cols; i++) s += '<line x1="' + (x + i * cell) + '" y1="' + y + '" x2="' + (x + i * cell) + '" y2="' + (y + rows * cell) + '" stroke="' + GRID + '" stroke-width="1"/>';
      for (var j = 1; j < rows; j++) s += '<line x1="' + x + '" y1="' + (y + j * cell) + '" x2="' + (x + cols * cell) + '" y2="' + (y + j * cell) + '" stroke="' + GRID + '" stroke-width="1"/>';
      return s;
    };
    var DIRS = { "↑": 0, "→": 90, "↓": 180, "←": 270 };
    var arrowShape = function (cx, cy, deg) {
      var base = [[0, -30], [22, -4], [9, -4], [9, 28], [-9, 28], [-9, -4], [-22, -4]], r = deg * Math.PI / 180;
      return poly(base.map(function (p) { return [cx + p[0] * Math.cos(r) - p[1] * Math.sin(r), cy + p[0] * Math.sin(r) + p[1] * Math.cos(r)]; }));
    };
    var head = function (x, y, ang) { var r = ang * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return '<polygon points="' + [[9, 0], [-4, -6], [-4, 6]].map(function (p) { return f1(x + p[0] * c - p[1] * s) + "," + f1(y + p[0] * s + p[1] * c); }).join(" ") + '" fill="' + ACC + '"/>'; };
    // 돌리기 표시: 둥근 화살표
    var turnMark = function (cx, cy, clockwise, label) {
      var r = 20, a0 = 150 * Math.PI / 180, a1 = 390 * Math.PI / 180, sx, sy, ex, ey, s;
      if (clockwise) { sx = cx + r * Math.cos(a0); sy = cy + r * Math.sin(a0); ex = cx + r * Math.cos(a1); ey = cy + r * Math.sin(a1); s = '<path d="M' + f1(sx) + " " + f1(sy) + " A" + r + " " + r + " 0 1 1 " + f1(ex) + " " + f1(ey) + '" fill="none" stroke="' + ACC + '" stroke-width="3" stroke-linecap="round"/>' + head(ex - 1, ey + 3, 118); }
      else { sx = cx + r * Math.cos(a1); sy = cy + r * Math.sin(a1); ex = cx + r * Math.cos(a0); ey = cy + r * Math.sin(a0); s = '<path d="M' + f1(sx) + " " + f1(sy) + " A" + r + " " + r + " 0 1 0 " + f1(ex) + " " + f1(ey) + '" fill="none" stroke="' + ACC + '" stroke-width="3" stroke-linecap="round"/>' + head(ex + 1, ey + 3, 62); }
      return s + T(cx, cy + 46, label[0], 11, ACC) + T(cx, cy + 60, label[1], 11, ACC);
    };
    // 뒤집기 표시: 곧은 화살표
    var flipMark = function (cx, cy, dir, label) {
      var v = { "오른쪽": [1, 0, 0], "왼쪽": [-1, 0, 180], "위쪽": [0, -1, 270], "아래쪽": [0, 1, 90] }[dir], L = 20;
      return '<line x1="' + f1(cx - v[0] * L) + '" y1="' + f1(cy - v[1] * L) + '" x2="' + f1(cx + v[0] * (L - 6)) + '" y2="' + f1(cy + v[1] * (L - 6)) + '" stroke="' + ACC + '" stroke-width="3.4" stroke-linecap="round"/>' + head(cx + v[0] * L, cy + v[1] * L, v[2]) + T(cx, cy + 46, label[0], 11, ACC) + T(cx, cy + 60, label[1], 11, ACC);
    };
    var LX = 18, RX = 232, BY = 34, CELL = 30, MX = 170, MY = 70;
    var frame = function (leftInner, mark) {
      return T(LX + 45, 24, "처음 모양", 11, "#555b70") + T(RX + 45, 24, "움직인 모양", 11, "#555b70") + box(LX, BY, 3, 3, CELL) + box(RX, BY, 3, 3, CELL) + leftInner + mark + T(RX + 45, BY + 58, "?", 34, ACC);
    };
    // 한쪽에 깃발이 달린 모양 (좌우·위아래가 모두 다른 도형)
    var flagPts = function (cx, cy, fx, fy) { return [[-18, -30], [18, -30], [18, -10], [-4, -10], [-4, 30], [-18, 30]].map(function (p) { return [cx + p[0] * fx, cy + p[1] * fy]; }); };

    if ((m = q.match(/^화살표 ([↑→↓←])를 시계 (반대 )?방향으로 (90|180|270|360)°만큼 돌리면/))) {
      body = frame(arrowShape(LX + 45, BY + 45, DIRS[m[1]]), turnMark(MX, MY, !m[2], [m[2] ? "시계 반대 방향" : "시계 방향", m[3] + "° 돌리기"]));
    } else if ((m = q.match(/^화살표 ([↑→↓←])를 (오른쪽|왼쪽|위쪽|아래쪽)으로 뒤집으면/))) {
      body = frame(arrowShape(LX + 45, BY + 45, DIRS[m[1]]), flipMark(MX, MY, m[2], [m[2] + "으로", "뒤집기"]));
    } else if (/^숫자 6을 시계 방향으로 180°만큼 돌리면/.test(q)) {
      body = frame(T(LX + 45, BY + 68, "6", 64), turnMark(MX, MY, true, ["시계 방향", "180° 돌리기"]));
    } else if ((m = q.match(/^도형을 (오른쪽|위쪽)으로 뒤집으면 어떻게 될까요/))) {
      var right = m[1] === "오른쪽";
      body = T(LX + 45, 24, "처음 모양", 11, "#555b70") + T(RX + 45, 24, "뒤집은 모양", 11, "#555b70") + box(LX, BY, 3, 3, CELL) + box(RX, BY, 3, 3, CELL) + poly(flagPts(LX + 45, BY + 45, 1, 1)) + poly(flagPts(RX + 45, BY + 45, right ? -1 : 1, right ? 1 : -1), "#ffd9a8") + flipMark(MX, MY, m[1], [m[1] + "으로", "뒤집기"]);
    } else if ((m = q.match(/^도형을 위쪽으로 (\d+) cm, 오른쪽으로 (\d+) cm 밀었어요/))) {
      var up = Number(m[1]), rt = Number(m[2]), c2 = 13, cols = 20, rows = 10, gx = (W - cols * c2) / 2, gy = 26;
      if (up > 7 || rt > 14 || up < 1 || rt < 1) return null;
      var ox = gx + c2 * 2, oy = gy + c2 * (rows - 1), sh = function (dx, dy) { return [[0, 0], [2, 0], [2, -1], [1, -1], [1, -2], [0, -2]].map(function (p) { return [ox + (p[0] + dx) * c2, oy + (p[1] - dy) * c2]; }); };
      body = T(W / 2, 18, "모눈 한 칸은 1 cm", 10, "#555b70") + box(gx, gy, cols, rows, c2) + poly(sh(0, 0), "#e3e7f0", ' stroke-dasharray="4 3"') + poly(sh(rt, up), FILL);
      var ax = ox, ay0 = oy, ay1 = ay0 - up * c2;
      body += '<path d="M' + f1(ax) + " " + f1(ay0) + " L" + f1(ax) + " " + f1(ay1) + " L" + f1(ax + rt * c2 - 8) + " " + f1(ay1) + '" fill="none" stroke="' + ACC + '" stroke-width="2.4" stroke-dasharray="5 3"/>' + head(ax + rt * c2 - 6, ay1, 0);
      body += '<circle cx="' + f1(ax) + '" cy="' + f1(ay0) + '" r="3" fill="' + ACC + '"/>' + T(ax + 6, (ay0 + ay1) / 2 + 2, "위로 " + up + " cm", 10, ACC, "start") + T(gx + cols * c2 - 6, gy + rows * c2 - 8, "오른쪽으로 " + rt + " cm", 10, ACC, "end");
    } else {
      return null;
    }
    return {
      svg: '<svg viewBox="0 0 ' + W + " " + H + '" xmlns="http://www.w3.org/2000/svg" role="img" font-family="inherit" font-weight="700"><rect x="0" y="0" width="' + W + '" height="' + H + '" rx="10" fill="#ffffff" stroke="' + INK + '" stroke-width="2"/>' + body + "</svg>",
      text: questionText
    };
  }

  function buildAutoChart(quizObj, questionText) {
    if (!isMathQuiz(quizObj) || quizObj.svg) return null;
    var kind = AUTO_CHART_UNITS[quizObj.unit];
    if (!kind) return null;
    var lines = String(questionText || "").split("\n");
    var m = lines[0].match(/^\[(.+?)\] (.+)$/);
    if (!m || lines.length < 2) return null;
    var rows = m[2].split(", ").map(function (x) { var r = x.match(/^(.*?) ?(\d+)(\D*)$/); return r ? { name: r[1], v: Number(r[2]), u: r[3] } : null; });
    if (rows.length < 2 || rows.some(function (r) { return !r || !r.name; })) return null;
    var W = 340, H = 168, COL = ["#4da3ff", "#ff9248", "#46c37b", "#b47cff", "#f06595", "#20a39e"];
    var esc = escapeHtmlText, unit = rows[0].u.trim(), n = rows.length, maxV = Math.max.apply(null, rows.map(function (r) { return r.v; }));
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" xmlns="http://www.w3.org/2000/svg" role="img" font-family="inherit" font-weight="700">' +
      '<rect x="0" y="0" width="' + W + '" height="' + H + '" rx="10" fill="#ffffff" stroke="#232538" stroke-width="2"/>' +
      '<text x="' + (W / 2) + '" y="17" text-anchor="middle" font-size="12" fill="#232538">' + esc(m[1]) + (kind !== "band" && unit ? " (" + esc(unit) + ")" : "") + "</text>";
    if (kind === "band") {
      var total = rows.reduce(function (a, r) { return a + r.v; }, 0), x = 16, bw = W - 32;
      if (total !== 100) return null;
      rows.forEach(function (r, i) {
        var w = bw * r.v / 100;
        s += '<rect x="' + x.toFixed(1) + '" y="34" width="' + w.toFixed(1) + '" height="44" fill="' + COL[i % COL.length] + '" stroke="#232538" stroke-width="1.5"/>' +
          '<text x="' + (x + w / 2).toFixed(1) + '" y="61" text-anchor="middle" font-size="12" fill="#ffffff">' + r.v + "%</text>";
        x += w;
      });
      for (var t = 0; t <= 10; t++) { var tx = 16 + bw * t / 10; s += '<line x1="' + tx.toFixed(1) + '" y1="78" x2="' + tx.toFixed(1) + '" y2="' + (t % 5 === 0 ? 85 : 82) + '" stroke="#232538" stroke-width="1"/>'; if (t % 5 === 0) s += '<text x="' + tx.toFixed(1) + '" y="96" text-anchor="middle" font-size="9" fill="#555b70">' + (t * 10) + "</text>"; }
      rows.forEach(function (r, i) {
        var lx = 22 + (i % 2) * (W / 2 - 10), ly = 116 + Math.floor(i / 2) * 20;
        s += '<rect x="' + lx + '" y="' + (ly - 10) + '" width="12" height="12" rx="2" fill="' + COL[i % COL.length] + '" stroke="#232538" stroke-width="1"/>' +
          '<text x="' + (lx + 18) + '" y="' + ly + '" font-size="12" fill="#232538">' + esc(r.name) + "</text>";
      });
    } else {
      var x0 = 30, y0 = 132, top = 30, ph = y0 - top, pw = W - x0 - 14, step = pw / n;
      // 눈금 네 칸이 딱 떨어지는 수가 되도록 한 칸의 크기를 고른다
      var STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500], base = 0, stepV = 1, minV = Math.min.apply(null, rows.map(function (r) { return r.v; }));
      for (var si = 0; si < STEPS.length; si++) {
        stepV = STEPS[si];
        base = kind === "line" ? Math.max(0, Math.floor(minV / stepV) * stepV - stepV) : 0;
        if (base + stepV * 4 >= maxV) break;
      }
      var niceMax = base + stepV * 4;
      for (var g = 0; g <= 4; g++) { var gy = y0 - ph * g / 4, gv = base + (niceMax - base) * g / 4; s += '<line x1="' + x0 + '" y1="' + gy.toFixed(1) + '" x2="' + (W - 14) + '" y2="' + gy.toFixed(1) + '" stroke="' + (g === 0 ? "#232538" : "#dfe3ee") + '" stroke-width="' + (g === 0 ? 1.5 : 1) + '"/>' + '<text x="' + (x0 - 4) + '" y="' + (gy + 3).toFixed(1) + '" text-anchor="end" font-size="9" fill="#555b70">' + (Math.round(gv * 10) / 10) + "</text>"; }
      s += '<line x1="' + x0 + '" y1="' + top + '" x2="' + x0 + '" y2="' + y0 + '" stroke="#232538" stroke-width="1.5"/>';
      var pts = [];
      rows.forEach(function (r, i) {
        var cx = x0 + step * (i + 0.5), yy = y0 - ph * (r.v - base) / (niceMax - base);
        if (kind === "bar") { var bwid = Math.min(34, step * 0.56); s += '<rect x="' + (cx - bwid / 2).toFixed(1) + '" y="' + yy.toFixed(1) + '" width="' + bwid.toFixed(1) + '" height="' + (y0 - yy).toFixed(1) + '" fill="' + COL[i % COL.length] + '" stroke="#232538" stroke-width="1.5"/>'; }
        pts.push(cx.toFixed(1) + "," + yy.toFixed(1));
        s += '<text x="' + cx.toFixed(1) + '" y="' + (yy - 5).toFixed(1) + '" text-anchor="middle" font-size="11" fill="#232538">' + r.v + "</text>" +
          '<text x="' + cx.toFixed(1) + '" y="' + (y0 + 14) + '" text-anchor="middle" font-size="' + (r.name.length > 5 ? 9 : 11) + '" fill="#232538">' + esc(r.name) + "</text>";
      });
      if (kind === "line") {
        s += '<polyline points="' + pts.join(" ") + '" fill="none" stroke="#ff7043" stroke-width="2.5" stroke-linejoin="round"/>';
        pts.forEach(function (pt) { var c = pt.split(","); s += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="3.6" fill="#ffffff" stroke="#ff7043" stroke-width="2.2"/>'; });
        if (base > 0) s += '<path d="M' + (x0 - 5) + " " + (y0 - 6) + " q3 -3 5 0 t5 0" + '" fill="none" stroke="#232538" stroke-width="1.2"/>';
      }
    }
    return { svg: s + "</svg>", text: lines.slice(1).join("\n") };
  }

  function renderQuestionAndChoices(catMeta, questionText, choices, disabledIndices, feedbackMsg, quizObj) {
    var autoChart = buildAutoChart(quizObj, questionText) || buildAutoPicto(quizObj, questionText) || buildAutoMove(quizObj, questionText) || buildAutoShape(quizObj, questionText);
    if (autoChart) questionText = autoChart.text;
    var catTag = document.getElementById("question-category-tag");
    var tierSuffix = (quizObj && quizObj.tier) ? (" · T" + quizObj.tier) : "";
    catTag.textContent = catMeta.emoji + " " + catMeta.name + tierSuffix;
    catTag.style.background = catMeta.color;

    var synTag = document.getElementById("question-synergy-tag");
    if (quizObj && quizObj.isSynergy && quizObj.pokeType) {
      synTag.classList.remove("hidden");
      synTag.textContent = "⚡ " + quizObj.pokeType + " 상성 1.5배 · " + (quizObj.synergyMove || "효과 발군!");
    } else if (quizObj && quizObj.isReviewItem) {
      synTag.classList.remove("hidden");
      synTag.textContent = "🌈 " + (quizObj.reviewStage || 1) + "단계 복습";
    } else {
      synTag.classList.add("hidden");
    }

    var speakBtn = document.getElementById("btn-speak-question");
    var showSpeak = false;
    if (quizObj) {
      if (state.voiceMode === "touch" || state.voiceMode === "auto") {
        showSpeak = true;
        speakBtn.textContent = quizObj.ttsEn ? "🔊 발음·문제 듣기" : "🔊 문제 읽어 주기";
      } else if (quizObj.ttsEn) {
        showSpeak = true;
        speakBtn.textContent = "🔊 영어 발음 듣기";
      }
    }
    speakBtn.classList.toggle("hidden", !showSpeak);

    var svgStage = document.getElementById("question-svg-stage");
    var qBoxEl = document.querySelector("#battle-quiz-panel .question-box");
    svgStage.classList.toggle("auto-chart", !!autoChart || !!(quizObj && quizObj.svg && quizObj.svgLarge));   // 칸을 세어야 하는 그림은 크게
    if (quizObj && (quizObj.svg || autoChart)) {
      svgStage.innerHTML = autoChart ? autoChart.svg : quizObj.svg;
      svgStage.classList.remove("hidden");
      if (qBoxEl) qBoxEl.classList.add("has-svg");
    } else {
      svgStage.innerHTML = "";
      svgStage.classList.add("hidden");
      if (qBoxEl) qBoxEl.classList.remove("has-svg");
    }

    var qTextEl = document.getElementById("question-text");
    var qMathHtml = isMathQuiz(quizObj) ? formatMathHtml(questionText) : null;
    if (qMathHtml) qTextEl.innerHTML = qMathHtml; else qTextEl.textContent = questionText;
    // 첫 줄이 그림만 있는 문제(세어 보기 등)는 그 줄을 크게 보여 준다
    var qFirstLine = String(questionText || "").split("\n")[0];
    qTextEl.classList.toggle("has-picture-line", String(questionText || "").indexOf("\n") > 0 && !/[0-9A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ]/.test(qFirstLine));
    document.getElementById("battle-feedback").textContent = feedbackMsg || "";

    var battleScreenEl = document.getElementById("screen-battle");
    var escapeTraceBtn = document.getElementById("btn-trace-exit-battle");
    var grid = document.getElementById("choices-grid");
    var interZone = document.getElementById("interactive-input-zone");
    var mode = (quizObj && quizObj.inputType) ? quizObj.inputType : "choice";

    var isTrace = mode === "hanja_trace";
    if (battleScreenEl) battleScreenEl.classList.toggle("hanja-trace-mode", isTrace);
    if (escapeTraceBtn) escapeTraceBtn.classList.toggle("hidden", !isTrace);
    updateTopBar();

    if (mode === "numpad") {
      grid.classList.add("hidden");
      interZone.classList.remove("hidden");
      renderNumpadInput(quizObj);
      return;
    }
    if (mode === "hangul_assemble") {
      grid.classList.add("hidden");
      interZone.classList.remove("hidden");
      renderHangulAssembleInput(quizObj);
      return;
    }
    if (mode === "hanja_trace") {
      grid.classList.add("hidden");
      interZone.classList.remove("hidden");
      renderHanjaTraceDojo(quizObj);
      return;
    }

    interZone.classList.add("hidden");
    interZone.innerHTML = "";
    grid.classList.remove("hidden");

    var html = "";
    for (var i = 0; i < choices.length; i++) {
      var isDis = disabledIndices.indexOf(i) !== -1;
      html +=
        '<button type="button" class="choice-btn' + (isDis ? " choice-wrong-disabled" : "") + '" ' +
        'data-idx="' + i + '"' + (isDis ? " disabled" : "") + ">" +
        '<span class="choice-num">' + (i + 1) + "</span>" +
        '<span class="choice-label"></span>' +
        "</button>";
    }
    grid.innerHTML = html;

    var btns = grid.querySelectorAll(".choice-btn");
    for (var b = 0; b < btns.length; b++) {
      var cMathHtml = isMathQuiz(quizObj) ? formatMathHtml(choices[b]) : null;
      var cMoveSvg = moveChoiceSvg(quizObj, choices[b]);
      if (cMoveSvg) btns[b].querySelector(".choice-label").innerHTML = cMoveSvg; else if (cMathHtml) btns[b].querySelector(".choice-label").innerHTML = cMathHtml; else btns[b].querySelector(".choice-label").textContent = choices[b];
      // 글자 없이 그림만 있는 보기는 크게 보여 준다
      btns[b].classList.toggle("picture-choice", !/[0-9A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ]/.test(String(choices[b])));
      btns[b].addEventListener("click", function () {
        handleChoiceSelect(Number(this.getAttribute("data-idx")));
      });
    }
  }
  // 다른 파일에서 쓰는 이름
  G.renderQuestionAndChoices = renderQuestionAndChoices;
})();
