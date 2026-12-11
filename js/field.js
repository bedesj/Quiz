// 포켓몬 퀴즈 대모험 - 지역 고르기, 필드(볼 줍기)
(function () {
  var G = window.PokeQuizInternal;
  // 다른 파일에서 만든 값
  var REGION_BG_IMAGES = G.REGION_BG_IMAGES;
  var field = G.field;
  var state = G.state;
  // 다른 파일의 함수 부르기
  function enterBattle() { return G.enterBattle.apply(this, arguments); }
  function getActiveReviewEntries() { return G.getActiveReviewEntries.apply(this, arguments); }
  function isCaught() { return G.isCaught.apply(this, arguments); }
  function renderTypeBadgesHtml() { return G.renderTypeBadgesHtml.apply(this, arguments); }
  function showScreen() { return G.showScreen.apply(this, arguments); }

  // ---------------- 4. 지역 선택 & 5. 필드 화면 ----------------
  function renderRegionScreen() {
    var container = document.getElementById("region-grid");
    var keys = ["forest", "city", "desert", "sea"];
    var html = "";
    for (var i = 0; i < keys.length; i++) {
      var rk = keys[i];
      var reg = window.POKEMON_REGIONS[rk];
      var list = window.POKEMON_DATA.filter(function (p) { return p.region === rk; });
      var caughtInRegion = list.filter(function (p) { return isCaught(p.id); }).length;

      var rBgMap = (window.THEME_ASSETS && window.THEME_ASSETS.regionBgs) || {};
      var cardBgStyle = rBgMap[rk] ? ("background-image:url(" + rBgMap[rk] + ");background-size:cover;background-position:center;") : ("background:" + reg.bgGradient + ";");
      html +=
        '<button type="button" class="region-card" data-region="' + rk + '" style="' + cardBgStyle + '">' +
        '<div class="region-card-top">' +
        '<span class="region-emoji">' + reg.emoji + "</span>" +
        '<span class="region-count-pill">잡은 수 ' + caughtInRegion + " / " + list.length + "</span>" +
        "</div>" +
        "<div>" +
        '<div class="region-name">' + reg.name + "</div>" +
        '<div class="region-desc">' + reg.subtitle + "</div>" +
        '<div class="region-type-row">' + renderTypeBadgesHtml(reg.badgeTypes) + "</div>" +
        "</div>" +
        "</button>";
    }
    container.innerHTML = html;

    var cards = container.querySelectorAll(".region-card");
    for (var c = 0; c < cards.length; c++) {
      cards[c].addEventListener("click", function () {
        var chosen = this.getAttribute("data-region");
        window.SoundFX.click();
        state.regionId = chosen;
        showScreen("field");
      });
    }
  }

  function resizeFieldCanvas() {
    if (!field.canvas) return;
    var rect = field.canvas.parentElement.getBoundingClientRect();
    var w = Math.max(320, Math.floor(rect.width));
    var h = Math.max(220, Math.floor(rect.height));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    field.width = w;
    field.height = h;
    field.dpr = dpr;
    field.canvas.width = w * dpr;
    field.canvas.height = h * dpr;
    field.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    field.player.x = Math.max(40, Math.min(w - 40, field.player.x));
    field.player.y = Math.max(54, Math.min(h - 36, field.player.y));
    buildRegionScenery();
  }

  function buildRegionScenery() {
    var w = field.width;
    var h = field.height;
    var spots = [
      [0.12, 0.22], [0.86, 0.2], [0.18, 0.78], [0.84, 0.76],
      [0.48, 0.18], [0.32, 0.62], [0.68, 0.58], [0.1, 0.5], [0.91, 0.48]
    ];
    var items = [];
    for (var i = 0; i < spots.length; i++) {
      items.push({ x: spots[i][0] * w, y: spots[i][1] * h, variant: i % 3 });
    }
    field.scenery = items;
  }

  function spawnBall(forceGold, forceReview) {
    var w = field.width;
    var h = field.height;
    var margin = 48;
    var bx = margin + Math.random() * Math.max(80, w - margin * 2);
    var by = margin + 20 + Math.random() * Math.max(80, h - margin * 2 - 20);
    for (var tries = 0; tries < 12; tries++) {
      if (Math.hypot(bx - field.player.x, by - field.player.y) >= 145) break;
      bx = margin + Math.random() * Math.max(80, w - margin * 2);
      by = margin + 20 + Math.random() * Math.max(80, h - margin * 2 - 20);
    }

    var isReview = !!forceReview;
    var hasGoldAlready = field.balls.some(function (b) { return b.isGold; });
    var isGold = false;
    if (!isReview) {
      if (typeof forceGold === "boolean") isGold = forceGold;
      else if (!hasGoldAlready) isGold = Math.random() < (state.normalBattlesSinceGold >= 3 ? 0.65 : 0.24);
    }

    var angle = Math.random() * Math.PI * 2;
    var speed = isReview ? 52 : (isGold ? 62 : (42 + Math.random() * 20));
    return {
      id: "ball_" + Date.now() + "_" + Math.floor(Math.random() * 10000),
      x: bx,
      y: by,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: (isGold || isReview) ? 22 : 19,
      rot: Math.random() * Math.PI * 2,
      isGold: isGold,
      isReview: isReview,
      sparklePhase: Math.random() * 6.28
    };
  }

  function updateFieldHintBar() {
    var hintEl = document.getElementById("field-hint-bar");
    if (!hintEl) return;
    var hasReview = field.balls.some(function (b) { return b.isReview; });
    if (hasReview) {
      hintEl.textContent = "🌈 무지개 복습 볼 등장! 문제를 완주하면 다음 3번 이로치 확률이 쑥 올라가요!";
    } else if (state.shinyBoostBattles > 0) {
      hintEl.textContent = "🍀 복습 부적 발동 중! 남은 " + state.shinyBoostBattles + "번 배틀에서 색이 다른 포켓몬 확률 대폭 상승!";
    } else {
      hintEl.textContent = "👆 가고 싶은 곳이나 몬스터볼을 터치·클릭해 걸어가 보세요!";
    }
  }

  function startFieldScreen() {
    stopFieldLoop();
    resizeFieldCanvas();
    field.player.x = field.width * 0.5;
    field.player.y = field.height * 0.55;
    field.player.targetX = null;
    field.player.targetY = null;
    field.player.targetBall = null;
    field.player.moving = false;

    field.balls = [];
    if (getActiveReviewEntries(true).length > 0) {
      field.balls.push(spawnBall(false, true));
    }
    while (field.balls.length < 5) {
      field.balls.push(spawnBall());
    }
    updateFieldHintBar();

    field.lastTs = performance.now();
    drawField();
    field.rafId = requestAnimationFrame(fieldLoop);
    field.timerId = setInterval(function () {
      if (state.screen !== "field") return;
      var now = performance.now();
      if (now - field.lastTs >= 40) stepFieldFrame(now);
    }, 33);
  }

  function stopFieldLoop() {
    if (field.rafId) {
      cancelAnimationFrame(field.rafId);
      field.rafId = null;
    }
    if (field.timerId) {
      clearInterval(field.timerId);
      field.timerId = null;
    }
    field.pointerDown = false;
    field.keys = {};
  }

  function setPlayerPointerTarget(clientX, clientY) {
    if (!field.canvas || state.screen !== "field") return;
    var rect = field.canvas.getBoundingClientRect();
    var x = Math.max(28, Math.min(field.width - 28, clientX - rect.left));
    var y = Math.max(40, Math.min(field.height - 28, clientY - rect.top));

    var clickedBall = null;
    var bestDist = 66;
    for (var i = 0; i < field.balls.length; i++) {
      var b = field.balls[i];
      var d = Math.hypot(b.x - x, b.y - y);
      if (d < bestDist) {
        bestDist = d;
        clickedBall = b;
      }
    }
    field.player.targetBall = clickedBall;
    field.player.targetX = x;
    field.player.targetY = y;
  }

  function updateField(dt) {
    var p = field.player;
    var w = field.width;
    var h = field.height;
    var margin = 28;

    var kx = 0;
    var ky = 0;
    if (field.keys["ArrowLeft"] || field.keys["KeyA"]) kx -= 1;
    if (field.keys["ArrowRight"] || field.keys["KeyD"]) kx += 1;
    if (field.keys["ArrowUp"] || field.keys["KeyW"]) ky -= 1;
    if (field.keys["ArrowDown"] || field.keys["KeyS"]) ky += 1;

    if (kx !== 0 || ky !== 0) {
      p.targetX = null;
      p.targetY = null;
      p.targetBall = null;
      var len = Math.hypot(kx, ky);
      p.x += (kx / len) * p.speed * dt;
      p.y += (ky / len) * p.speed * dt;
      if (Math.abs(kx) > 0.05) p.facing = kx > 0 ? 1 : -1;
      p.moving = true;
    } else {
      if (p.targetBall && field.balls.indexOf(p.targetBall) !== -1) {
        p.targetX = p.targetBall.x;
        p.targetY = p.targetBall.y;
      }
      if (p.targetX !== null && p.targetY !== null) {
        var dx = p.targetX - p.x;
        var dy = p.targetY - p.y;
        var dist = Math.hypot(dx, dy);
        if (dist <= 5) {
          p.x = p.targetX;
          p.y = p.targetY;
          p.targetX = null;
          p.targetY = null;
          p.targetBall = null;
          p.moving = false;
        } else {
          var step = Math.min(dist, p.speed * dt);
          p.x += (dx / dist) * step;
          p.y += (dy / dist) * step;
          if (Math.abs(dx) > 1) p.facing = dx > 0 ? 1 : -1;
          p.moving = true;
        }
      } else {
        p.moving = false;
      }
    }

    p.x = Math.max(margin, Math.min(w - margin, p.x));
    p.y = Math.max(margin + 12, Math.min(h - margin, p.y));
    p.walkPhase = p.moving ? p.walkPhase + dt * 12 : 0;

    for (var i = 0; i < field.balls.length; i++) {
      var b = field.balls[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += (b.vx * dt) / b.r;
      b.sparklePhase += dt * 5;

      var bMargin = 34;
      if (b.x < bMargin) { b.x = bMargin; b.vx = Math.abs(b.vx); }
      else if (b.x > w - bMargin) { b.x = w - bMargin; b.vx = -Math.abs(b.vx); }
      if (b.y < bMargin + 16) { b.y = bMargin + 16; b.vy = Math.abs(b.vy); }
      else if (b.y > h - bMargin) { b.y = h - bMargin; b.vy = -Math.abs(b.vy); }

      var cDist = Math.hypot(p.x - b.x, p.y - b.y);
      var chasingSpecial = p.targetBall && field.balls.indexOf(p.targetBall) !== -1 && (p.targetBall.isGold || p.targetBall.isReview);
      if (cDist <= p.r + b.r + 8 && (!chasingSpecial || b === p.targetBall)) {
        var hitGold = b.isGold;
        var hitReview = b.isReview;
        field.balls.splice(i, 1);
        enterBattle(hitGold, hitReview);
        return;
      }
    }
  }

  function drawCoverImageOnCanvas(ctx, img, cw, ch) {
    var iw = img.naturalWidth || img.width || 768;
    var ih = img.naturalHeight || img.height || 768;
    if (!iw || !ih) return false;
    var scale = Math.max(cw / iw, ch / ih);
    var sw = cw / scale;
    var sh = ch / scale;
    var sx = (iw - sw) * 0.5;
    var sy = (ih - sh) * 0.5;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
    return true;
  }

  function drawAmbientRegionParticles(ctx, reg, w, h) {
    var now = performance.now() * 0.001;
    ctx.save();
    for (var i = 0; i < 16; i++) {
      var seed = (i + 1) * 97.31;
      var baseX = ((seed * 37.7) % 1000) / 1000 * w;
      var baseY = ((seed * 61.9) % 1000) / 1000 * h;
      var driftX = Math.sin(now * 0.9 + i * 1.3) * 18;
      var driftY = Math.cos(now * 0.7 + i * 0.9) * 14;
      var px = (baseX + driftX + w) % w;
      var py = (baseY + driftY + h) % h;
      var alpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(now * 2.4 + i * 1.7));

      if (reg === "forest") {
        // 햇살 반딧불이 & 꽃잎 파티클
        ctx.fillStyle = (i % 3 === 0)
          ? ("rgba(255, 182, 193, " + alpha.toFixed(2) + ")")
          : ("rgba(255, 249, 170, " + alpha.toFixed(2) + ")");
        ctx.beginPath();
        ctx.arc(px, py, (i % 3 === 0) ? 4.2 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (reg === "city") {
        // 분수대·가로등 반짝이 스타 파티클
        var r = 3.5 + (i % 2) * 1.5;
        ctx.fillStyle = "rgba(255, 255, 255, " + (alpha * 0.95).toFixed(2) + ")";
        ctx.beginPath();
        ctx.moveTo(px, py - r);
        ctx.lineTo(px + r * 0.38, py - r * 0.38);
        ctx.lineTo(px + r, py);
        ctx.lineTo(px + r * 0.38, py + r * 0.38);
        ctx.lineTo(px, py + r);
        ctx.lineTo(px - r * 0.38, py + r * 0.38);
        ctx.lineTo(px - r, py);
        ctx.lineTo(px - r * 0.38, py - r * 0.38);
        ctx.closePath();
        ctx.fill();
      } else if (reg === "desert") {
        // 오아시스 물빛 & 황금 모래 반짝이
        ctx.fillStyle = (i % 4 === 0)
          ? ("rgba(120, 240, 255, " + alpha.toFixed(2) + ")")
          : ("rgba(255, 243, 176, " + alpha.toFixed(2) + ")");
        ctx.beginPath();
        ctx.arc(px, py, 3.0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 푸른 바다 물방울 & 윤슬 반짝이
        ctx.strokeStyle = "rgba(255, 255, 255, " + (alpha * 0.9).toFixed(2) + ")";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(px, py, 3.5 + (i % 3) * 1.6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawField() {
    var ctx = field.ctx;
    var w = field.width;
    var h = field.height;
    var reg = state.regionId;
    ctx.clearRect(0, 0, w, h);

    var bgImg = REGION_BG_IMAGES[reg];
    var drewAnimeMap = false;
    if (bgImg && bgImg.complete && (bgImg.naturalWidth || bgImg.width) > 0) {
      drewAnimeMap = drawCoverImageOnCanvas(ctx, bgImg, w, h);
    }

    if (!drewAnimeMap) {
      var fallbackColors = {
        forest: ["#9be89f", "#51cf66"],
        city: ["#e7f5ff", "#a5d8ff"],
        desert: ["#ffe066", "#fcc419"],
        sea: ["#4dabf7", "#fff3bf"]
      };
      var pair = fallbackColors[reg] || fallbackColors.forest;
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, pair[0]);
      g.addColorStop(1, pair[1]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    // 생동감 있는 애니메이션 환경 파티클(꽃잎·윤슬·분수 반짝이·오아시스 빛망울)
    drawAmbientRegionParticles(ctx, reg, w, h);

    var p = field.player;
    if (p.targetX !== null && p.targetY !== null) {
      var pulse = 13 + Math.sin(performance.now() / 130) * 4;
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(p.targetX, p.targetY, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(35, 37, 56, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.targetX, p.targetY, pulse + 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (var bIdx = 0; bIdx < field.balls.length; bIdx++) {
      drawRollingBall(ctx, field.balls[bIdx]);
    }
    drawTrainer(ctx, p);
  }

  function drawRollingBall(ctx, b) {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + b.r - 1, b.r * 0.9, b.r * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    if (b.isReview || b.isGold) {
      ctx.fillStyle = b.isReview ? "rgba(38, 198, 218, 0.38)" : "rgba(255, 212, 59, 0.38)";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + 9 + Math.sin(b.sparklePhase) * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(b.x, b.y);
    ctx.rotate(b.rot);

    ctx.beginPath();
    ctx.arc(0, 0, b.r, Math.PI, 0);
    if (b.isReview) {
      var rg = ctx.createLinearGradient(-b.r, 0, b.r, 0);
      rg.addColorStop(0, "#26c6da");
      rg.addColorStop(0.5, "#ab47bc");
      rg.addColorStop(1, "#ffd43b");
      ctx.fillStyle = rg;
    } else {
      ctx.fillStyle = b.isGold ? "#ffd43b" : "#ff5252";
    }
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI);
    ctx.fillStyle = b.isGold ? "#fff9db" : "#ffffff";
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = "#232538";
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-b.r, 0);
    ctx.lineTo(b.r, 0);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, b.r * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (b.isReview || b.isGold) {
      ctx.save();
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff9db";
      ctx.strokeStyle = "#232538";
      ctx.lineWidth = 3.2;
      var labelY = b.y - b.r - 8;
      var tagTxt = b.isReview ? "🌈복습볼" : "✨황금볼";
      ctx.strokeText(tagTxt, b.x, labelY);
      ctx.fillText(tagTxt, b.x, labelY);
      ctx.restore();
    }
  }

  function drawTrainer(ctx, p) {
    var bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 4 : 0;
    ctx.save();
    ctx.translate(p.x, p.y - bob);

    ctx.fillStyle = "rgba(0,0,0,0.24)";
    ctx.beginPath();
    ctx.ellipse(0, 22 + bob, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#3b82f6";
    ctx.strokeStyle = "#232538";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-13, 0, 26, 18, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffe0b2";
    ctx.beginPath();
    ctx.arc(0, -10, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ff5252";
    ctx.beginPath();
    ctx.arc(0, -13, 15.5, Math.PI, 0);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(p.facing * 7, -13, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#232538";
    ctx.beginPath();
    ctx.arc(p.facing * 2 - 4, -8, 2.4, 0, Math.PI * 2);
    ctx.arc(p.facing * 2 + 5, -8, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function stepFieldFrame(ts) {
    if (state.screen !== "field") return;
    var dt = Math.min(0.05, Math.max(0.001, (ts - field.lastTs) / 1000));
    field.lastTs = ts;
    updateField(dt);
    if (state.screen === "field") drawField();
  }

  function fieldLoop(ts) {
    if (state.screen !== "field") return;
    stepFieldFrame(ts);
    if (state.screen === "field") field.rafId = requestAnimationFrame(fieldLoop);
  }
  // 다른 파일에서 쓰는 이름
  G.drawField = drawField;
  G.renderRegionScreen = renderRegionScreen;
  G.resizeFieldCanvas = resizeFieldCanvas;
  G.setPlayerPointerTarget = setPlayerPointerTarget;
  G.spawnBall = spawnBall;
  G.startFieldScreen = startFieldScreen;
  G.stopFieldLoop = stopFieldLoop;
  G.updateFieldHintBar = updateFieldHintBar;
})();
