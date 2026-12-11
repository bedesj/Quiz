// 포켓몬 퀴즈 대모험 - 숫자판, 한글 조립, 한자 따라 쓰기 입력기
(function () {
  var G = window.PokeQuizInternal;
  // 다른 파일에서 만든 값
  var battle = G.battle;
  var interactiveState = G.interactiveState;
  var state = G.state;
  // 다른 파일의 함수 부르기
  function canPokemonEvolveNow() { return G.canPokemonEvolveNow.apply(this, arguments); }
  function formatBattlePokemonDisplayName() { return G.formatBattlePokemonDisplayName.apply(this, arguments); }
  function getBattleCatchRate() { return G.getBattleCatchRate.apply(this, arguments); }
  function getOwnedCount() { return G.getOwnedCount.apply(this, arguments); }
  function getRoutineSummary() { return G.getRoutineSummary.apply(this, arguments); }
  function getTodayLocalStr() { return G.getTodayLocalStr.apply(this, arguments); }
  function isCaught() { return G.isCaught.apply(this, arguments); }
  function normalizeDexEntry() { return G.normalizeDexEntry.apply(this, arguments); }
  function recordQuizAttempt() { return G.recordQuizAttempt.apply(this, arguments); }
  function recordRoutineSubjectSolved() { return G.recordRoutineSubjectSolved.apply(this, arguments); }
  function renderHearts() { return G.renderHearts.apply(this, arguments); }
  function renderQuestionAndChoices() { return G.renderQuestionAndChoices.apply(this, arguments); }
  function renderTypeBadgesHtml() { return G.renderTypeBadgesHtml.apply(this, arguments); }
  function saveState() { return G.saveState.apply(this, arguments); }
  function scheduleBattleTimer() { return G.scheduleBattleTimer.apply(this, arguments); }
  function updateTopBar() { return G.updateTopBar.apply(this, arguments); }

  // ---------------- 3단계 핵심 조작 입력기 3종 렌더러 & 판정 ----------------
  function handleInteractiveQuizOutcome(isRight, customHint) {
    if (!battle.active || battle.locked || battle.stage !== "quiz") return;
    var curQ = battle.quizzes[battle.quizIndex];
    if (isRight) {
      battle.locked = true;
      window.SoundFX.stopSpeech();
      if (!battle.hadWrongOnCurrentQuiz) {
        recordQuizAttempt(curQ, true, !!curQ.isReviewItem);
      } else {
        // 재시도 후 맞힌 경우에도 사탕 1개와 루틴 진도는 인정!
        state.evoCandy += 1;
        state.lastBattleCandyGain += 1;
        recordRoutineSubjectSolved(curQ.subject || curQ.category || "korean");
        saveState();
      }
      if (curQ && curQ.isSynergy) window.SoundFX.synergyHit();
      else window.SoundFX.correct();

      var rPill = document.getElementById("battle-routine-pill");
      if (rPill && state.routineActive) {
        var rSum = getRoutineSummary();
        rPill.textContent = rSum.completed ? "📅 루틴 달성! 🎉" : ("📅 루틴 " + rSum.totalDone + "/" + rSum.totalTarget);
      }

      document.getElementById("battle-feedback").style.color = "#2e7d32";
      document.getElementById("battle-feedback").textContent = (curQ && curQ.isSynergy)
        ? ("⚡ 상성 효과 굉장함! [" + (curQ.synergyMove || "보너스") + "] 사탕 +2개!")
        : "딩동댕! 직접 완성해서 맞혔어요!";

      scheduleBattleTimer(function () {
        document.getElementById("battle-feedback").style.color = "#d84315";
        var nextIdx = battle.quizIndex + 1;
        if (nextIdx < battle.quizzes.length) startQuizQuestion(nextIdx);
        else runCatchSequence();
      }, 650);
    } else {
      window.SoundFX.wrong();
      battle.hearts = Math.max(0, battle.hearts - 1);
      battle.wrongCount = (battle.wrongCount || 0) + 1;
      renderHearts();
      if (!battle.hadWrongOnCurrentQuiz) {
        battle.hadWrongOnCurrentQuiz = true;
        recordQuizAttempt(curQ, false, !!curQ.isReviewItem);
      }
      var container = document.querySelector(".battle-container");
      container.classList.remove("shake");
      void container.offsetWidth;
      container.classList.add("shake");

      if (state.fleePenaltyOn && battle.hearts <= 0) {
        battle.locked = true;
        document.getElementById("screen-battle").classList.remove("hanja-trace-mode");
        runFleeSequence();
        return;
      }
      document.getElementById("battle-feedback").style.color = "#d84315";
      document.getElementById("battle-feedback").textContent =
        customHint || ((curQ && curQ.hint) ? ("💡 힌트: " + curQ.hint) : "괜찮아요! 천천히 다시 눌러 볼까요?");
    }
  }

  // 1) 화면 내 커스텀 숫자 패드
  function renderNumpadInput(quizObj) {
    interactiveState.numpadValue = "";
    var zone = document.getElementById("interactive-input-zone");
    zone.innerHTML =
      '<div class="numpad-wrap">' +
      '<div class="numpad-top-bar">' +
      '<span class="numpad-prompt-label">🔢 숫자 패드 답:</span>' +
      '<div id="numpad-value-box" class="numpad-value-box is-empty">?</div>' +
      "</div>" +
      '<div class="numpad-keys-grid">' +
      '<button type="button" class="numpad-key-btn" data-digit="1">1</button>' +
      '<button type="button" class="numpad-key-btn" data-digit="2">2</button>' +
      '<button type="button" class="numpad-key-btn" data-digit="3">3</button>' +
      '<button type="button" class="numpad-key-btn" data-digit="4">4</button>' +
      '<button type="button" class="numpad-key-btn" data-digit="5">5</button>' +
      '<button type="button" id="btn-numpad-back" class="numpad-key-btn key-back">⌫ 지움</button>' +
      '<button type="button" class="numpad-key-btn" data-digit="6">6</button>' +
      '<button type="button" class="numpad-key-btn" data-digit="7">7</button>' +
      '<button type="button" class="numpad-key-btn" data-digit="8">8</button>' +
      '<button type="button" class="numpad-key-btn" data-digit="9">9</button>' +
      '<button type="button" class="numpad-key-btn" data-digit="0">0</button>' +
      '<button type="button" id="btn-numpad-submit" class="numpad-key-btn key-submit">확인 ✓</button>' +
      "</div>" +
      "</div>";

    function syncDisplay() {
      var box = document.getElementById("numpad-value-box");
      if (!box) return;
      if (!interactiveState.numpadValue) {
        box.textContent = "?";
        box.classList.add("is-empty");
      } else {
        box.textContent = interactiveState.numpadValue;
        box.classList.remove("is-empty");
      }
    }

    var dBtns = zone.querySelectorAll(".numpad-key-btn[data-digit]");
    for (var i = 0; i < dBtns.length; i++) {
      dBtns[i].addEventListener("click", function () {
        if (battle.locked) return;
        var d = this.getAttribute("data-digit");
        if (interactiveState.numpadValue.length >= 3) return;
        if (interactiveState.numpadValue === "0") interactiveState.numpadValue = d;
        else interactiveState.numpadValue += d;
        window.SoundFX.tileTap(interactiveState.numpadValue.length);
        syncDisplay();
      });
    }

    document.getElementById("btn-numpad-back").addEventListener("click", function () {
      if (battle.locked) return;
      interactiveState.numpadValue = interactiveState.numpadValue.slice(0, -1);
      window.SoundFX.click();
      syncDisplay();
    });

    document.getElementById("btn-numpad-submit").addEventListener("click", function () {
      if (battle.locked) return;
      if (!interactiveState.numpadValue) {
        document.getElementById("battle-feedback").textContent = "먼저 숫자 버튼을 눌러 답을 적어 보세요!";
        return;
      }
      var typed = String(Number(interactiveState.numpadValue));
      var target = String(quizObj.answer).trim();
      if (typed === target) {
        var box = document.getElementById("numpad-value-box");
        if (box) box.classList.add("is-correct");
        handleInteractiveQuizOutcome(true);
      } else {
        var diffHint = Number(typed) < Number(target)
          ? ("💡 힌트: " + typed + "보다 더 큰 수예요! " + (quizObj.hint || ""))
          : ("💡 힌트: " + typed + "보다 더 작은 수예요! " + (quizObj.hint || ""));
        interactiveState.numpadValue = "";
        syncDisplay();
        handleInteractiveQuizOutcome(false, diffHint);
      }
    });
  }

  // 2) 무드래그 단일 탭 3조각 한글 조합기 & 어순 탭 배열
  function renderHangulAssembleInput(quizObj) {
    interactiveState.assembledIndices = [];
    var partsNeeded = (quizObj.parts && quizObj.parts.length) || 2;
    var tiles = quizObj.tiles || quizObj.parts || [];
    var isWordOrder = quizObj.assembleMode === "word_order";
    var zone = document.getElementById("interactive-input-zone");

    function getSelectedStrings() {
      return interactiveState.assembledIndices.map(function (tIdx) { return tiles[tIdx]; });
    }

    function getComposedText() {
      var picked = getSelectedStrings();
      if (picked.length === 0) return "?";
      if (isWordOrder) return picked.join(" ");
      return typeof window.composeHangulParts === "function"
        ? window.composeHangulParts(picked)
        : picked.join("");
    }

    function drawBuilder() {
      var picked = getSelectedStrings();
      var slotsHtml = "";
      var roleLabels = isWordOrder ? ["첫째", "둘째", "셋째"] : ["초성", "중성", "받침"];
      for (var s = 0; s < partsNeeded; s++) {
        var val = picked[s] || roleLabels[s] || "?";
        var filled = s < picked.length;
        if (s > 0) slotsHtml += '<span class="hangul-plus-sign">+</span>';
        slotsHtml +=
          '<button type="button" class="hangul-part-slot' + (filled ? " filled" : "") + '" data-slot="' + s + '">' +
          val +
          "</button>";
      }

      var tilesHtml = "";
      for (var t = 0; t < tiles.length; t++) {
        var isUsed = interactiveState.assembledIndices.indexOf(t) !== -1;
        tilesHtml +=
          '<button type="button" class="hangul-tile-btn' + (isUsed ? " used-tile" : "") + '" data-tidx="' + t + '"' +
          (isUsed ? " disabled" : "") + ">" + tiles[t] + "</button>";
      }

      zone.innerHTML =
        '<div class="hangul-builder-wrap">' +
        '<div class="hangul-slots-bar">' +
        slotsHtml +
        '<span class="hangul-plus-sign">➡</span>' +
        '<div id="hangul-composed-preview" class="hangul-composed-preview">' + getComposedText() + "</div>" +
        '<button type="button" id="btn-hangul-reset" class="hangul-reset-btn">↩ 다시</button>' +
        "</div>" +
        '<div class="hangul-tiles-row">' + tilesHtml + "</div>" +
        "</div>";

      var slotBtns = zone.querySelectorAll(".hangul-part-slot");
      for (var sb = 0; sb < slotBtns.length; sb++) {
        slotBtns[sb].addEventListener("click", function () {
          if (battle.locked) return;
          var sIdx = Number(this.getAttribute("data-slot"));
          if (sIdx < interactiveState.assembledIndices.length) {
            interactiveState.assembledIndices.splice(sIdx, 1);
            window.SoundFX.click();
            drawBuilder();
          }
        });
      }

      document.getElementById("btn-hangul-reset").addEventListener("click", function () {
        if (battle.locked) return;
        interactiveState.assembledIndices = [];
        window.SoundFX.click();
        drawBuilder();
      });

      var tileBtns = zone.querySelectorAll(".hangul-tile-btn");
      for (var tb = 0; tb < tileBtns.length; tb++) {
        tileBtns[tb].addEventListener("click", function () {
          if (battle.locked) return;
          if (interactiveState.assembledIndices.length >= partsNeeded) return;
          var tIdx = Number(this.getAttribute("data-tidx"));
          if (interactiveState.assembledIndices.indexOf(tIdx) !== -1) return;
          interactiveState.assembledIndices.push(tIdx);
          window.SoundFX.tileTap(interactiveState.assembledIndices.length);
          drawBuilder();

          if (interactiveState.assembledIndices.length === partsNeeded) {
            var composedNow = getComposedText();
            if (composedNow === String(quizObj.answer)) {
              var prevEl = document.getElementById("hangul-composed-preview");
              if (prevEl) prevEl.classList.add("is-correct");
              handleInteractiveQuizOutcome(true);
            } else {
              handleInteractiveQuizOutcome(false);
              scheduleBattleTimer(function () {
                if (!battle.active || battle.stage !== "quiz") return;
                interactiveState.assembledIndices = [];
                drawBuilder();
              }, 480);
            }
          }
        });
      }
    }

    drawBuilder();
  }

  // 3) 전체 화면 한자 획순 따라쓰기 화선지 도장 (>=280x280px, 드래그 + 2탭 보조 하이브리드 판정)
  function renderHanjaTraceDojo(quizObj) {
    var strokes = quizObj.strokes || [[[15, 50], [85, 50]]];
    interactiveState.traceStrokeIdx = 0;
    interactiveState.traceDrawing = false;
    interactiveState.traceCurrentPts = [];
    interactiveState.traceTapStartOk = false;
    interactiveState.traceCompleted = false;

    // 좌측 질문 상자 하단에 획순 진행 배지와 [다시 쓰기] · [한 획 시범] 보조 도구를 깔끔하게 배치
    var qBox = document.querySelector("#battle-quiz-panel .question-box");
    var oldTools = document.getElementById("trace-left-tools");
    if (oldTools && oldTools.parentNode) oldTools.parentNode.removeChild(oldTools);

    var toolsDiv = document.createElement("div");
    toolsDiv.id = "trace-left-tools";
    toolsDiv.className = "trace-left-tools";
    toolsDiv.innerHTML =
      '<span id="trace-stroke-badge" class="trace-stroke-badge">🖌️ 1 / ' + strokes.length + "획 차례</span>" +
      '<button type="button" id="btn-trace-clear" class="trace-tool-btn">🧹 다시 쓰기</button>' +
      '<button type="button" id="btn-trace-demo-stroke" class="trace-tool-btn guide">💡 한 획 시범</button>';
    if (qBox) qBox.appendChild(toolsDiv);

    var zone = document.getElementById("interactive-input-zone");
    zone.innerHTML =
      '<div class="hanja-canvas-frame">' +
      '<canvas id="hanja-trace-canvas" width="280" height="280"></canvas>' +
      "</div>";

    var canvas = document.getElementById("hanja-trace-canvas");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var size = 280;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    function toPx(pt) {
      return [pt[0] * 2.8, pt[1] * 2.8];
    }

    function updateBadge() {
      var bEl = document.getElementById("trace-stroke-badge");
      if (!bEl) return;
      if (interactiveState.traceCompleted) {
        bEl.textContent = "💮 " + strokes.length + "획 완성!";
      } else {
        bEl.textContent = "🖌️ " + (interactiveState.traceStrokeIdx + 1) + " / " + strokes.length + "획 차례";
      }
    }

    function drawPolyline(pts, strokeStyle, lineWidth, dashed) {
      if (!pts || pts.length < 2) return;
      ctx.save();
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (dashed) ctx.setLineDash([8, 6]);
      ctx.beginPath();
      var p0 = toPx(pts[0]);
      ctx.moveTo(p0[0], p0[1]);
      for (var i = 1; i < pts.length; i++) {
        var pi = toPx(pts[i]);
        ctx.lineTo(pi[0], pi[1]);
      }
      ctx.stroke();
      ctx.restore();
    }

    function redrawDojo() {
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = "#fdf8ec";
      ctx.fillRect(0, 0, size, size);

      // 전통 화선지 십자 보조선
      ctx.save();
      ctx.strokeStyle = "#e9d8b8";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(size / 2, 10); ctx.lineTo(size / 2, size - 10);
      ctx.moveTo(10, size / 2); ctx.lineTo(size - 10, size / 2);
      ctx.stroke();
      ctx.restore();

      // 전체 획 연한 밑그림
      for (var i = 0; i < strokes.length; i++) {
        drawPolyline(strokes[i], "#e2dcd0", 18, false);
      }

      // 이미 완성한 먹물 획
      for (var d = 0; d < interactiveState.traceStrokeIdx; d++) {
        drawPolyline(strokes[d], "#1e293b", 16, false);
      }

      // 현재 그어야 할 획 안내 (초록 출발점 ● -> 파란 점선 -> 노란 별 ★)
      if (!interactiveState.traceCompleted && interactiveState.traceStrokeIdx < strokes.length) {
        var activeSt = strokes[interactiveState.traceStrokeIdx];
        drawPolyline(activeSt, "#3b82f6", 5, true);
        var stPx = toPx(activeSt[0]);
        var endPx = toPx(activeSt[activeSt.length - 1]);

        // 출발점 초록 원 + 획 번호
        ctx.save();
        ctx.fillStyle = interactiveState.traceTapStartOk ? "#16a34a" : "#22c55e";
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(stPx[0], stPx[1], interactiveState.traceTapStartOk ? 15 : 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 13px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(interactiveState.traceStrokeIdx + 1), stPx[0], stPx[1]);

        // 끝점 노란 원 ★
        ctx.fillStyle = "#ffd43b";
        ctx.beginPath();
        ctx.arc(endPx[0], endPx[1], 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#1e293b";
        ctx.font = "bold 12px sans-serif";
        ctx.fillText("★", endPx[0], endPx[1]);
        ctx.restore();
      }

      // 현재 손가락으로 긋고 있는 궤적
      if (interactiveState.traceCurrentPts.length >= 2) {
        ctx.save();
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 14;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(interactiveState.traceCurrentPts[0][0], interactiveState.traceCurrentPts[0][1]);
        for (var pIdx = 1; pIdx < interactiveState.traceCurrentPts.length; pIdx++) {
          ctx.lineTo(interactiveState.traceCurrentPts[pIdx][0], interactiveState.traceCurrentPts[pIdx][1]);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 완성 시 붉은 참잘했어요 낙관 도장!
      if (interactiveState.traceCompleted) {
        ctx.save();
        ctx.translate(size - 48, size - 48);
        ctx.rotate(-0.12);
        ctx.fillStyle = "rgba(224, 49, 49, 0.9)";
        ctx.strokeStyle = "#c92a2a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-30, -30, 60, 60, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 14px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("참잘함", 0, -4);
        ctx.fillText("印", 0, 16);
        ctx.restore();
      }
      updateBadge();
    }

    function advanceOneStroke() {
      if (interactiveState.traceCompleted || battle.locked) return;
      interactiveState.traceStrokeIdx += 1;
      interactiveState.traceCurrentPts = [];
      interactiveState.traceTapStartOk = false;
      window.SoundFX.brushStroke();

      if (interactiveState.traceStrokeIdx >= strokes.length) {
        interactiveState.traceCompleted = true;
        redrawDojo();
        var toolsNode = document.getElementById("trace-left-tools");
        if (toolsNode && toolsNode.parentNode) {
          scheduleBattleTimer(function () {
            if (toolsNode.parentNode) toolsNode.parentNode.removeChild(toolsNode);
          }, 620);
        }
        handleInteractiveQuizOutcome(true);
      } else {
        document.getElementById("battle-feedback").style.color = "#1971c2";
        document.getElementById("battle-feedback").textContent =
          "좋아요! 이제 " + (interactiveState.traceStrokeIdx + 1) + "번째 획(●→★)을 그어 보세요!";
        redrawDojo();
      }
    }

    function localCoords(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      var sx = size / Math.max(1, rect.width);
      var sy = size / Math.max(1, rect.height);
      return [(clientX - rect.left) * sx, (clientY - rect.top) * sy];
    }

    // 다획 한자(8획 이상: 韓·國·靑·金·門)는 너그러운 허용 반경 자동 확대!
    var baseTol = strokes.length >= 8 ? 58 : 48;

    function onStart(clientX, clientY) {
      if (battle.locked || interactiveState.traceCompleted) return;
      var pt = localCoords(clientX, clientY);
      interactiveState.traceDrawing = true;
      interactiveState.traceCurrentPts = [pt];

      var activeSt = strokes[interactiveState.traceStrokeIdx];
      var stPx = toPx(activeSt[0]);
      var endPx = toPx(activeSt[activeSt.length - 1]);
      var dStart = Math.hypot(pt[0] - stPx[0], pt[1] - stPx[1]);
      var dEnd = Math.hypot(pt[0] - endPx[0], pt[1] - endPx[1]);

      // 2탭 보조: 이전에 시작점을 톡 눌렀고 이번에 끝점 별(★) 근처를 누르면 즉시 획 완성!
      if (interactiveState.traceTapStartOk && dEnd <= baseTol) {
        interactiveState.traceDrawing = false;
        advanceOneStroke();
        return;
      }
      if (dStart <= baseTol) {
        interactiveState.traceTapStartOk = true;
      }
      redrawDojo();
    }

    function onMove(clientX, clientY) {
      if (!interactiveState.traceDrawing || battle.locked || interactiveState.traceCompleted) return;
      var pt = localCoords(clientX, clientY);
      interactiveState.traceCurrentPts.push(pt);
      redrawDojo();
    }

    function onEnd() {
      if (!interactiveState.traceDrawing || battle.locked || interactiveState.traceCompleted) return;
      interactiveState.traceDrawing = false;
      var pts = interactiveState.traceCurrentPts;
      if (pts.length < 2) {
        interactiveState.traceCurrentPts = [];
        redrawDojo();
        return;
      }
      var activeSt = strokes[interactiveState.traceStrokeIdx];
      var stPx = toPx(activeSt[0]);
      var endPx = toPx(activeSt[activeSt.length - 1]);
      var firstPt = pts[0];
      var lastPt = pts[pts.length - 1];

      var dStart = Math.hypot(firstPt[0] - stPx[0], firstPt[1] - stPx[1]);
      var dEnd = Math.hypot(lastPt[0] - endPx[0], lastPt[1] - endPx[1]);

      // 방향 벡터 내적 검증 (거꾸로 긋기 방지하되 손가락 곡선은 너그럽게 통과)
      var expDx = endPx[0] - stPx[0];
      var expDy = endPx[1] - stPx[1];
      var usrDx = lastPt[0] - firstPt[0];
      var usrDy = lastPt[1] - firstPt[1];
      var dot = expDx * usrDx + expDy * usrDy;

      if (dStart <= baseTol && dEnd <= baseTol && dot >= -150) {
        advanceOneStroke();
      } else {
        interactiveState.traceCurrentPts = [];
        document.getElementById("battle-feedback").style.color = "#d84315";
        document.getElementById("battle-feedback").textContent =
          "💡 초록색 번호(" + (interactiveState.traceStrokeIdx + 1) + ")에서 출발해 노란 별(★)까지 그어 보세요!";
        window.SoundFX.click();
        redrawDojo();
      }
    }

    canvas.addEventListener("pointerdown", function (e) { onStart(e.clientX, e.clientY); });
    canvas.addEventListener("pointermove", function (e) { onMove(e.clientX, e.clientY); });
    canvas.addEventListener("pointerup", onEnd);
    canvas.addEventListener("mousedown", function (e) { onStart(e.clientX, e.clientY); });
    canvas.addEventListener("mousemove", function (e) { onMove(e.clientX, e.clientY); });
    canvas.addEventListener("mouseup", onEnd);
    canvas.addEventListener("touchstart", function (e) {
      if (e.touches && e.touches[0]) onStart(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    canvas.addEventListener("touchmove", function (e) {
      if (e.touches && e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    canvas.addEventListener("touchend", onEnd);

    document.getElementById("btn-trace-clear").addEventListener("click", function () {
      if (battle.locked || interactiveState.traceCompleted) return;
      interactiveState.traceStrokeIdx = 0;
      interactiveState.traceCurrentPts = [];
      interactiveState.traceTapStartOk = false;
      window.SoundFX.click();
      redrawDojo();
    });

    document.getElementById("btn-trace-demo-stroke").addEventListener("click", function () {
      if (battle.locked || interactiveState.traceCompleted) return;
      advanceOneStroke();
    });

    redrawDojo();
  }

  function handleChoiceSelect(idx) {
    if (!battle.active || battle.locked) return;
    if (battle.stage !== "silhouette" && battle.stage !== "quiz") return;
    if (idx < 0 || idx >= battle.currentChoiceList.length) return;
    if (battle.disabledIndices.indexOf(idx) !== -1) return;

    var chosen = String(battle.currentChoiceList[idx]);
    var isRight = chosen === String(battle.currentAnswer);
    var btns = document.querySelectorAll("#choices-grid .choice-btn");
    var clickedBtn = btns[idx];

    if (isRight) {
      battle.locked = true;
      window.SoundFX.stopSpeech();
      if (clickedBtn) clickedBtn.classList.add("choice-correct");

      if (battle.stage === "silhouette") {
        window.SoundFX.reveal(battle.isShiny);
        document.getElementById("battle-pokemon-img").classList.remove("is-silhouette");
        document.getElementById("battle-pokemon-name").textContent = formatBattlePokemonDisplayName();
        document.getElementById("battle-pokemon-types").innerHTML = renderTypeBadgesHtml(battle.pokemon.types);
        document.getElementById("battle-feedback").style.color = "#2e7d32";
        document.getElementById("battle-feedback").textContent =
          (battle.isShiny ? "우와! 색이 다른 " : "정답! ") + battle.pokemon.name + " 등장! 이제 문제를 풀어 볼까요?";

        scheduleBattleTimer(function () {
          document.getElementById("battle-feedback").style.color = "#d84315";
          startQuizQuestion(0);
        }, 900);
      } else {
        var curQ = battle.quizzes[battle.quizIndex];
        if (!battle.hadWrongOnCurrentQuiz) {
          recordQuizAttempt(curQ, true, !!curQ.isReviewItem);
        }
        if (curQ && curQ.isSynergy) window.SoundFX.synergyHit();
        else window.SoundFX.correct();

        document.getElementById("battle-feedback").style.color = "#2e7d32";
        document.getElementById("battle-feedback").textContent = (curQ && curQ.isSynergy)
          ? ("⚡ 상성 효과 굉장함! [" + (curQ.synergyMove || "보너스") + "] 1.5배 성장!")
          : "딩동댕! 정답이에요!";

        scheduleBattleTimer(function () {
          document.getElementById("battle-feedback").style.color = "#d84315";
          var nextIdx = battle.quizIndex + 1;
          if (nextIdx < battle.quizzes.length) startQuizQuestion(nextIdx);
          else runCatchSequence();
        }, 620);
      }
    } else {
      window.SoundFX.wrong();
      battle.hearts = Math.max(0, battle.hearts - 1);
      battle.wrongCount = (battle.wrongCount || 0) + 1;
      battle.disabledIndices.push(idx);
      renderHearts();

      if (clickedBtn) {
        clickedBtn.disabled = true;
        clickedBtn.classList.add("choice-wrong-disabled");
      }

      if (battle.stage === "quiz" && !battle.hadWrongOnCurrentQuiz) {
        battle.hadWrongOnCurrentQuiz = true;
        recordQuizAttempt(battle.quizzes[battle.quizIndex], false, !!battle.quizzes[battle.quizIndex].isReviewItem);
      }

      var container = document.querySelector(".battle-container");
      container.classList.remove("shake");
      void container.offsetWidth;
      container.classList.add("shake");

      if (state.fleePenaltyOn && battle.hearts <= 0) {
        battle.locked = true;
        runFleeSequence();
        return;
      }

      document.getElementById("battle-feedback").style.color = "#d84315";
      if (battle.stage === "quiz") {
        var wq = battle.quizzes[battle.quizIndex];
        document.getElementById("battle-feedback").textContent =
          (wq && wq.hint) ? ("💡 힌트: " + wq.hint) : "괜찮아요! 남은 보기 중에서 천천히 다시 골라 볼까요?";
      } else {
        document.getElementById("battle-feedback").textContent =
          "괜찮아요! 그림자의 귀나 꼬리 모양을 보고 남은 이름을 골라 볼까요?";
      }
    }
  }

  function startQuizQuestion(qIdx) {
    var caughtMark2 = document.getElementById('wild-caught-ball-mark');
    if (caughtMark2 && battle.pokemon) caughtMark2.classList.toggle('hidden', !Boolean(state.caught && state.caught[String(battle.pokemon.id)]));
    battle.stage = "quiz";
    battle.quizIndex = qIdx;
    battle.hadWrongOnCurrentQuiz = false;
    var q = battle.quizzes[qIdx];
    battle.currentChoiceList = q.choices.slice();
    battle.currentAnswer = q.answer;
    battle.disabledIndices = [];
    battle.locked = false;

    var catKey = q.subject || q.category;
    var catMeta = window.QUIZ_CATEGORIES[catKey] || { name: "퀴즈", emoji: "⭐", color: "#42a5f5" };
    document.getElementById("battle-stage-pill").textContent =
      (battle.isReview ? "🌈 복습 " : (battle.isGold ? "✨ 황금볼 " : "")) +
      "문제 " + (qIdx + 1) + " / " + battle.quizzes.length;

    renderQuestionAndChoices(catMeta, q.question, battle.currentChoiceList, [], "", q);
    window.SoundFX.speakQuestion(q, false);
  }

  function runCatchSequence() {
    battle.stage = "catching";
    battle.locked = true;
    window.SoundFX.stopSpeech();
    document.getElementById("screen-battle").classList.remove("hanja-trace-mode");
    var leftTools = document.getElementById("trace-left-tools");
    if (leftTools && leftTools.parentNode) leftTools.parentNode.removeChild(leftTools);
    updateTopBar();

    var catchRate = getBattleCatchRate();
    var catchPct = Math.round(catchRate * 100);
    var catchSucceeded = true;
    if (typeof state.forceNextCatchRoll === "boolean") {
      catchSucceeded = state.forceNextCatchRoll;
      state.forceNextCatchRoll = null;
    } else if (catchRate < 1.0) {
      catchSucceeded = Math.random() < catchRate;
    }

    document.getElementById("battle-stage-pill").textContent = "🔴 몬스터볼 던지기! (포획률 " + catchPct + "%)";
    document.getElementById("battle-quiz-panel").classList.add("hidden");

    var resultBox = document.getElementById("battle-result-box");
    resultBox.classList.remove("hidden");
    document.getElementById("result-headline").textContent = "몬스터볼을 던졌어요! 얍! (성공 확률 " + catchPct + "%)";
    document.getElementById("result-subtext").textContent = catchPct === 100
      ? "한 번도 틀리지 않아서 100% 확률로 잡혀요!"
      : ("두근두근... " + catchPct + "% 확률로 포획에 도전 중이에요!");
    document.getElementById("btn-battle-finish").classList.add("hidden");
    document.getElementById("btn-result-open-3d").classList.add("hidden");

    var throwBallEl = document.getElementById("throw-ball");
    var imgEl = document.getElementById("battle-pokemon-img");
    var ballVariant = battle.isReview ? " review-ball" : (battle.isGold ? " gold-ball" : "");
    throwBallEl.className = "throw-ball" + ballVariant + " anim-throw";
    window.SoundFX.throwBall();

    scheduleBattleTimer(function () {
      imgEl.classList.add("captured-shrink");
      throwBallEl.className = "throw-ball" + ballVariant + " anim-wiggle";
      window.SoundFX.wiggle();
    }, 520);

    scheduleBattleTimer(function () { window.SoundFX.wiggle(); }, 880);

    scheduleBattleTimer(function () {
      battle.stage = "result";

      // ★ 80% 또는 50% 구간에서 포획 확률 주사위가 빗나간 경우: 볼에서 펑! 빠져나감 (학습 사탕은 보존!)
      if (!catchSucceeded) {
        window.SoundFX.flee();
        throwBallEl.className = "throw-ball" + ballVariant;
        imgEl.classList.remove("captured-shrink");
        imgEl.classList.add("flee-anim");
        saveState();

        document.getElementById("battle-stage-pill").textContent = "💨 볼에서 탈출! (" + catchPct + "% 아쉬워요)";
        document.getElementById("result-headline").textContent =
          "앗! 아깝다! " + battle.pokemon.name + "이(가) 몬스터볼에서 빠져나갔어요!";
        document.getElementById("result-subtext").textContent =
          "이번 포획 확률은 " + catchPct + "%였어요. 다음엔 문제를 한 번에 맞혀 100% 확률로 꼭 잡아 보자!";

        var failRewardBox = document.getElementById("result-reward-pills");
        if (failRewardBox) {
          var studyChips = "";
          if (state.lastBattleCandyGain > 0) {
            studyChips += '<span class="reward-chip">🍬 문제 풀이 사탕 +' + state.lastBattleCandyGain + " (보유 " + state.evoCandy + ")</span>";
          }
          if (state.lastBattleStoneGain > 0) {
            studyChips += '<span class="reward-chip">💎 진화의 돌 +' + state.lastBattleStoneGain + "!</span>";
          }
          failRewardBox.innerHTML = studyChips;
        }
        if (isCaught(battle.pokemon.id)) {
          document.getElementById("btn-result-open-3d").classList.remove("hidden");
        } else {
          document.getElementById("btn-result-open-3d").classList.add("hidden");
        }
        document.getElementById("btn-battle-finish").classList.remove("hidden");
        updateTopBar();
        return;
      }

      var pid = String(battle.pokemon.id);
      var prev = state.caught[pid];
      var isFirstTime = !prev;
      var isFirstShiny = battle.isShiny && !(prev && prev.shiny);
      var isPerfect = catchPct === 100;

      if (!prev) {
        state.caught[pid] = {
          registered: true,
          count: 1,
          owned: 1,
          shiny: !!battle.isShiny,
          shinyCount: battle.isShiny ? 1 : 0,
          shinyOwned: battle.isShiny ? 1 : 0,
          perfectCount: isPerfect ? 1 : 0,
          firstDate: getTodayLocalStr()
        };
      } else {
        var normPrev = normalizeDexEntry(prev);
        normPrev.registered = true;
        normPrev.count += 1;
        normPrev.owned += 1;
        if (isPerfect) normPrev.perfectCount += 1;
        if (battle.isShiny) {
          normPrev.shiny = true;
          normPrev.shinyCount += 1;
          normPrev.shinyOwned += 1;
        }
        state.caught[pid] = normPrev;
      }

      var catchBonusCandy = isPerfect ? 2 : 1;
      state.evoCandy += catchBonusCandy;
      state.lastBattleCandyGain += catchBonusCandy;
      if (battle.isReview) {
        state.shinyBoostBattles = Math.max(state.shinyBoostBattles, 3);
      }
      saveState();

      window.SoundFX.catchSuccess(battle.isGold || battle.isReview, battle.isShiny);
      imgEl.classList.remove("captured-shrink");
      throwBallEl.className = "throw-ball" + ballVariant;

      document.getElementById("battle-stage-pill").textContent =
        battle.isShiny ? "🌟 이로치 포획 성공!" : (isPerfect ? "🌟 100% 퍼펙트 포획!" : ("🎉 " + catchPct + "% 포획 성공!"));
      document.getElementById("result-headline").textContent =
        battle.isShiny
          ? "🌟 우와! 색이 다른 " + battle.pokemon.name + " 잡았다!"
          : "신난다! " + battle.pokemon.name + " 잡았다! (" + catchPct + "% 성공)";

      var subMsg = isFirstShiny
        ? "✨ 반짝이는 색이 다른 모습이 도감과 내 가방에 등록되었어요!"
        : (isFirstTime
          ? "✨ 전국도감 등록 완료! (현재 보유 1마리)"
          : ("😊 내 포켓몬 가방에 1마리 더 들어왔어요! (현재 보유 " + getOwnedCount(battle.pokemon.id) + "마리)"));
      if (battle.isReview) subMsg += " 🌈 복습 완주 보상으로 다음 3번 배틀 이로치 확률 부스트!";
      document.getElementById("result-subtext").textContent = subMsg;

      var rewardBox = document.getElementById("result-reward-pills");
      if (rewardBox) {
        var rChips = '<span class="reward-chip">🍬 진화 사탕 +' + state.lastBattleCandyGain + " (보유 " + state.evoCandy + ")</span>";
        if (state.lastBattleStoneGain > 0) {
          rChips += '<span class="reward-chip">💎 진화의 돌 +' + state.lastBattleStoneGain + "!</span>";
        }
        if (canPokemonEvolveNow(battle.pokemon.id)) {
          rChips += '<span class="reward-chip">🧬 지금 도감에서 진화 가능!</span>';
        }
        rewardBox.innerHTML = rChips;
      }
      document.getElementById("btn-result-open-3d").classList.remove("hidden");
      document.getElementById("btn-battle-finish").classList.remove("hidden");
      updateTopBar();
    }, 1250);
  }

  function runFleeSequence() {
    battle.stage = "result";
    window.SoundFX.stopSpeech();
    window.SoundFX.flee();
    document.getElementById("battle-pokemon-img").classList.add("flee-anim");

    scheduleBattleTimer(function () {
      document.getElementById("battle-stage-pill").textContent = "💨 도망갔어요";
      document.getElementById("battle-quiz-panel").classList.add("hidden");
      document.getElementById("battle-result-box").classList.remove("hidden");
      document.getElementById("result-headline").textContent = "앗! 3번 틀려서 포켓몬이 도망갔어요!";
      document.getElementById("result-subtext").textContent = "틀린 문제는 복습 노트에 담아 두었어요! 다시 만나 보자!";
      document.getElementById("btn-result-open-3d").classList.add("hidden");
      document.getElementById("btn-battle-finish").classList.remove("hidden");
    }, 450);
  }
  // 다른 파일에서 쓰는 이름
  G.handleChoiceSelect = handleChoiceSelect;
  G.renderHangulAssembleInput = renderHangulAssembleInput;
  G.renderHanjaTraceDojo = renderHanjaTraceDojo;
  G.renderNumpadInput = renderNumpadInput;
  G.startQuizQuestion = startQuizQuestion;
})();
