// 포켓몬 퀴즈 대모험 - 버튼과 기능 연결(bindEvents)
(function () {
  var G = window.PokeQuizInternal;
  // 다른 파일에서 만든 값
  var battle = G.battle;
  var checkQuizState = G.checkQuizState;
  var field = G.field;
  var modalState = G.modalState;
  var state = G.state;
  // 다른 파일의 함수 부르기
  function appendNextPokedexChunk() { return G.appendNextPokedexChunk.apply(this, arguments); }
  function closeDexModal() { return G.closeDexModal.apply(this, arguments); }
  function closeOfflinePackModal() { return G.closeOfflinePackModal.apply(this, arguments); }
  function closePwaInstallModal() { return G.closePwaInstallModal.apply(this, arguments); }
  function closeRoutineModal() { return G.closeRoutineModal.apply(this, arguments); }
  function closeShinySettingsModal() { return G.closeShinySettingsModal.apply(this, arguments); }
  function closeStampModal() { return G.closeStampModal.apply(this, arguments); }
  function closeUnitActionModal() { return G.closeUnitActionModal.apply(this, arguments); }
  function cycleVoiceMode() { return G.cycleVoiceMode.apply(this, arguments); }
  function drawField() { return G.drawField.apply(this, arguments); }
  function ensureTodayRoutine() { return G.ensureTodayRoutine.apply(this, arguments); }
  function enterBattle() { return G.enterBattle.apply(this, arguments); }
  function handleChoiceSelect() { return G.handleChoiceSelect.apply(this, arguments); }
  function openDexModal() { return G.openDexModal.apply(this, arguments); }
  function openPwaInstallModal() { return G.openPwaInstallModal.apply(this, arguments); }
  function openRoutineModal() { return G.openRoutineModal.apply(this, arguments); }
  function openShinySettingsModal() { return G.openShinySettingsModal.apply(this, arguments); }
  function openStampModal() { return G.openStampModal.apply(this, arguments); }
  function promotePendingReviewsToTodayAndOpenField() { return G.promotePendingReviewsToTodayAndOpenField.apply(this, arguments); }
  function renderLevelScreen() { return G.renderLevelScreen.apply(this, arguments); }
  function renderPokedexScreen() { return G.renderPokedexScreen.apply(this, arguments); }
  function renderProgressScreen() { return G.renderProgressScreen.apply(this, arguments); }
  function renderRoutineModal() { return G.renderRoutineModal.apply(this, arguments); }
  function resizeFieldCanvas() { return G.resizeFieldCanvas.apply(this, arguments); }
  function saveState() { return G.saveState.apply(this, arguments); }
  function setPlayerPointerTarget() { return G.setPlayerPointerTarget.apply(this, arguments); }
  function showScreen() { return G.showScreen.apply(this, arguments); }
  function syncTiersFromUnits() { return G.syncTiersFromUnits.apply(this, arguments); }
  function toggleSoundMute() { return G.toggleSoundMute.apply(this, arguments); }
  function triggerNativePwaInstall() { return G.triggerNativePwaInstall.apply(this, arguments); }
  function updateDexModalContent() { return G.updateDexModalContent.apply(this, arguments); }

  // ---------------- 이벤트 바인딩 ----------------
  function bindEvents() {
    var unlockOnce = function () {
      window.SoundFX.unlock();
      if (window.PokeBGM) window.PokeBGM.refresh();
    };
    window.addEventListener("pointerdown", unlockOnce, { passive: true });
    window.addEventListener("keydown", unlockOnce);

    // 시작 화면 플로팅 & 중앙 메뉴 + 오늘의 루틴 모달 바인딩
    document.getElementById("btn-open-routine-title").addEventListener("click", openRoutineModal);
    document.getElementById("btn-top-routine").addEventListener("click", openRoutineModal);
    document.getElementById("btn-close-routine-modal").addEventListener("click", function () {
      window.SoundFX.click();
      closeRoutineModal();
    });
    document.getElementById("routine-modal").addEventListener("click", function (e) {
      if (e.target.id === "routine-modal") closeRoutineModal();
    });
    document.getElementById("btn-routine-swap-alt").addEventListener("click", function () {
      var r = ensureTodayRoutine();
      r.altSubject = r.altSubject === "hanja" ? "english" : (state.hanjaEnabled ? "hanja" : "english");
      saveState();
      window.SoundFX.click();
      renderRoutineModal();
    });
    document.getElementById("btn-routine-toggle-mode").addEventListener("click", function () {
      state.routineActive = !state.routineActive;
      saveState();
      window.SoundFX.click();
      renderRoutineModal();
    });
    document.getElementById("btn-start-routine-run").addEventListener("click", function () {
      state.routineActive = true;
      saveState();
      window.SoundFX.click();
      closeRoutineModal();
      showScreen("field");
    });

    var btnInstallPwa = document.getElementById("btn-install-pwa");
    if (btnInstallPwa) {
      btnInstallPwa.addEventListener("click", function () {
        window.SoundFX.click();
        if (G.deferredInstallPrompt) {
          triggerNativePwaInstall();
        } else {
          openPwaInstallModal();
        }
      });
    }
    var btnNativeInstall = document.getElementById("btn-trigger-native-install");
    if (btnNativeInstall) {
      btnNativeInstall.addEventListener("click", function () {
        window.SoundFX.click();
        triggerNativePwaInstall();
      });
    }
    var btnClosePwaModal = document.getElementById("btn-close-pwa-modal");
    if (btnClosePwaModal) {
      btnClosePwaModal.addEventListener("click", function () {
        window.SoundFX.click();
        closePwaInstallModal();
        closeOfflinePackModal();
      });
    }
    var pwaModalBackdrop = document.getElementById("pwa-install-modal");
    if (pwaModalBackdrop) {
      pwaModalBackdrop.addEventListener("click", function (e) {
        if (e.target.id === "pwa-install-modal") closePwaInstallModal();
      });
    }

    document.getElementById("btn-title-sound").addEventListener("click", toggleSoundMute);
    document.getElementById("btn-title-voice").addEventListener("click", cycleVoiceMode);
    document.getElementById("btn-title-shiny").addEventListener("click", openShinySettingsModal);

    document.getElementById("btn-start-adventure").addEventListener("click", function () {
      window.SoundFX.click();
      showScreen("region");
    });
    document.getElementById("btn-open-pokedex-title").addEventListener("click", function () {
      window.SoundFX.click();
      showScreen("pokedex");
    });
    document.getElementById("btn-open-stamp-modal").addEventListener("click", openStampModal);
    document.getElementById("btn-close-stamp-modal").addEventListener("click", function () {
      window.SoundFX.click();
      closeStampModal();
    });
    document.getElementById("stamp-modal").addEventListener("click", function (e) {
      if (e.target.id === "stamp-modal") closeStampModal();
    });

    document.getElementById("btn-open-level-title").addEventListener("click", function () {
      window.SoundFX.click();
      showScreen("level");
    });
    document.getElementById("btn-open-progress-title").addEventListener("click", function () {
      window.SoundFX.click();
      showScreen("progress");
    });

    // 서브페이지(학습 수준 정하기 & 성취도) 헤더 이동
    document.getElementById("btn-level-home").addEventListener("click", function () {
      window.SoundFX.click();
      showScreen("title");
    });
    document.getElementById("btn-level-to-progress").addEventListener("click", function () {
      window.SoundFX.click();
      showScreen("progress");
    });
    document.getElementById("btn-progress-home").addEventListener("click", function () {
      window.SoundFX.click();
      showScreen("title");
    });
    document.getElementById("btn-progress-to-level").addEventListener("click", function () {
      window.SoundFX.click();
      showScreen("level");
    });

    // 학습 수준 화면 하단 유틸리티 버튼들
    document.getElementById("btn-spawn-review-now").addEventListener("click", function () {
      window.SoundFX.shinySparkle();
      promotePendingReviewsToTodayAndOpenField();
    });
    document.getElementById("btn-preview-svg-tool").addEventListener("click", function () {
      window.SoundFX.click();
      var box = document.getElementById("svg-preview-box");
      if (!box || !window.VISUAL_TEMPLATE_IDS) return;
      var allTpls = [];
      var mIds = window.VISUAL_TEMPLATE_IDS.math || [];
      var cIds = window.VISUAL_TEMPLATE_IDS.creative || [];
      for (var mi = 0; mi < mIds.length; mi++) allTpls.push({ subj: "math", id: mIds[mi] });
      for (var ci = 0; ci < cIds.length; ci++) allTpls.push({ subj: "creative", id: cIds[ci] });
      if (allTpls.length === 0) return;

      modalState.svgPreviewIdx = (modalState.svgPreviewIdx + 1) % allTpls.length;
      var target = allTpls[modalState.svgPreviewIdx];
      var sample = target.subj === "math"
        ? window.generateDynamicVisualMath(state.subjectTiers.math || 6, 202700 + modalState.svgPreviewIdx * 17, target.id)
        : window.generateDynamicVisualCreative(state.subjectTiers.creative || 6, 302700 + modalState.svgPreviewIdx * 19, target.id);

      box.classList.remove("hidden");
      box.innerHTML =
        '<div class="svg-preview-caption">🎨 교구 미리보기 (' + (modalState.svgPreviewIdx + 1) + "/" + allTpls.length + ") · " +
        (target.subj === "math" ? "🔢 수학" : "💡 창의력") + " — 정답: " + sample.answer + "</div>" +
        sample.svg +
        '<div class="svg-preview-caption">' + sample.question + "</div>";
    });
    document.getElementById("btn-toggle-interactive").addEventListener("click", function () {
      state.interactiveInputsOn = !state.interactiveInputsOn;
      saveState();
      window.SoundFX.click();
      renderLevelScreen();
    });
    document.getElementById("btn-toggle-hanja").addEventListener("click", function () {
      state.hanjaEnabled = !state.hanjaEnabled;
      saveState();
      window.SoundFX.click();
      renderLevelScreen();
    });
    document.getElementById("btn-toggle-flee").addEventListener("click", function () {
      state.fleePenaltyOn = !state.fleePenaltyOn;
      saveState();
      window.SoundFX.click();
      renderLevelScreen();
    });

    // 과목별 확인 문제 모달 & 아는 한자 모달 & 성취도 단원 클릭 모달
    document.getElementById("btn-close-check-modal").addEventListener("click", function () {
      window.SoundFX.click();
      checkQuizState.active = false;
      document.getElementById("unit-check-modal").classList.add("hidden");
    });
    document.getElementById("unit-check-modal").addEventListener("click", function (e) {
      if (e.target.id === "unit-check-modal") {
        checkQuizState.active = false;
        document.getElementById("unit-check-modal").classList.add("hidden");
      }
    });

    document.getElementById("btn-close-hanja-modal").addEventListener("click", function () {
      window.SoundFX.click();
      document.getElementById("hanja-known-modal").classList.add("hidden");
    });
    document.getElementById("hanja-known-modal").addEventListener("click", function (e) {
      if (e.target.id === "hanja-known-modal") {
        document.getElementById("hanja-known-modal").classList.add("hidden");
      }
    });

    document.getElementById("btn-unit-set-active").addEventListener("click", function () {
      if (modalState.actionSubject) {
        state.subjectUnitIdx[modalState.actionSubject] = modalState.actionUnitIdx;
        state.presetId = "custom";
        syncTiersFromUnits();
        saveState();
        window.SoundFX.correct();
        closeUnitActionModal();
        renderProgressScreen();
      }
    });
    document.getElementById("btn-unit-play-now").addEventListener("click", function () {
      var sk = modalState.actionSubject;
      var uList = (window.SUBJECT_UNITS && window.SUBJECT_UNITS[sk]) || [];
      var uObj = uList[modalState.actionUnitIdx];
      if (sk && uObj) {
        state.forcedBattleUnit = { subject: sk, unitId: uObj.id };
        closeUnitActionModal();
        enterBattle(false, false);
      }
    });
    document.getElementById("btn-unit-mark-passed").addEventListener("click", function () {
      var sk = modalState.actionSubject;
      var uList = (window.SUBJECT_UNITS && window.SUBJECT_UNITS[sk]) || [];
      var uObj = uList[modalState.actionUnitIdx];
      if (sk && uObj) {
        state.unitStatus[uObj.id] = "parent_passed";
        if (state.subjectUnitIdx[sk] === modalState.actionUnitIdx && modalState.actionUnitIdx + 1 < uList.length) {
          state.subjectUnitIdx[sk] = modalState.actionUnitIdx + 1;
          syncTiersFromUnits();
        }
        saveState();
        window.SoundFX.correct();
        closeUnitActionModal();
        renderProgressScreen();
      }
    });
    document.getElementById("btn-close-unit-action").addEventListener("click", function () {
      window.SoundFX.click();
      closeUnitActionModal();
    });
    document.getElementById("unit-action-modal").addEventListener("click", function (e) {
      if (e.target.id === "unit-action-modal") closeUnitActionModal();
    });

    // 공통 상단 바 버튼들
    document.getElementById("btn-top-home").addEventListener("click", function () {
      window.SoundFX.click();
      showScreen("title");
    });
    document.getElementById("btn-top-region").addEventListener("click", function () {
      window.SoundFX.click();
      if (state.screen === "battle") {
        showScreen("field");
      } else if (state.screen === "pokedex") {
        var back = (state.previousScreen && state.previousScreen !== "pokedex" && state.previousScreen !== "battle")
          ? state.previousScreen
          : "title";
        showScreen(back);
      } else {
        showScreen("region");
      }
    });
    document.getElementById("btn-top-pokedex").addEventListener("click", function () {
      window.SoundFX.click();
      showScreen("pokedex");
    });
    document.getElementById("btn-level-settings").addEventListener("click", function () {
      window.SoundFX.click();
      showScreen("level");
    });
    document.getElementById("btn-voice-mode").addEventListener("click", cycleVoiceMode);
    document.getElementById("btn-speak-question").addEventListener("click", function () {
      if (battle.active && battle.stage === "quiz") {
        window.SoundFX.speakQuestion(battle.quizzes[battle.quizIndex], true);
      }
    });
    document.getElementById("btn-trace-exit-battle").addEventListener("click", function () {
      window.SoundFX.click();
      document.getElementById("screen-battle").classList.remove("hanja-trace-mode");
      showScreen("field");
    });
    document.getElementById("btn-modal-speak-flavor").addEventListener("click", function () {
      if (modalState.pokemon && typeof window.getPokemonKoreanFlavor === "function") {
        window.SoundFX.speakKoreanText(modalState.pokemon.name + ". " + window.getPokemonKoreanFlavor(modalState.pokemon));
      }
    });
    document.getElementById("btn-shiny-settings").addEventListener("click", openShinySettingsModal);
    document.getElementById("btn-close-shiny-modal").addEventListener("click", function () {
      window.SoundFX.click();
      closeShinySettingsModal();
    });
    document.getElementById("shiny-modal").addEventListener("click", function (e) {
      if (e.target.id === "shiny-modal") closeShinySettingsModal();
    });
    document.getElementById("btn-sound-toggle").addEventListener("click", toggleSoundMute);

    document.getElementById("btn-result-open-3d").addEventListener("click", function () {
      if (battle.pokemon) openDexModal(battle.pokemon, true);
    });
    document.getElementById("btn-battle-finish").addEventListener("click", function () {
      window.SoundFX.click();
      showScreen("field");
    });

    document.getElementById("filter-btn-all").addEventListener("click", function () {
      window.SoundFX.click();
      state.pokedexFilter = "all";
      renderPokedexScreen();
    });
    document.getElementById("filter-btn-caught").addEventListener("click", function () {
      window.SoundFX.click();
      state.pokedexFilter = "caught";
      renderPokedexScreen();
    });
    document.getElementById("filter-btn-evolvable").addEventListener("click", function () {
      window.SoundFX.click();
      state.pokedexFilter = "evolvable";
      renderPokedexScreen();
    });
    document.getElementById("filter-btn-shiny").addEventListener("click", function () {
      window.SoundFX.click();
      state.pokedexFilter = "shiny";
      renderPokedexScreen();
    });
    document.getElementById("pokedex-gen-select").addEventListener("change", function () {
      window.SoundFX.click();
      state.pokedexGen = Number(this.value) || 0;
      renderPokedexScreen();
    });
    document.getElementById("pokedex-scroll").addEventListener("scroll", function () {
      if (this.scrollTop + this.clientHeight >= this.scrollHeight - 260) appendNextPokedexChunk();
    });
    document.getElementById("btn-empty-go-region").addEventListener("click", function () {
      window.SoundFX.click();
      showScreen("region");
    });

    document.getElementById("btn-modal-toggle-3d").addEventListener("click", function () {
      window.SoundFX.click();
      modalState.showing3d = !modalState.showing3d;
      updateDexModalContent();
    });
    document.getElementById("btn-modal-toggle-shiny").addEventListener("click", function () {
      window.SoundFX.click();
      modalState.showingShiny = !modalState.showingShiny;
      updateDexModalContent();
    });
    document.getElementById("btn-close-modal").addEventListener("click", function () {
      window.SoundFX.click();
      closeDexModal();
    });
    document.getElementById("dex-modal").addEventListener("click", function (e) {
      if (e.target.id === "dex-modal") closeDexModal();
    });

    var canvas = document.getElementById("field-canvas");
    field.canvas = canvas;
    field.ctx = canvas.getContext("2d");

    canvas.addEventListener("pointerdown", function (e) {
      field.pointerDown = true;
      setPlayerPointerTarget(e.clientX, e.clientY);
    });
    canvas.addEventListener("pointermove", function (e) {
      if (field.pointerDown) setPlayerPointerTarget(e.clientX, e.clientY);
    });
    canvas.addEventListener("mousedown", function (e) {
      field.pointerDown = true;
      setPlayerPointerTarget(e.clientX, e.clientY);
    });
    canvas.addEventListener("click", function (e) {
      setPlayerPointerTarget(e.clientX, e.clientY);
    });
    canvas.addEventListener("touchstart", function (e) {
      if (e.touches && e.touches[0]) setPlayerPointerTarget(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    canvas.addEventListener("touchmove", function (e) {
      if (e.touches && e.touches[0]) setPlayerPointerTarget(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    window.addEventListener("pointerup", function () { field.pointerDown = false; });
    window.addEventListener("mouseup", function () { field.pointerDown = false; });

    window.addEventListener("resize", function () {
      if (state.screen === "field") {
        resizeFieldCanvas();
        drawField();
      }
    });

    window.addEventListener("keydown", function (e) {
      if (state.screen === "field") {
        if (
          e.code === "ArrowUp" || e.code === "ArrowDown" ||
          e.code === "ArrowLeft" || e.code === "ArrowRight" ||
          e.code === "KeyW" || e.code === "KeyA" || e.code === "KeyS" || e.code === "KeyD"
        ) {
          e.preventDefault();
          field.keys[e.code] = true;
        }
      } else if (state.screen === "battle") {
        var activeQuiz = (battle.stage === "quiz" && battle.quizzes[battle.quizIndex]) ? battle.quizzes[battle.quizIndex] : null;
        if (activeQuiz && activeQuiz.inputType === "numpad") {
          var mDigit = e.code.match(/^(?:Digit|Numpad)(\d)$/);
          if (mDigit) {
            e.preventDefault();
            var kBtn = document.querySelector('.numpad-key-btn[data-digit="' + mDigit[1] + '"]');
            if (kBtn) kBtn.click();
            return;
          }
          if (e.code === "Backspace") {
            e.preventDefault();
            var backBtn = document.getElementById("btn-numpad-back");
            if (backBtn) backBtn.click();
            return;
          }
          if (e.code === "Enter" || e.code === "NumpadEnter") {
            e.preventDefault();
            var subBtn = document.getElementById("btn-numpad-submit");
            if (subBtn) subBtn.click();
            return;
          }
        }
        var digitMap = {
          Digit1: 0, Numpad1: 0,
          Digit2: 1, Numpad2: 1,
          Digit3: 2, Numpad3: 2,
          Digit4: 3, Numpad4: 3
        };
        if ((!activeQuiz || !activeQuiz.inputType || activeQuiz.inputType === "choice") && digitMap.hasOwnProperty(e.code)) {
          e.preventDefault();
          handleChoiceSelect(digitMap[e.code]);
        } else if ((e.code === "Enter" || e.code === "Space") && battle.stage === "result") {
          var finishBtn = document.getElementById("btn-battle-finish");
          if (finishBtn && !finishBtn.classList.contains("hidden")) {
            e.preventDefault();
            finishBtn.click();
          }
        }
      } else if (e.code === "Escape") {
        closeStampModal();
        closeDexModal();
        closeShinySettingsModal();
        closeUnitActionModal();
        closeRoutineModal();
        closePwaInstallModal();
        document.getElementById("unit-check-modal").classList.add("hidden");
        document.getElementById("hanja-known-modal").classList.add("hidden");
      }
    });

    window.addEventListener("keyup", function (e) {
      if (field.keys[e.code]) delete field.keys[e.code];
    });
  }
  // 다른 파일에서 쓰는 이름
  G.bindEvents = bindEvents;
})();
