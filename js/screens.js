// 포켓몬 퀴즈 대모험 - 화면 전환, 상단 바, 시작 화면, 성취도 화면
(function () {
  var G = window.PokeQuizInternal;
  // 다른 파일에서 만든 값
  var CREATIVE_DIFF_LABELS = G.CREATIVE_DIFF_LABELS;
  var GYM_TITLES_BY_REGION = G.GYM_TITLES_BY_REGION;
  var POKEMON_BY_ID = G.POKEMON_BY_ID;
  var STAGE_PRESET_DEFS = G.STAGE_PRESET_DEFS;
  var battle = G.battle;
  var modalState = G.modalState;
  var state = G.state;
  // 다른 파일의 함수 부르기
  function addDaysLocalStr() { return G.addDaysLocalStr.apply(this, arguments); }
  function applyPokemonImage() { return G.applyPokemonImage.apply(this, arguments); }
  function countUnitCorrect() { return G.countUnitCorrect.apply(this, arguments); }
  function formatShortDate() { return G.formatShortDate.apply(this, arguments); }
  function getActiveReviewEntries() { return G.getActiveReviewEntries.apply(this, arguments); }
  function getCaughtCount() { return G.getCaughtCount.apply(this, arguments); }
  function getRoutineSummary() { return G.getRoutineSummary.apply(this, arguments); }
  function getShinyCaughtCount() { return G.getShinyCaughtCount.apply(this, arguments); }
  function getSubjectStage() { return G.getSubjectStage.apply(this, arguments); }
  function getTodayLocalStr() { return G.getTodayLocalStr.apply(this, arguments); }
  function getUnitTargetCount() { return G.getUnitTargetCount.apply(this, arguments); }
  function isCaught() { return G.isCaught.apply(this, arguments); }
  function isLateSubjectOn() { return G.isLateSubjectOn.apply(this, arguments); }
  function isShinyCaught() { return G.isShinyCaught.apply(this, arguments); }
  function lateSubjects() { return G.lateSubjects.apply(this, arguments); }
  function renderLevelScreen() { return G.renderLevelScreen.apply(this, arguments); }
  function renderPokedexScreen() { return G.renderPokedexScreen.apply(this, arguments); }
  function renderQuestionAndChoices() { return G.renderQuestionAndChoices.apply(this, arguments); }
  function renderRegionScreen() { return G.renderRegionScreen.apply(this, arguments); }
  function resolveActiveBattleRegion() { return G.resolveActiveBattleRegion.apply(this, arguments); }
  function saveState() { return G.saveState.apply(this, arguments); }
  function startFieldScreen() { return G.startFieldScreen.apply(this, arguments); }
  function stopFieldLoop() { return G.stopFieldLoop.apply(this, arguments); }
  function subjectBadge() { return G.subjectBadge.apply(this, arguments); }
  function syncTiersFromUnits() { return G.syncTiersFromUnits.apply(this, arguments); }

  // ---------------- 화면 전환 & 상단 바 ----------------
  function clearBattleTimers() {
    while (battle.timers.length > 0) clearTimeout(battle.timers.pop());
  }

  function scheduleBattleTimer(fn, ms) {
    var id = setTimeout(fn, ms);
    battle.timers.push(id);
    return id;
  }

  function showScreen(screenName) {
    if (state.screen !== screenName && state.screen !== "pokedex" && state.screen !== "level" && state.screen !== "progress") {
      state.previousScreen = state.screen;
    }
    if (screenName !== "field") stopFieldLoop();
    if (screenName !== "battle") {
      battle.active = false;
      clearBattleTimers();
      window.SoundFX.stopSpeech();
    }

    state.screen = screenName;
    var screens = document.querySelectorAll(".screen");
    for (var i = 0; i < screens.length; i++) {
      screens[i].classList.remove("active");
    }
    var target = document.getElementById("screen-" + screenName);
    if (target) target.classList.add("active");

    updateTopBar();
    if (window.PokeBGM) window.PokeBGM.setScene(screenName, state.regionId);

    if (screenName === "title") {
      renderTitleScreen();
    } else if (screenName === "level") {
      renderLevelScreen();
    } else if (screenName === "progress") {
      renderProgressScreen();
    } else if (screenName === "region") {
      renderRegionScreen();
    } else if (screenName === "field") {
      startFieldScreen();
    } else if (screenName === "pokedex") {
      renderPokedexScreen();
    }
  }

  function getVoiceModeButtonLabel() {
    if (state.voiceMode === "touch") return "👆 터치음성";
    if (state.voiceMode === "auto") return "🔊 자동음성";
    return "👨‍👩‍👧 부모동반";
  }

  function cycleVoiceMode() {
    var order = ["parent", "touch", "auto"];
    var next = order[(order.indexOf(state.voiceMode) + 1) % order.length];
    state.voiceMode = next;
    window.SoundFX.setVoiceMode(next);
    window.SoundFX.click();
    saveState();
    updateTopBar();
    if (state.screen === "title") renderTitleScreen();
    if (state.screen === "battle" && battle.stage === "quiz") {
      var curQ = battle.quizzes[battle.quizIndex];
      renderQuestionAndChoices(
        window.QUIZ_CATEGORIES[curQ.subject || curQ.category] || { name: "퀴즈", emoji: "⭐", color: "#42a5f5" },
        curQ.question,
        battle.currentChoiceList,
        battle.disabledIndices,
        document.getElementById("battle-feedback").textContent,
        curQ
      );
      if (next === "auto") window.SoundFX.speakQuestion(curQ, false);
    }
  }

  function toggleSoundMute() {
    state.soundOn = !state.soundOn;
    window.SoundFX.setEnabled(state.soundOn);
    if (window.PokeBGM) window.PokeBGM.refresh();
    if (state.soundOn) window.SoundFX.click();
    saveState();
    updateTopBar();
    if (state.screen === "title") renderTitleScreen();
  }

  function updateTopBar() {
    var topBar = document.getElementById("main-top-bar");
    var isHanjaTraceNow = (
      state.screen === "battle" &&
      battle.active &&
      battle.stage === "quiz" &&
      battle.quizzes[battle.quizIndex] &&
      battle.quizzes[battle.quizIndex].inputType === "hanja_trace"
    );
    // 시작/학습수준/성취도 화면 및 한자 전체화면 따라쓰기 도장에서는 상단 바 자동 숨김!
    if (state.screen === "title" || state.screen === "level" || state.screen === "progress" || isHanjaTraceNow) {
      topBar.classList.add("hidden");
      return;
    }
    topBar.classList.remove("hidden");

    var btnHome = document.getElementById("btn-top-home");
    var btnRegion = document.getElementById("btn-top-region");
    var btnPokedex = document.getElementById("btn-top-pokedex");
    var btnShinyRate = document.getElementById("btn-shiny-settings");
    var btnLevel = document.getElementById("btn-level-settings");
    var btnVoice = document.getElementById("btn-voice-mode");
    var centerLabel = document.getElementById("top-center-label");
    var soundBtn = document.getElementById("btn-sound-toggle");

    var caughtCnt = getCaughtCount();
    var shinyCnt = getShinyCaughtCount();
    var totalCnt = window.POKEMON_DATA.length;
    var dueCnt = getActiveReviewEntries(true).length;

    var rSum = getRoutineSummary();
    var btnTopRoutine = document.getElementById("btn-top-routine");
    if (btnTopRoutine) {
      btnTopRoutine.textContent = rSum.completed
        ? "📅 루틴 완료!"
        : ("📅 루틴 " + rSum.totalDone + "/" + rSum.totalTarget);
      btnTopRoutine.classList.toggle("hidden", state.screen === "battle");
    }

    soundBtn.textContent = state.soundOn ? "🔊 소리 켜짐" : "🔇 소리 꺼짐";
    soundBtn.classList.toggle("muted", !state.soundOn);
    btnVoice.textContent = getVoiceModeButtonLabel();
    btnLevel.textContent = dueCnt > 0 ? ("🌈 복습(" + dueCnt + ")") : "⚙️ 학습 수준";

    if (state.screen === "battle") {
      btnHome.classList.add("hidden");
      btnRegion.classList.remove("hidden");
      btnRegion.textContent = "🏃 도망가기";
      btnPokedex.classList.add("hidden");
      btnShinyRate.classList.add("hidden");
      btnLevel.classList.add("hidden");
      centerLabel.textContent = battle.isReview
        ? "🌈 오답 복습 몬스터볼!"
        : (battle.isGold ? "✨ 황금 몬스터볼 배틀!" : (GYM_TITLES_BY_REGION[resolveActiveBattleRegion()] || "⚔️ 포켓몬 체육관 배틀!"));
      return;
    }

    btnHome.classList.remove("hidden");
    btnShinyRate.classList.remove("hidden");
    btnLevel.classList.remove("hidden");

    if (state.screen === "pokedex") {
      btnRegion.classList.remove("hidden");
      btnRegion.textContent = "↩ 돌아가기";
      btnPokedex.classList.add("hidden");
      centerLabel.textContent =
        "📖 전국도감 (" + caughtCnt + " / " + totalCnt + (shinyCnt > 0 ? " · ✨" + shinyCnt : "") + ")";
      return;
    }

    btnPokedex.classList.remove("hidden");
    btnPokedex.textContent = "📖 도감 (" + caughtCnt + ")";

    if (state.screen === "region") {
      btnRegion.classList.add("hidden");
      centerLabel.textContent = "🗺️ 어디로 모험을 떠날까요?";
    } else if (state.screen === "field") {
      var r = window.POKEMON_REGIONS[state.regionId];
      btnRegion.classList.remove("hidden");
      btnRegion.textContent = "🗺️ 지역 바꾸기";
      centerLabel.textContent =
        r.emoji + " " + r.name + " · 도감 " + caughtCnt + "/" + totalCnt +
        (state.shinyBoostBattles > 0 ? " · 🍀부스트" + state.shinyBoostBattles : "");
    }
  }

  // ---------------- 1. 시작 화면 (참조 4030.png) & 출석 도장 모달 (참조 4031.png) ----------------
  function renderTitleFloatingMons() {
    var caughtIds = Object.keys(state.caught).map(Number).filter(Boolean);
    // 기본 6개 슬롯: 좌측 2개는 항상 반갑게 맞이하는 컬러 마스코트(잡은 포켓몬이 있으면 내가 잡은 포켓몬 우선!), 나머지 4개는 잡았으면 컬러·못 잡았으면 신비로운 실루엣!
    var defaultIds = [25, 7, 1, 4, 133, 39];
    var elIds = [
      "title-mascot-25",
      "title-mascot-7",
      "title-mascot-1",
      "title-mascot-4",
      "title-mascot-133",
      "title-mascot-39"
    ];

    for (var i = 0; i < elIds.length; i++) {
      var el = document.getElementById(elIds[i]);
      if (!el) continue;
      var pid = (i < caughtIds.length) ? caughtIds[caughtIds.length - 1 - i] : defaultIds[i];
      var poke = POKEMON_BY_ID[pid] || POKEMON_BY_ID[defaultIds[i]];
      if (!poke) continue;
      var showInColor = (i < 2) || isCaught(poke.id);
      el.classList.toggle("is-wild-silhouette", !showInColor);
      applyPokemonImage(el, poke, showInColor && isShinyCaught(poke.id));
    }
  }

  function renderTitleScreen() {
    renderTitleFloatingMons();

    var totalCaught = getCaughtCount();
    var totalDex = window.POKEMON_DATA.length;
    document.getElementById("title-dex-count").textContent = totalCaught + "/" + totalDex;
    var tShiny = document.getElementById("btn-title-shiny");
    if (tShiny) tShiny.textContent = state.shinyMode === "go" ? "✨ 이로치(GO급)" : (state.shinyMode === "classic" ? "✨ 이로치(원작)" : "✨ 이로치(아이)");
    document.getElementById("stamp-total-count").textContent = state.stamps.length + "개";

    var levelLabel = "정하기";
    if (STAGE_PRESET_DEFS[state.presetId]) {
      levelLabel = STAGE_PRESET_DEFS[state.presetId].title;
    } else {
      levelLabel = "맞춤 설정";
    }
    document.getElementById("title-level-status").textContent = levelLabel;

    var dueCnt = getActiveReviewEntries(true).length;
    var tagline = document.getElementById("title-tagline-pill");
    if (dueCnt > 0) {
      tagline.textContent = "🌈 오늘 복습 문제 " + dueCnt + "개가 기다려요! 모험을 시작해 볼까요?";
    } else if (state.shinyBoostBattles > 0) {
      tagline.textContent = "🍀 복습 완료 보너스! 다음 " + state.shinyBoostBattles + "번 색이 다른 포켓몬 확률 대폭 상승!";
    } else {
      tagline.textContent = "문제를 풀고 포켓몬 친구를 모으자!";
    }

    var soundCorner = document.getElementById("btn-title-sound");
    soundCorner.textContent = state.soundOn ? "🔊" : "🔇";
    soundCorner.classList.toggle("muted", !state.soundOn);

    var voiceCorner = document.getElementById("btn-title-voice");
    voiceCorner.textContent = getVoiceModeButtonLabel();

    var routineCorner = document.getElementById("btn-open-routine-title");
    if (routineCorner) {
      var rSum = getRoutineSummary();
      routineCorner.textContent = rSum.completed
        ? "📅 오늘의 루틴 완료! 🎉"
        : ("📅 오늘의 루틴 " + rSum.totalDone + "/" + rSum.totalTarget);
    }
  }

  function openStampModal() {
    window.SoundFX.click();
    document.getElementById("stamp-modal-count").textContent = state.stamps.length + "개";
    var todayBadge = document.getElementById("stamp-today-badge");
    todayBadge.classList.toggle("hidden", !state.justStampedToday);

    var grid = document.getElementById("stamp-grid");
    var recent = state.stamps.slice(-10);
    var html = "";
    for (var i = 0; i < 10; i++) {
      if (i < recent.length) {
        html +=
          '<div class="stamp-circle stamped" data-date="' + recent[i] + '">' +
          '<span class="star">★</span>' +
          '<span class="dt">' + formatShortDate(recent[i]) + "</span>" +
          "</div>";
      } else {
        html += '<div class="stamp-circle empty"></div>';
      }
    }
    grid.innerHTML = html;
    document.getElementById("stamp-modal").classList.remove("hidden");
  }

  function closeStampModal() {
    document.getElementById("stamp-modal").classList.add("hidden");
  }

  // ---------------- 3. 성취도 전용 화면 (참조 4033.png 4열 대시보드) ----------------
  function renderProgressScreen() {
    syncTiersFromUnits();

    // 상단 창의력 요약 배지
    var creLogs = state.attempts.filter(function (a) { return a.subject === "creative"; });
    var creDiffLabel = CREATIVE_DIFF_LABELS[state.creativeDiff] || CREATIVE_DIFF_LABELS.easy;
    var creAccText = creLogs.length > 0
      ? ("정답률 " + Math.round((creLogs.filter(function (a) { return a.correct; }).length / creLogs.length) * 100) + "%")
      : "기록 없음";
    document.getElementById("progress-creative-summary").textContent =
      "💡 창의력(" + creDiffLabel + "): " + creAccText;

    var grid = document.getElementById("progress-columns-grid");
    var cols = [
      { key: "korean", title: "📝 국어" },
      { key: "math", title: "🔢 수학" },
      { key: "english", title: "🔤 영어" },
      { key: "hanja", title: "漢 한자" }
    ];
    lateSubjects().filter(isLateSubjectOn).forEach(function (lk, li) { cols.splice(2 + li, 0, { key: lk, title: subjectBadge(lk) }); });
    grid.classList.toggle("cols-many", cols.length > 4);

    var todayIso = getTodayLocalStr();
    var twoWeeksAgoIso = addDaysLocalStr(todayIso, -14);
    var html = "";

    for (var c = 0; c < cols.length; c++) {
      var col = cols[c];
      var sk = col.key;
      var uList = (window.SUBJECT_UNITS && window.SUBJECT_UNITS[sk]) || [];
      var activeIdx = state.subjectUnitIdx[sk] || 0;

      // 최근 2주 기록 계산
      var recentLogs = state.attempts.filter(function (a) {
        return a.subject === sk && (!a.date || a.date >= twoWeeksAgoIso);
      });
      var recentLabel = recentLogs.length > 0
        ? ("최근 2주 정답률 " + Math.round((recentLogs.filter(function (a) { return a.correct; }).length / recentLogs.length) * 100) + "% (" + recentLogs.length + "문항)")
        : "최근 2주 기록 없음";
      var colStage = (sk !== "hanja" && window.getGradeStage) ? window.getGradeStage(getSubjectStage(sk)) : null;
      if (colStage) recentLabel = colStage.label + " · " + recentLabel;

      var unitsHtml = "";
      for (var u = 0; u < uList.length; u++) {
        var unit = uList[u];
        var st = state.unitStatus[unit.id] || "";
        var solved = countUnitCorrect(sk, unit.id);
        var targetCnt = getUnitTargetCount(sk, unit.id);
        var pct = Math.min(100, Math.round((solved / targetCnt) * 100));

        var icon = "○";
        var statusTxt = "앞으로 배울 단원";
        var cardCls = "prog-unit-card";

        if (u === activeIdx) {
          icon = "▶";
          statusTxt = "배우는 중" + (solved > 0 ? (" (" + solved + "/" + targetCnt + ")") : "");
          cardCls += " active-learning";
        } else if (st === "completed") {
          icon = "✅";
          statusTxt = "풀어서 마침";
          cardCls += " completed-unit";
        } else if (st === "checked") {
          icon = "🔍";
          statusTxt = "확인 문제로 통과";
          cardCls += " completed-unit";
        } else if (st === "parent_passed") {
          icon = "👤";
          statusTxt = "보호자가 통과 처리";
          cardCls += " completed-unit";
        } else if (u < activeIdx) {
          icon = "🔍";
          statusTxt = "이전 단계 통과";
          cardCls += " completed-unit";
        }

        unitsHtml +=
          '<button type="button" class="' + cardCls + '" data-subj="' + sk + '" data-uidx="' + u + '">' +
          '<div class="prog-unit-top"><span>' + icon + "</span><span>" + unit.title + "</span></div>" +
          '<div class="prog-unit-status">' + statusTxt + "</div>" +
          (u === activeIdx
            ? ('<div class="prog-bar-track"><div class="prog-bar-fill" style="width:' + Math.max(8, pct) + '%"></div></div>')
            : "") +
          "</button>";
      }

      // 하단 영역별 정답률 (4033.png 하단 구조)
      var domList = (window.SUBJECT_DOMAINS_LIST && window.SUBJECT_DOMAINS_LIST[sk]) || [];
      var domHtml = '<div class="prog-domain-footer"><div class="prog-domain-heading">영역별 정답률</div>';
      for (var d = 0; d < domList.length; d++) {
        var domName = domList[d];
        var dLogs = state.attempts.filter(function (a) { return a.subject === sk && a.domain === domName; });
        var dVal = dLogs.length > 0
          ? (Math.round((dLogs.filter(function (a) { return a.correct; }).length / dLogs.length) * 100) + "%")
          : "아직 없음";
        domHtml += '<div class="prog-domain-row"><span>' + domName + "</span><span>" + dVal + "</span></div>";
      }
      domHtml += "</div>";

      html +=
        '<div class="prog-col">' +
        '<div class="prog-col-header ' + sk + '">' +
        '<div class="prog-col-title">' + col.title + "</div>" +
        '<div class="prog-col-recent">' + recentLabel + "</div>" +
        "</div>" +
        '<div class="prog-unit-list">' + unitsHtml + "</div>" +
        domHtml +
        "</div>";
    }

    grid.innerHTML = html;

    var uCards = grid.querySelectorAll(".prog-unit-card");
    for (var k = 0; k < uCards.length; k++) {
      uCards[k].addEventListener("click", function () {
        var sk = this.getAttribute("data-subj");
        var uIdx = Number(this.getAttribute("data-uidx"));
        openUnitActionModal(sk, uIdx);
      });
    }
  }

  function openUnitActionModal(subj, uIdx) {
    var uList = (window.SUBJECT_UNITS && window.SUBJECT_UNITS[subj]) || [];
    var uObj = uList[uIdx];
    if (!uObj) return;
    modalState.actionSubject = subj;
    modalState.actionUnitIdx = uIdx;
    window.SoundFX.click();
    document.getElementById("unit-action-title").textContent = uObj.title;
    document.getElementById("unit-action-desc").textContent = uObj.desc;
    document.getElementById("unit-action-modal").classList.remove("hidden");
  }

  function closeUnitActionModal() {
    document.getElementById("unit-action-modal").classList.add("hidden");
  }
  // 다른 파일에서 쓰는 이름
  G.clearBattleTimers = clearBattleTimers;
  G.closeStampModal = closeStampModal;
  G.closeUnitActionModal = closeUnitActionModal;
  G.cycleVoiceMode = cycleVoiceMode;
  G.openStampModal = openStampModal;
  G.renderProgressScreen = renderProgressScreen;
  G.renderTitleScreen = renderTitleScreen;
  G.scheduleBattleTimer = scheduleBattleTimer;
  G.showScreen = showScreen;
  G.toggleSoundMute = toggleSoundMute;
  G.updateTopBar = updateTopBar;
})();
