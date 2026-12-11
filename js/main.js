// 포켓몬 퀴즈 대모험 - 시작(init)과 시험용 기능 window.PokeQuizGame
(function () {
  var G = window.PokeQuizInternal;
  // 다른 파일에서 만든 값
  var GYM_TITLES_BY_REGION = G.GYM_TITLES_BY_REGION;
  var POKEMON_BY_ID = G.POKEMON_BY_ID;
  var battle = G.battle;
  var field = G.field;
  var modalState = G.modalState;
  var offlinePackState = G.offlinePackState;
  var state = G.state;
  // 다른 파일의 함수 부르기
  function applyAnimeThemeBackgrounds() { return G.applyAnimeThemeBackgrounds.apply(this, arguments); }
  function attachHorizontalDragSlider() { return G.attachHorizontalDragSlider.apply(this, arguments); }
  function auditOfflineSpriteCache() { return G.auditOfflineSpriteCache.apply(this, arguments); }
  function bindEvents() { return G.bindEvents.apply(this, arguments); }
  function checkAttendanceToday() { return G.checkAttendanceToday.apply(this, arguments); }
  function cloneQuestionForBattle() { return G.cloneQuestionForBattle.apply(this, arguments); }
  function downloadOfflineSpritePack() { return G.downloadOfflineSpritePack.apply(this, arguments); }
  function ensureTodayRoutine() { return G.ensureTodayRoutine.apply(this, arguments); }
  function findUnitIdxForTier() { return G.findUnitIdxForTier.apply(this, arguments); }
  function formatBattlePokemonDisplayName() { return G.formatBattlePokemonDisplayName.apply(this, arguments); }
  function getBattleCatchRate() { return G.getBattleCatchRate.apply(this, arguments); }
  function getOwnedCount() { return G.getOwnedCount.apply(this, arguments); }
  function getPartnerPokemon() { return G.getPartnerPokemon.apply(this, arguments); }
  function getShinyOwnedCount() { return G.getShinyOwnedCount.apply(this, arguments); }
  function getTodayLocalStr() { return G.getTodayLocalStr.apply(this, arguments); }
  function handleLaunchShortcutAction() { return G.handleLaunchShortcutAction.apply(this, arguments); }
  function initImageProviders() { return G.initImageProviders.apply(this, arguments); }
  function initOfflineSpriteSystem() { return G.initOfflineSpriteSystem.apply(this, arguments); }
  function initPwaSupport() { return G.initPwaSupport.apply(this, arguments); }
  function initSaveManageEvents() { return G.initSaveManageEvents.apply(this, arguments); }
  function isPartnerSelectable() { return G.isPartnerSelectable.apply(this, arguments); }
  function isRunningStandalonePwa() { return G.isRunningStandalonePwa.apply(this, arguments); }
  function josa() { return G.josa.apply(this, arguments); }
  function loadState() { return G.loadState.apply(this, arguments); }
  function openDexModal() { return G.openDexModal.apply(this, arguments); }
  function openOfflinePackModal() { return G.openOfflinePackModal.apply(this, arguments); }
  function openPartnerSelectModal() { return G.openPartnerSelectModal.apply(this, arguments); }
  function openRoutineModal() { return G.openRoutineModal.apply(this, arguments); }
  function openSaveManageModal() { return G.openSaveManageModal.apply(this, arguments); }
  function pickLearningQuizzes() { return G.pickLearningQuizzes.apply(this, arguments); }
  function populateGenerationSelect() { return G.populateGenerationSelect.apply(this, arguments); }
  function pruneExpiredSpecialForms() { return G.pruneExpiredSpecialForms.apply(this, arguments); }
  function refreshCurrentScreenViews() { return G.refreshCurrentScreenViews.apply(this, arguments); }
  function renderBattleView() { return G.renderBattleView.apply(this, arguments); }
  function renderPokedexScreen() { return G.renderPokedexScreen.apply(this, arguments); }
  function renderTypeBadgesHtml() { return G.renderTypeBadgesHtml.apply(this, arguments); }
  function resetLearningProgressOnly() { return G.resetLearningProgressOnly.apply(this, arguments); }
  function resetSaveData() { return G.resetSaveData.apply(this, arguments); }
  function restoreFromIndexedDbIfEmpty() { return G.restoreFromIndexedDbIfEmpty.apply(this, arguments); }
  function saveState() { return G.saveState.apply(this, arguments); }
  function setPartnerPokemon() { return G.setPartnerPokemon.apply(this, arguments); }
  function showScreen() { return G.showScreen.apply(this, arguments); }
  function spawnBall() { return G.spawnBall.apply(this, arguments); }
  function startQuizQuestion() { return G.startQuizQuestion.apply(this, arguments); }
  function startSpecialFormCountdownLoop() { return G.startSpecialFormCountdownLoop.apply(this, arguments); }
  function updateDexModalContent() { return G.updateDexModalContent.apply(this, arguments); }
  function updateFieldHintBar() { return G.updateFieldHintBar.apply(this, arguments); }
  function updatePartnerButtonsUI() { return G.updatePartnerButtonsUI.apply(this, arguments); }

  function init() {
    applyAnimeThemeBackgrounds();
    loadState();
    pruneExpiredSpecialForms(true);
    startSpecialFormCountdownLoop();
    ensureTodayRoutine();
    window.SoundFX.setEnabled(state.soundOn);
    window.SoundFX.setVoiceMode(state.voiceMode);
    checkAttendanceToday();
    populateGenerationSelect();
    initImageProviders();
    bindEvents();
    attachHorizontalDragSlider(document.getElementById("main-top-bar"));
    attachHorizontalDragSlider(document.querySelector(".pokedex-toolbar .filter-tabs"));
    initPwaSupport();
    initOfflineSpriteSystem();
    updatePartnerButtonsUI();   // 저장된 파트너 이름을 시작 화면 버튼에 바로 보여 준다
    (function initPartnerEvents() {
      var btnTitleP = document.getElementById("btn-open-partner-title");
      if (btnTitleP) btnTitleP.addEventListener("click", openPartnerSelectModal);
      var btnTopP = document.getElementById("btn-top-partner");
      if (btnTopP) btnTopP.addEventListener("click", openPartnerSelectModal);
      var btnBattleP = document.getElementById("btn-battle-change-partner");
      if (btnBattleP) btnBattleP.addEventListener("click", function () {
        if (battle.locked && battle.stage === "catching") return;
        openPartnerSelectModal();
      });
      var btnCloseP = document.getElementById("btn-close-partner-modal");
      var modalP = document.getElementById("partner-select-modal");
      if (btnCloseP && modalP) {
        btnCloseP.addEventListener("click", function () {
          window.SoundFX.click();
          modalP.classList.add("hidden");
        });
        modalP.addEventListener("click", function (ev) {
          if (ev.target === modalP) modalP.classList.add("hidden");
        });
      }
      var btnDexSetP = document.getElementById("btn-modal-set-partner");
      if (btnDexSetP) {
        btnDexSetP.addEventListener("click", function () {
          var poke = modalState.pokemon;
          if (!poke || !isPartnerSelectable(poke.id)) return;
          var wantShiny = !!(modalState.showingShiny && getShinyOwnedCount(poke.id) >= 1);
          setPartnerPokemon(poke.id, wantShiny);
          window.SoundFX.evolveFanfare();
          modalState.justEvolvedMsg = "🤝 " + (wantShiny ? "✨색이 다른 " : "") + poke.name + josa(poke.name, "이/가") + " 내 배틀 파트너로 설정되었어요!";
          updateDexModalContent();
          if (state.screen === "pokedex") renderPokedexScreen();
        });
      }
    })();
        initSaveManageEvents();
    restoreFromIndexedDbIfEmpty(function (restored) { if (restored) refreshCurrentScreenViews(); });
    if (!handleLaunchShortcutAction()) {
      showScreen("title");
    }
  }

  window.PokeQuizGame = {
    resetSaveData: resetSaveData,
    getState: function () { return state; },
    getField: function () { return field; },
    getBattle: function () { return battle; },
    setFleePenaltyOn: function (flag) {
      state.fleePenaltyOn = !!flag;
      saveState();
    },
    setSubjectTier: function (subj, tier) {
      if (state.subjectTiers.hasOwnProperty(subj)) {
        state.subjectTiers[subj] = Math.max(1, Math.min(10, Number(tier) || 4));
        if (window.SUBJECT_UNITS && window.SUBJECT_UNITS[subj]) {
          state.subjectUnitIdx[subj] = findUnitIdxForTier(subj, state.subjectTiers[subj]);
        }
        state.presetId = "custom";
        saveState();
      }
    },
    promoteAllReviewsToToday: function () {
      var today = getTodayLocalStr();
      var keys = Object.keys(state.reviewQueue || {});
      for (var i = 0; i < keys.length; i++) {
        if (state.reviewQueue[keys[i]] && !state.reviewQueue[keys[i]].graduated) {
          state.reviewQueue[keys[i]].dueDate = today;
        }
      }
      saveState();
    },
    forceShinyOnNextBattle: function () { state.forceShinyNext = true; },
    forceVisualSubjectNext: function (subj) { state.forceVisualSubj = subj || "math"; },
    forceInputTypeNext: function (inputType) { state.forceInputTypeNext = inputType || ""; },
    grantEvoItems: function (candy, stones) {
      state.evoCandy += Number(candy || 0);
      state.evoStones += Number(stones || 0);
      saveState();
    },
    openDexForPokemon: function (pokeId) {
      var pObj = POKEMON_BY_ID[Number(pokeId)];
      if (pObj) openDexModal(pObj, false);
    },
    openRoutineModal: openRoutineModal,
    openOfflinePackModal: openOfflinePackModal,
    openSaveManageModal: openSaveManageModal,
    resetLearningProgressOnly: resetLearningProgressOnly,
    getPartnerPokemon: getPartnerPokemon,
    setPartnerPokemon: setPartnerPokemon,
    openPartnerSelectModal: openPartnerSelectModal,
    getOwnedCount: getOwnedCount,
    getBattleCatchRate: getBattleCatchRate,
    setForceNextCatchRoll: function (val) { state.forceNextCatchRoll = val; },
    getShinyOwnedCount: getShinyOwnedCount,
    downloadOfflineSpritePack: downloadOfflineSpritePack,
    auditOfflineSpriteCache: auditOfflineSpriteCache,
    getOfflinePackStats: function () { return offlinePackState; },
    loadCustomBattleQuiz: function (rawQ, forceNumpad) {
      if (forceNumpad) state.forceInputTypeNext = 'numpad';
      var bq = cloneQuestionForBattle(rawQ, battle.pokemon || window.POKEMON_DATA[0]);
      battle.quizzes[0] = bq;
      startQuizQuestion(0);
      return bq;
    },
    startTestBattleWithPokemon: function (pokeId, isShiny, explicitRegion) {
      var pObj = POKEMON_BY_ID[Number(pokeId)] || window.POKEMON_DATA[0];
      if (explicitRegion) {
        state.regionId = explicitRegion;
      } else if (!state.regionId || !GYM_TITLES_BY_REGION[state.regionId]) {
        state.regionId = pObj.region || 'forest';
      }
      battle.active = true;
      battle.isGold = false;
      battle.isReview = false;
      battle.isShiny = !!isShiny;
      battle.pokemon = pObj;
      battle.hearts = 3;
      battle.wrongCount = 0;
      battle.stage = 'quiz';
      battle.quizzes = pickLearningQuizzes(2, pObj, false);
      battle.quizIndex = 0;
      battle.hadWrongOnCurrentQuiz = false;
      battle.locked = false;
      showScreen('battle');
      renderBattleView();
      document.getElementById('battle-pokemon-img').classList.remove('is-silhouette');
      document.getElementById('battle-pokemon-name').textContent = formatBattlePokemonDisplayName();
      document.getElementById('battle-pokemon-types').innerHTML = renderTypeBadgesHtml(pObj.types);
      startQuizQuestion(0);
    },
    getPwaState: function () {
      return {
        swRegistrationState: G.swRegistrationState,
        hasDeferredPrompt: !!G.deferredInstallPrompt,
        isStandalone: isRunningStandalonePwa()
      };
    },
    spawnGoldenBallOnField: function () {
      if (state.screen !== "field") return null;
      var existing = field.balls.find(function (b) { return b.isGold; });
      if (existing) return existing;
      var gb = spawnBall(true, false);
      field.balls.push(gb);
      return gb;
    },
    spawnReviewBallOnField: function () {
      if (state.screen !== "field") return null;
      var existing = field.balls.find(function (b) { return b.isReview; });
      if (existing) return existing;
      var rb = spawnBall(false, true);
      field.balls.push(rb);
      updateFieldHintBar();
      return rb;
    }
  };

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
