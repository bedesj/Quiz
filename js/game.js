// 포켓몬 퀴즈 대모험 - 메인 게임 엔진
// (포켓몬 애니메이션 오픈형 시작 화면 · 원형 출석 도장 모달 · 과목별 단원 학습 수준 화면 · 4열 성취도 대시보드 · HOME 3D & 3D 뷰어 · 동적 SVG 교구)
(function () {
  var G = window.PokeQuizInternal = {};
  // 다른 파일의 함수 부르기
  function applyBattleRegionGymTheme() { return G.applyBattleRegionGymTheme.apply(this, arguments); }
  function attachHorizontalDragSlider() { return G.attachHorizontalDragSlider.apply(this, arguments); }
  function auditOfflineSpriteCache() { return G.auditOfflineSpriteCache.apply(this, arguments); }
  function bindEvents() { return G.bindEvents.apply(this, arguments); }
  function checkAttendanceToday() { return G.checkAttendanceToday.apply(this, arguments); }
  function cloneQuestionForBattle() { return G.cloneQuestionForBattle.apply(this, arguments); }
  function downloadOfflineSpritePack() { return G.downloadOfflineSpritePack.apply(this, arguments); }
  function drawField() { return G.drawField.apply(this, arguments); }
  function formatBattlePokemonDisplayName() { return G.formatBattlePokemonDisplayName.apply(this, arguments); }
  function getActiveReviewEntries() { return G.getActiveReviewEntries.apply(this, arguments); }
  function getBattleCatchRate() { return G.getBattleCatchRate.apply(this, arguments); }
  function getOwnedCount() { return G.getOwnedCount.apply(this, arguments); }
  function getPartnerPokemon() { return G.getPartnerPokemon.apply(this, arguments); }
  function getShinyOwnedCount() { return G.getShinyOwnedCount.apply(this, arguments); }
  function handleLaunchShortcutAction() { return G.handleLaunchShortcutAction.apply(this, arguments); }
  function initImageProviders() { return G.initImageProviders.apply(this, arguments); }
  function initOfflineSpriteSystem() { return G.initOfflineSpriteSystem.apply(this, arguments); }
  function initPwaSupport() { return G.initPwaSupport.apply(this, arguments); }
  function initSaveManageEvents() { return G.initSaveManageEvents.apply(this, arguments); }
  function isPartnerSelectable() { return G.isPartnerSelectable.apply(this, arguments); }
  function isRunningStandalonePwa() { return G.isRunningStandalonePwa.apply(this, arguments); }
  function openDexModal() { return G.openDexModal.apply(this, arguments); }
  function openOfflinePackModal() { return G.openOfflinePackModal.apply(this, arguments); }
  function openPartnerSelectModal() { return G.openPartnerSelectModal.apply(this, arguments); }
  function openSaveManageModal() { return G.openSaveManageModal.apply(this, arguments); }
  function pickLearningQuizzes() { return G.pickLearningQuizzes.apply(this, arguments); }
  function populateGenerationSelect() { return G.populateGenerationSelect.apply(this, arguments); }
  function pruneExpiredSpecialForms() { return G.pruneExpiredSpecialForms.apply(this, arguments); }
  function refreshCurrentScreenViews() { return G.refreshCurrentScreenViews.apply(this, arguments); }
  function renderBattleView() { return G.renderBattleView.apply(this, arguments); }
  function renderPokedexScreen() { return G.renderPokedexScreen.apply(this, arguments); }
  function renderTypeBadgesHtml() { return G.renderTypeBadgesHtml.apply(this, arguments); }
  function resetLearningProgressOnly() { return G.resetLearningProgressOnly.apply(this, arguments); }
  function setPartnerPokemon() { return G.setPartnerPokemon.apply(this, arguments); }
  function showScreen() { return G.showScreen.apply(this, arguments); }
  function spawnBall() { return G.spawnBall.apply(this, arguments); }
  function startQuizQuestion() { return G.startQuizQuestion.apply(this, arguments); }
  function startSpecialFormCountdownLoop() { return G.startSpecialFormCountdownLoop.apply(this, arguments); }
  function updateDexModalContent() { return G.updateDexModalContent.apply(this, arguments); }
  function updateFieldHintBar() { return G.updateFieldHintBar.apply(this, arguments); }
  function updatePartnerButtonsUI() { return G.updatePartnerButtonsUI.apply(this, arguments); }
  var LEGACY_STORAGE_KEY = "poke_quiz_save_v1";
  var STORAGE_KEY = "poke_quiz_save_v2";
  var DEX_PAGE_CHUNK = 120;
  var REVIEW_INTERVAL_DAYS = [1, 3, 7, 14];

  var DEFAULT_UNIT_INDEX = {
    korean: 0,  // 한글 놀이 (k0)
    math: 0,    // 1. 9까지의 수 (m1)
    english: 0, // 1. 알파벳 Aa~Dd (e1)
    hanja: 0    // 1. 수 (h1)
  };

  var STAGE_PRESET_DEFS = {
    starter: {
      id: "starter",
      title: "처음부터",
      desc: "한글과 수를 처음 배워요",
      unitIdx: { korean: 0, math: 0, english: 0, hanja: 0 },
      creativeDiff: "easy"
    },
    basic: {
      id: "basic",
      title: "기초를 아는 수준",
      desc: "받침 없는 글자와 9까지의 수를 알아요",
      unitIdx: { korean: 2, math: 2, english: 2, hanja: 1 },
      creativeDiff: "normal"
    },
    advanced: {
      id: "advanced",
      title: "앞서 있는 수준",
      desc: "낱말을 읽고 9까지 더하고 뺄 수 있어요",
      unitIdx: { korean: 5, math: 4, english: 6, hanja: 4 },
      creativeDiff: "hard"
    }
  };

  // 창의력 수준: 미취학(easy) · 1~2학년(normal) · 3~4학년(hard) · 5~6학년(top). 값은 그 수준에서 나오는 가장 어려운 문제의 단계.
  var CREATIVE_DIFF_TIERS = {
    easy: 2,
    normal: 5,
    hard: 8,
    top: 10
  };
  // 3~4학년·5~6학년 수준에서는 너무 쉬운 문제를 빼려고 가장 쉬운 단계도 정해 둔다
  var CREATIVE_DIFF_MIN = { easy: 1, normal: 1, hard: 4, top: 7 };
  var CREATIVE_DIFF_LABELS = { easy: "미취학", normal: "1~2학년", hard: "3~4학년", top: "5~6학년" };
  function creativeDiffForStage(stageId) {
    if (/^p/.test(stageId)) return "easy";
    if (/^g[12]/.test(stageId)) return "normal";
    if (/^g[34]/.test(stageId)) return "hard";
    return "top";
  }

  var state = {
    version: 2,
    screen: "title", // 'title' | 'level' | 'progress' | 'region' | 'field' | 'battle' | 'pokedex'
    previousScreen: "title",
    regionId: "forest",
    caught: {},
    stamps: [],
    justStampedToday: false,
    soundOn: true,
    voiceMode: "parent", // 'parent' | 'touch' | 'auto'
    shinyMode: "go",
    partnerId: 25,
    partnerShiny: false,
    shinyMigratedToGoV3: true,
    lastSavedAt: "",
    presetId: "starter", // 'starter' | 'basic' | 'advanced' | 'custom'
    subjectUnitIdx: {
      korean: 0,
      math: 0,
      english: 0,
      hanja: 0
    },
    creativeDiff: "easy", // 'easy' | 'normal' | 'hard'
    gradeStage: "g1a", // 학습 수준 화면에서 고른 학년 (GRADE_STAGES 의 id). 예전 기록은 모두 1학년 1학기로 읽는다
    subjectStage: { korean: "g1a", math: "g1a", english: "g1a", social: "", science: "" }, // 과목별 지금 단계. subjectUnitIdx 는 이 단계 안에서의 순서다
    subjectTiers: {
      korean: 2,
      math: 2,
      english: 2,
      creative: 2,
      hanja: 2
    },
    unitStatus: {}, // { "k0": "completed" | "checked" | "parent_passed" }
    knownHanja: [], // ["一", "二", ...]
    hanjaEnabled: true,
    creativeEnabled: true,
    fleePenaltyOn: false,
    attempts: [],
    reviewQueue: {},
    typeMastery: {},
    shinyBoostBattles: 0,
    pokedexFilter: "all",
    pokedexGen: 0,
    normalBattlesSinceGold: 0,
    recentQuestionIds: [],
    evoCandy: 6,
    evoStones: 1,
    interactiveInputsOn: true,
    routineActive: false,
    dailyRoutine: {
      date: "",
      altSubject: "english",
      solved: { korean: 0, math: 0, english: 0, hanja: 0, creative: 0 },
      rewarded: false
    },
    lastBattleCandyGain: 0,
    lastBattleStoneGain: 0,
    forceShinyNext: false,
    forceNextCatchRoll: null,
    forceVisualSubj: "",
    forceInputTypeNext: "", // 'numpad' | 'hangul_assemble' | 'hanja_trace'
    forcedBattleUnit: null, // { subject, unitId }
    specialForms: {
      activeByBaseId: {},   // { "6": "charizard-mega-x", "382": "kyogre-primal", ... }
      expiresByBaseId: {},  // { "6": 1700000000000 } (메가진화·원시회귀 시간제한 만료 시각)
      partnerFormKey: null  // 현재 파트너가 메가·원시·합체 중이면 해당 폼 키
    }
  };

  var interactiveState = {
    numpadValue: "",
    assembledIndices: [],
    traceStrokeIdx: 0,
    traceDrawing: false,
    traceCurrentPts: [],
    traceTapStartOk: false,
    traceCompleted: false
  };

  var dexRenderState = {
    filteredList: [],
    renderedCount: 0
  };

  var modalState = {
    pokemon: null,
    showingShiny: false,
    showing3d: false,
    viewerLoadState: "idle",
    svgPreviewIdx: -1,
    actionSubject: "",
    actionUnitIdx: 0
  };

  var checkQuizState = {
    active: false,
    subject: "korean",
    items: [],
    index: 0,
    passedUnits: []
  };

  var netState = {
    rawGitHub: "unknown",
    jsdelivr: "unknown",
    pokeApi: "unknown",
    slugsLoaded: false,
    consecutiveTotalFailures: 0
  };

  var POKESPRITE_SLUGS = {};
  var POKEAPI_SPRITE_CACHE = {};
  var DATA_URI_CACHE = {};
  G.fetchBridgeFailures = 0;
  G.imageReqSeq = 0;
  G.modelViewerCallbacks = [];
  G.deferredInstallPrompt = null;
  G.swRegistrationState = "idle";

  var field = {
    canvas: null,
    ctx: null,
    width: 800,
    height: 500,
    dpr: 1,
    rafId: null,
    timerId: null,
    lastTs: 0,
    player: {
      x: 400,
      y: 260,
      r: 22,
      speed: 240,
      targetX: null,
      targetY: null,
      targetBall: null,
      facing: 1,
      walkPhase: 0,
      moving: false
    },
    pointerDown: false,
    keys: {},
    balls: [],
    scenery: []
  };

  var battle = {
    active: false,
    isGold: false,
    isReview: false,
    isShiny: false,
    pokemon: null,
    hearts: 3,
    wrongCount: 0,
    stage: "silhouette",
    currentChoiceList: [],
    currentAnswer: "",
    disabledIndices: [],
    quizzes: [],
    quizIndex: 0,
    hadWrongOnCurrentQuiz: false,
    locked: false,
    timers: []
  };

  var POKEMON_BY_ID = {};
  for (var idx = 0; idx < window.POKEMON_DATA.length; idx++) {
    var pItem = window.POKEMON_DATA[idx];
    POKEMON_BY_ID[pItem.id] = pItem;
  }

  var QUESTION_BY_ID = {};
  var ALL_STATIC_QUESTIONS = [];
  (function indexQuestions() {
    var cats = Object.keys(window.QUIZ_BANK || {});
    for (var c = 0; c < cats.length; c++) {
      var list = window.QUIZ_BANK[cats[c]] || [];
      for (var i = 0; i < list.length; i++) {
        var q = list[i];
        if (q && q.id && !QUESTION_BY_ID[q.id]) {
          QUESTION_BY_ID[q.id] = q;
          ALL_STATIC_QUESTIONS.push(q);
        }
      }
    }
  })();

  // 3학년부터 배우는 과목. 과목별 단계(subjectStage)가 비어 있으면 아직 시작하지 않은 것이다.
  function lateSubjects() { return ["social", "science"]; }
  function isLateSubjectOn(sk) {
    var list = window.SUBJECT_UNITS && window.SUBJECT_UNITS[sk];
    return !!(state.subjectStage && state.subjectStage[sk] && list && list.length);
  }
  function subjectBadge(sk) {
    var sl = window.SUBJECT_LIST || [];
    for (var i = 0; i < sl.length; i++) if (sl[i].key === sk) return sl[i].badge;
    return sk;
  }
  function firstStageIndexWithUnits(sk) {
    var stages = window.GRADE_STAGES || [];
    for (var i = 0; i < stages.length; i++) if (window.stageUnits(sk, stages[i].id).length > 0) return i;
    return -1;
  }
  function stageIndexOf(stageId) {
    var stages = window.GRADE_STAGES || [];
    for (var i = 0; i < stages.length; i++) if (stages[i].id === stageId) return i;
    return -1;
  }

  // ---------------- 단원 ↔ 티어 동기화 헬퍼 ----------------
  function syncTiersFromUnits() {
    // 과목별 단계에 맞는 단원 목록을 먼저 갈아 끼운다 (SUBJECT_UNITS = 지금 단계의 단원들)
    if (window.applySubjectStageView) window.applySubjectStageView(state.subjectStage);
    var unitsMap = window.SUBJECT_UNITS || {};
    var subjs = ["korean", "math", "english", "hanja"].concat(lateSubjects());
    for (var i = 0; i < subjs.length; i++) {
      var sk = subjs[i];
      var uList = unitsMap[sk] || [];
      var uIdx = Math.max(0, Math.min(uList.length - 1, Number(state.subjectUnitIdx[sk]) || 0));
      state.subjectUnitIdx[sk] = uIdx;
      if (uList[uIdx]) {
        // 첫 단원(k0, m1, e1, h1)일 때도 입문 Tier 1~2가 골고루 나오도록 최소 2 보장(50 초과 연산은 Tier 9~10이므로 안전)
        state.subjectTiers[sk] = Math.max(2, uList[uIdx].tier || 2);
      }
    }
    state.subjectTiers.creative = CREATIVE_DIFF_TIERS[state.creativeDiff] || 5;
  }

  // 문제가 지금 단계의 것인지. 학년이 아니라 급수·수준으로 나아가는 과목(한자·창의력)과 단원 표시가 없는 문제는 그대로 통과시킨다.
  var UNIT_STAGE_MAP = null;
  function isQuestionInCurrentStage(q, subj) {
    if (!window.GRADE_STAGES || !q.unit) return true;
    if (subj === "hanja" || subj === "creative") return true;
    if (!UNIT_STAGE_MAP) {
      UNIT_STAGE_MAP = {};
      var U = window.ALL_SUBJECT_UNITS || window.SUBJECT_UNITS || {};
      Object.keys(U).forEach(function (k) { U[k].forEach(function (u) { UNIT_STAGE_MAP[u.id] = u.stage || "g1a"; }); });
    }
    var st = UNIT_STAGE_MAP[q.unit];
    return !st || st === getSubjectStage(subj);
  }
  function getSubjectStage(subj) {
    return (state.subjectStage && state.subjectStage[subj]) || "g1a";
  }
  // 한글 조립·계산 문제 생성기 같은 즉석 문제는 1학년 1학기용이다. 다른 단계에서는 쓰지 않는다.
  function usesBaseGenerators(subj) {
    return getSubjectStage(subj) === "g1a";
  }
  // 학년을 고르면: 그 단계에 단원이 있는 과목은 그 단계의 첫 단원으로, 없는 과목은 그대로 둔다
  function chooseGradeStage(stageId) {
    state.gradeStage = stageId;
    (window.GRADED_SUBJECTS || []).forEach(function (gk) {
      if (window.stageUnits(gk, stageId).length > 0 && state.subjectStage[gk] !== stageId) {
        state.subjectStage[gk] = stageId;
        state.subjectUnitIdx[gk] = 0;
      }
    });
    lateSubjects().forEach(function (lk) {
      var first = firstStageIndexWithUnits(lk);
      if (first === -1 || stageIndexOf(stageId) < first) state.subjectStage[lk] = "";
    });
    state.creativeDiff = creativeDiffForStage(stageId);
    state.presetId = "custom";
    syncTiersFromUnits();
  }
  // 한 단계의 마지막 단원을 마치면 다음 단계(내용이 있는 가장 가까운 단계)의 첫 단원으로 넘어간다
  function advanceSubjectToNextStage(subj) {
    var stages = window.GRADE_STAGES || [], cur = getSubjectStage(subj), found = false;
    for (var i = 0; i < stages.length; i++) {
      if (found && window.stageUnits(subj, stages[i].id).length > 0) {
        state.subjectStage[subj] = stages[i].id;
        state.subjectUnitIdx[subj] = 0;
        var newStageId = stages[i].id;
        lateSubjects().forEach(function (lk) {
          if (!state.subjectStage[lk] && window.stageUnits(lk, newStageId).length > 0) {
            state.subjectStage[lk] = newStageId;
            state.subjectUnitIdx[lk] = 0;
          }
        });
        return stages[i];
      }
      if (stages[i].id === cur) found = true;
    }
    return null;
  }

  function findUnitIdxForTier(subj, tierVal) {
    var uList = (window.SUBJECT_UNITS && window.SUBJECT_UNITS[subj]) || [];
    var best = 0;
    for (var i = 0; i < uList.length; i++) {
      if ((uList[i].tier || 1) <= tierVal) {
        best = i;
      }
    }
    return best;
  }

  var REGION_BG_IMAGES = {};

  function applyAnimeThemeBackgrounds() {
    if (!window.THEME_ASSETS) return;
    var titleScreen = document.getElementById("screen-title");
    if (titleScreen && window.THEME_ASSETS.titleBg) {
      titleScreen.style.backgroundImage = 'url("' + window.THEME_ASSETS.titleBg + '")';
    }
    var battleScreen = document.getElementById("screen-battle");
    if (battleScreen && window.THEME_ASSETS.battleBg) {
      battleScreen.style.backgroundImage = 'url("' + window.THEME_ASSETS.battleBg + '")';
    }
    applyBattleRegionGymTheme("forest");
    var rBgs = window.THEME_ASSETS.regionBgs || {};
    var rKeys = ["forest", "city", "desert", "sea"];
    for (var i = 0; i < rKeys.length; i++) {
      (function (rk) {
        if (!rBgs[rk]) return;
        var im = new Image();
        im.onload = function () {
          if (state.screen === "field" && state.regionId === rk) {
            drawField();
          }
        };
        im.src = rBgs[rk];
        REGION_BG_IMAGES[rk] = im;
      })(rKeys[i]);
    }
  }

  // ---------------- 유틸리티 & 저장소 ----------------
  function getTodayLocalStr() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function addDaysLocalStr(baseIso, days) {
    var parts = String(baseIso || getTodayLocalStr()).split("-");
    var d = parts.length === 3
      ? new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
      : new Date();
    d.setDate(d.getDate() + Number(days || 0));
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function formatShortDate(iso) {
    var parts = String(iso).split("-");
    if (parts.length !== 3) return iso;
    return Number(parts[1]) + "/" + Number(parts[2]);
  }

  function generateUuid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "att_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
  }

  function josa(word, pair) {
    var s = String(word || "");
    var parts = pair.split("/");
    if (!s) return parts[0];
    var code = s.charCodeAt(s.length - 1);
    if (code < 0xAC00 || code > 0xD7A3) return parts[0];
    var hasBatchim = (code - 0xAC00) % 28 !== 0;
    return hasBatchim ? parts[0] : parts[1];
  }

  function padDexNum(id) {
    return "#" + String(id).padStart(4, "0");
  }

  function shuffle(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = copy[i];
      copy[i] = copy[j];
      copy[j] = t;
    }
    return copy;
  }

  function pushUnique(list, url) {
    if (url && typeof url === "string" && list.indexOf(url) === -1) {
      list.push(url);
    }
  }

  function applySavedPayload(parsed) {
    if (!parsed || typeof parsed !== "object") return;
    if (parsed.caught && typeof parsed.caught === "object") {
      var normCaught = {};
      var cKeys = Object.keys(parsed.caught);
      for (var ci = 0; ci < cKeys.length; ci++) {
        var ck = cKeys[ci];
        var rawEntry = parsed.caught[ck];
        if (rawEntry && typeof rawEntry === "object") {
          normCaught[ck] = normalizeDexEntry(rawEntry);
        }
      }
      state.caught = normCaught;
    }
    if (Array.isArray(parsed.stamps)) state.stamps = parsed.stamps;
    if (typeof parsed.soundOn === "boolean") state.soundOn = parsed.soundOn;
    if (parsed.voiceMode && (parsed.voiceMode === "parent" || parsed.voiceMode === "touch" || parsed.voiceMode === "auto")) {
      state.voiceMode = parsed.voiceMode;
    }
    if (parsed.shinyMigratedToGoV3) {
      state.shinyMigratedToGoV3 = true;
      if (parsed.shinyMode && window.SHINY_MODES && window.SHINY_MODES[parsed.shinyMode]) {
        state.shinyMode = parsed.shinyMode;
      }
    } else {
      // 기존 저장 데이터도 요청에 따라 기본 이로치 확률을 '포켓몬 GO 급(go)'으로 자동 전환!
      state.shinyMode = "go";
    state.partnerId = 25;
    state.partnerShiny = false;
      state.shinyMigratedToGoV3 = true;
    }
    if (typeof parsed.partnerId === "number" && parsed.partnerId >= 1 && parsed.partnerId <= 1025) {
      state.partnerId = Math.floor(parsed.partnerId);
    }
    if (typeof parsed.partnerShiny === "boolean") {
      state.partnerShiny = parsed.partnerShiny;
    }
    if (typeof parsed.lastSavedAt === "string") {
      state.lastSavedAt = parsed.lastSavedAt;
    }
    if (parsed.presetId && typeof parsed.presetId === "string") {
      state.presetId = parsed.presetId;
    }
    if (parsed.subjectTiers && typeof parsed.subjectTiers === "object") {
      var subjs = ["korean", "math", "english", "creative", "hanja"].concat(lateSubjects());
      for (var i = 0; i < subjs.length; i++) {
        var sk = subjs[i];
        var tv = Number(parsed.subjectTiers[sk]);
        if (tv >= 1 && tv <= 10) state.subjectTiers[sk] = Math.round(tv);
      }
    }
    if (parsed.subjectUnitIdx && typeof parsed.subjectUnitIdx === "object") {
      var uSubjs = ["korean", "math", "english", "hanja"].concat(lateSubjects());
      for (var u = 0; u < uSubjs.length; u++) {
        var uk = uSubjs[u];
        if (typeof parsed.subjectUnitIdx[uk] === "number") {
          state.subjectUnitIdx[uk] = Math.max(0, Math.floor(parsed.subjectUnitIdx[uk]));
        }
      }
    } else if (parsed.subjectTiers) {
      state.subjectUnitIdx.korean = findUnitIdxForTier("korean", state.subjectTiers.korean);
      state.subjectUnitIdx.math = findUnitIdxForTier("math", state.subjectTiers.math);
      state.subjectUnitIdx.english = findUnitIdxForTier("english", state.subjectTiers.english);
      state.subjectUnitIdx.hanja = findUnitIdxForTier("hanja", state.subjectTiers.hanja);
    }
    if (parsed.creativeDiff && CREATIVE_DIFF_TIERS[parsed.creativeDiff]) {
      state.creativeDiff = parsed.creativeDiff;
    }
    if (parsed.unitStatus && typeof parsed.unitStatus === "object") {
      state.unitStatus = parsed.unitStatus;
    }
    if (typeof parsed.gradeStage === "string" && window.stageHasContent && window.stageHasContent(parsed.gradeStage)) {
      state.gradeStage = parsed.gradeStage;
    }
    if (parsed.subjectStage && typeof parsed.subjectStage === "object" && window.stageUnits) {
      (window.GRADED_SUBJECTS || []).forEach(function (gk) {
        var sv = parsed.subjectStage[gk];
        if (typeof sv === "string" && window.stageUnits(gk, sv).length > 0) state.subjectStage[gk] = sv;
        else if (sv === "" && lateSubjects().indexOf(gk) !== -1) state.subjectStage[gk] = "";
      });
    }
    if (Array.isArray(parsed.knownHanja)) {
      state.knownHanja = parsed.knownHanja;
    }
    if (typeof parsed.hanjaEnabled === "boolean") state.hanjaEnabled = parsed.hanjaEnabled;
    if (typeof parsed.creativeEnabled === "boolean") state.creativeEnabled = parsed.creativeEnabled;
    if (typeof parsed.fleePenaltyOn === "boolean") state.fleePenaltyOn = parsed.fleePenaltyOn;
    if (Array.isArray(parsed.attempts)) state.attempts = parsed.attempts;
    if (parsed.reviewQueue && typeof parsed.reviewQueue === "object") state.reviewQueue = parsed.reviewQueue;
    if (parsed.typeMastery && typeof parsed.typeMastery === "object") state.typeMastery = parsed.typeMastery;
    if (typeof parsed.shinyBoostBattles === "number" && parsed.shinyBoostBattles >= 0) {
      state.shinyBoostBattles = Math.floor(parsed.shinyBoostBattles);
    }
    if (typeof parsed.evoCandy === "number" && parsed.evoCandy >= 0) {
      state.evoCandy = Math.floor(parsed.evoCandy);
    }
    if (typeof parsed.evoStones === "number" && parsed.evoStones >= 0) {
      state.evoStones = Math.floor(parsed.evoStones);
    }
    if (typeof parsed.interactiveInputsOn === "boolean") {
      state.interactiveInputsOn = parsed.interactiveInputsOn;
    }
    if (typeof parsed.routineActive === "boolean") {
      state.routineActive = parsed.routineActive;
    }
    if (parsed.dailyRoutine && typeof parsed.dailyRoutine === "object") {
      state.dailyRoutine = parsed.dailyRoutine;
    }
    if (parsed.specialForms && typeof parsed.specialForms === "object") {
      var loadedActive = (parsed.specialForms.activeByBaseId && typeof parsed.specialForms.activeByBaseId === "object") ? parsed.specialForms.activeByBaseId : {};
      var loadedExpires = (parsed.specialForms.expiresByBaseId && typeof parsed.specialForms.expiresByBaseId === "object") ? parsed.specialForms.expiresByBaseId : {};
      var nowTs = Date.now();
      var cleanActive = {};
      var cleanExpires = {};
      Object.keys(loadedActive).forEach(function (bid) {
        var fKey = loadedActive[bid];
        var fObj = (fKey && typeof window.getSpecialFormByKey === "function") ? window.getSpecialFormByKey(fKey) : null;
        if (!fObj) return;
        var durMs = typeof window.getSpecialFormDurationMs === "function" ? window.getSpecialFormDurationMs(fObj) : null;
        if (durMs && durMs > 0) {
          var expVal = Number(loadedExpires[bid]);
          if (!(expVal > 0)) {
            expVal = nowTs + durMs;
          }
          if (expVal <= nowTs) return;
          cleanActive[bid] = fObj.key;
          cleanExpires[bid] = expVal;
        } else {
          cleanActive[bid] = fObj.key;
        }
      });
      var curPartnerKey = cleanActive[String(state.partnerId || 25)] || null;
      state.specialForms = {
        activeByBaseId: cleanActive,
        expiresByBaseId: cleanExpires,
        partnerFormKey: curPartnerKey
      };
    } else {
      state.specialForms = { activeByBaseId: {}, expiresByBaseId: {}, partnerFormKey: null };
    }
    syncTiersFromUnits();
  }

  function loadState() {
    var loadedV2 = false;
    try {
      var rawV2 = window.localStorage.getItem(STORAGE_KEY);
      if (rawV2) {
        applySavedPayload(JSON.parse(rawV2));
        loadedV2 = true;
      }
    } catch (e) {}

    if (!loadedV2) {
      try {
        var rawV1 = window.localStorage.getItem(LEGACY_STORAGE_KEY);
        if (rawV1) {
          applySavedPayload(JSON.parse(rawV1));
          loadedV2 = true;
          saveState();
        }
      } catch (e1) {}
    }

    if (!loadedV2) {
      try {
        if (window.name && window.name.indexOf(STORAGE_KEY + ":") === 0) {
          applySavedPayload(JSON.parse(window.name.slice((STORAGE_KEY + ":").length)));
        } else if (window.name && window.name.indexOf(LEGACY_STORAGE_KEY + ":") === 0) {
          applySavedPayload(JSON.parse(window.name.slice((LEGACY_STORAGE_KEY + ":").length)));
          saveState();
        }
      } catch (e2) {}
    }
  }

  function formatNowTimestamp() {
    var d = new Date();
    var pad2 = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " +
           pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds());
  }

  function normalizeDexEntry(entry) {
    if (!entry || typeof entry !== "object") {
      return { registered: true, count: 1, owned: 1, shiny: false, shinyCount: 0, shinyOwned: 0, perfectCount: 0, firstDate: getTodayLocalStr() };
    }
    var totalCnt = Math.max(1, Number(entry.count) || 1);
    var ownedCnt = (typeof entry.owned === "number" && !isNaN(entry.owned))
      ? Math.max(0, Math.floor(entry.owned))
      : totalCnt;
    var hasShinyReg = !!(entry.shiny || entry.shinyRegistered || (Number(entry.shinyCount) > 0));
    var sOwned = (typeof entry.shinyOwned === "number" && !isNaN(entry.shinyOwned))
      ? Math.max(0, Math.min(ownedCnt, Math.floor(entry.shinyOwned)))
      : (hasShinyReg ? Math.min(ownedCnt, Math.max(1, Number(entry.shinyCount) || 1)) : 0);
    return {
      registered: entry.registered !== false,
      count: totalCnt,
      owned: ownedCnt,
      shiny: hasShinyReg,
      shinyCount: Math.max(sOwned, Number(entry.shinyCount) || (hasShinyReg ? 1 : 0)),
      shinyOwned: sOwned,
      perfectCount: Number(entry.perfectCount) || 0,
      evolvedFrom: entry.evolvedFrom || null,
      firstDate: entry.firstDate || getTodayLocalStr()
    };
  }

  function writeSaveToIndexedDbQuietly(serialized) {
    try {
      if (typeof window.indexedDB === "undefined") return;
      var req = window.indexedDB.open("PokeQuizSaveDB", 1);
      req.onupgradeneeded = function (ev) {
        var db = ev.target.result;
        if (!db.objectStoreNames.contains("saves")) {
          db.createObjectStore("saves");
        }
      };
      req.onsuccess = function (ev) {
        try {
          var db = ev.target.result;
          var tx = db.transaction("saves", "readwrite");
          var store = tx.objectStore("saves");
          if (serialized === null) {
            store.delete("main");
          } else {
            store.put(serialized, "main");
          }
        } catch (e2) {}
      };
    } catch (e) {}
  }

  function restoreFromIndexedDbIfEmpty(doneCb) {
    try {
      var existingRaw = null;
      try { existingRaw = window.localStorage.getItem(STORAGE_KEY); } catch (e0) {}
      if (existingRaw || typeof window.indexedDB === "undefined") {
        if (doneCb) doneCb(false);
        return;
      }
      var req = window.indexedDB.open("PokeQuizSaveDB", 1);
      req.onupgradeneeded = function (ev) {
        var db = ev.target.result;
        if (!db.objectStoreNames.contains("saves")) db.createObjectStore("saves");
      };
      req.onsuccess = function (ev) {
        try {
          var db = ev.target.result;
          var tx = db.transaction("saves", "readonly");
          var gReq = tx.objectStore("saves").get("main");
          gReq.onsuccess = function () {
            if (gReq.result && typeof gReq.result === "string") {
              try {
                applySavedPayload(JSON.parse(gReq.result));
                try { window.localStorage.setItem(STORAGE_KEY, gReq.result); } catch (e3) {}
                if (doneCb) doneCb(true);
                return;
              } catch (e4) {}
            }
            if (doneCb) doneCb(false);
          };
          gReq.onerror = function () { if (doneCb) doneCb(false); };
        } catch (e2) { if (doneCb) doneCb(false); }
      };
      req.onerror = function () { if (doneCb) doneCb(false); };
    } catch (e) {
      if (doneCb) doneCb(false);
    }
  }

  function buildSerializableState() {
    return {
      version: 3,
      shinyMigratedToGoV3: true,
      lastSavedAt: state.lastSavedAt || formatNowTimestamp(),
      caught: state.caught,
      stamps: state.stamps,
      soundOn: state.soundOn,
      voiceMode: state.voiceMode,
      shinyMode: state.shinyMode,
      partnerId: state.partnerId || 25,
      partnerShiny: !!state.partnerShiny,
      presetId: state.presetId,
      subjectUnitIdx: state.subjectUnitIdx,
      creativeDiff: state.creativeDiff,
      gradeStage: state.gradeStage,
      subjectStage: state.subjectStage,
      subjectTiers: state.subjectTiers,
      unitStatus: state.unitStatus,
      knownHanja: state.knownHanja,
      hanjaEnabled: state.hanjaEnabled,
      creativeEnabled: state.creativeEnabled,
      fleePenaltyOn: state.fleePenaltyOn,
      attempts: state.attempts.slice(-1500),
      reviewQueue: state.reviewQueue,
      typeMastery: state.typeMastery,
      shinyBoostBattles: state.shinyBoostBattles,
      evoCandy: state.evoCandy,
      evoStones: state.evoStones,
      interactiveInputsOn: state.interactiveInputsOn,
      routineActive: state.routineActive,
      dailyRoutine: state.dailyRoutine,
      specialForms: state.specialForms
    };
  }

  function saveState() {
    state.lastSavedAt = formatNowTimestamp();
    var serialized = JSON.stringify(buildSerializableState());
    try { window.localStorage.setItem(STORAGE_KEY, serialized); } catch (e) {}
    try { window.name = STORAGE_KEY + ":" + serialized; } catch (e2) {}
    writeSaveToIndexedDbQuietly(serialized);
  }

  function resetSaveData() {
    state.caught = {};
    state.stamps = [];
    state.soundOn = true;
    state.voiceMode = "parent";
    state.shinyMode = "go";
    state.shinyMigratedToGoV3 = true;
    state.presetId = "starter";
    state.subjectUnitIdx = { korean: 0, math: 0, english: 0, hanja: 0 };
    state.creativeDiff = "easy";
    state.subjectTiers = { korean: 2, math: 2, english: 2, creative: 2, hanja: 2 };
    state.unitStatus = {};
    state.knownHanja = [];
    state.hanjaEnabled = true;
    state.creativeEnabled = true;
    state.fleePenaltyOn = false;
    state.attempts = [];
    state.reviewQueue = {};
    state.typeMastery = {};
    state.shinyBoostBattles = 0;
    state.evoCandy = 6;
    state.evoStones = 1;
    state.interactiveInputsOn = true;
    state.routineActive = false;
    state.specialForms = { activeByBaseId: {}, expiresByBaseId: {}, partnerFormKey: null };
    state.dailyRoutine = {
      date: "",
      altSubject: "english",
      solved: { korean: 0, math: 0, english: 0, hanja: 0, creative: 0 },
      rewarded: false
    };
    ensureTodayRoutine();
    window.SoundFX.setVoiceMode("parent");
    try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    try { window.localStorage.removeItem(LEGACY_STORAGE_KEY); } catch (e1) {}
    try { window.name = ""; } catch (e2) {}
    writeSaveToIndexedDbQuietly(null);
  }

  // ---------------- 학습 시도 기록 & 단원 완료 · 간격 복습 ----------------
  function countUnitCorrect(subj, unitId) {
    var seen = {};
    for (var i = 0; i < state.attempts.length; i++) {
      var a = state.attempts[i];
      if (a.correct && a.subject === subj && a.unit === unitId) {
        seen[a.qid] = true;
      }
    }
    return Object.keys(seen).length;
  }

  function getUnitTargetCount(subj, unitId) {
    var cnt = ALL_STATIC_QUESTIONS.filter(function (q) {
      return (q.subject || q.category) === subj && q.unit === unitId;
    }).length;
    return Math.max(12, cnt);
  }

  function recordQuizAttempt(q, isCorrect, isReviewAttempt) {
    if (!q) return;
    var today = getTodayLocalStr();
    var entry = {
      uuid: generateUuid(),
      ts: Date.now(),
      date: today,
      qid: q.id,
      seed: q.seed || null,
      templateId: q.templateId || null,
      subject: q.subject || q.category || "korean",
      unit: q.unit || "",
      tier: q.tier || 2,
      domain: q.domain || "",
      pokeType: q.pokeType || "",
      correct: !!isCorrect,
      review: !!isReviewAttempt
    };
    state.attempts.push(entry);
    if (state.attempts.length > 1500) {
      state.attempts = state.attempts.slice(-1500);
    }

    // 단원 내 문제를 충분히 맞히면 자동으로 '✅ 풀어서 마침' 기록 & 다음 단원 전진!
    if (isCorrect && q.unit && window.SUBJECT_UNITS && window.SUBJECT_UNITS[entry.subject]) {
      var solvedCnt = countUnitCorrect(entry.subject, q.unit);
      if (solvedCnt >= 10 && !state.unitStatus[q.unit]) {
        state.unitStatus[q.unit] = "completed";
        state.evoStones += 1;
        state.evoCandy += 3;
        state.lastBattleStoneGain += 1;
        var uList = window.SUBJECT_UNITS[entry.subject];
        var curIdx = state.subjectUnitIdx[entry.subject] || 0;
        if (uList[curIdx] && uList[curIdx].id === q.unit && curIdx + 1 < uList.length) {
          state.subjectUnitIdx[entry.subject] = curIdx + 1;
          syncTiersFromUnits();
        } else if (uList[curIdx] && uList[curIdx].id === q.unit && state.subjectStage && state.subjectStage[entry.subject]) {
          if (advanceSubjectToNextStage(entry.subject)) syncTiersFromUnits();
        }
      }
    }

    var qKey = q.seed ? ("dyn_" + (q.templateId || "eq") + "_" + q.tier + "_" + q.seed) : String(q.id);
    var existing = state.reviewQueue[qKey];

    if (!isCorrect) {
      state.reviewQueue[qKey] = {
        key: qKey,
        qid: q.id,
        seed: q.seed || null,
        templateId: q.templateId || null,
        tier: q.tier || 2,
        subject: q.subject || q.category || "math",
        stage: 1,
        dueDate: addDaysLocalStr(today, REVIEW_INTERVAL_DAYS[0]),
        lastWrongDate: today,
        wrongCount: existing ? (existing.wrongCount || 0) + 1 : 1,
        graduated: false,
        snapshot: q.seed ? null : {
          id: q.id,
          subject: q.subject,
          category: q.category,
          unit: q.unit,
          tier: q.tier,
          domain: q.domain,
          pokeType: q.pokeType,
          format: q.format || "choice",
          svg: q.svg || "",
          question: q.question,
          choices: q.choices ? q.choices.slice() : [],
          answer: q.answer,
          hint: q.hint || "",
          ttsKo: q.ttsKo || "",
          ttsEn: q.ttsEn || ""
        }
      };
    } else if (isReviewAttempt && existing && !existing.graduated) {
      var nextStage = (existing.stage || 1) + 1;
      if (nextStage > REVIEW_INTERVAL_DAYS.length) {
        existing.graduated = true;
        existing.stage = REVIEW_INTERVAL_DAYS.length;
        existing.dueDate = "";
      } else {
        existing.stage = nextStage;
        existing.dueDate = addDaysLocalStr(today, REVIEW_INTERVAL_DAYS[nextStage - 1]);
      }
    }

    if (isCorrect && q.pokeType) {
      var gain = q.isSynergy ? 1.5 : 1;
      state.typeMastery[q.pokeType] = Number(((state.typeMastery[q.pokeType] || 0) + gain).toFixed(1));
    }

    if (isCorrect) {
      var candyAdd = q.isSynergy ? 2 : 1;
      state.evoCandy += candyAdd;
      state.lastBattleCandyGain += candyAdd;
      recordRoutineSubjectSolved(entry.subject);
    }

    saveState();
  }

  // ---------------- 일일 25~30분 학습 루틴 관리 ----------------
  var ROUTINE_TARGETS = { korean: 5, math: 5, alt: 4 };

  function ensureTodayRoutine() {
    var today = getTodayLocalStr();
    if (!state.dailyRoutine || state.dailyRoutine.date !== today) {
      var defaultAlt = (state.hanjaEnabled && state.stamps.length % 2 === 0) ? "hanja" : "english";
      state.dailyRoutine = {
        date: today,
        altSubject: defaultAlt,
        solved: { korean: 0, math: 0, english: 0, hanja: 0, creative: 0 },
        rewarded: false
      };
    }
    if (!state.hanjaEnabled && state.dailyRoutine.altSubject === "hanja") {
      state.dailyRoutine.altSubject = "english";
    }
    if (!state.dailyRoutine.solved) {
      state.dailyRoutine.solved = { korean: 0, math: 0, english: 0, hanja: 0, creative: 0 };
    }
    return state.dailyRoutine;
  }

  function getRoutineSummary() {
    var r = ensureTodayRoutine();
    var altKey = r.altSubject || "english";
    var kDone = Math.min(ROUTINE_TARGETS.korean, r.solved.korean || 0);
    var mDone = Math.min(ROUTINE_TARGETS.math, r.solved.math || 0);
    var aDone = Math.min(ROUTINE_TARGETS.alt, r.solved[altKey] || 0);
    var totalDone = kDone + mDone + aDone;
    var totalTarget = ROUTINE_TARGETS.korean + ROUTINE_TARGETS.math + ROUTINE_TARGETS.alt;
    return {
      altSubject: altKey,
      kDone: kDone,
      mDone: mDone,
      aDone: aDone,
      totalDone: totalDone,
      totalTarget: totalTarget,
      completed: totalDone >= totalTarget,
      rewarded: !!r.rewarded
    };
  }

  function recordRoutineSubjectSolved(subj) {
    var r = ensureTodayRoutine();
    if (r.solved[subj] === undefined) r.solved[subj] = 0;
    r.solved[subj] += 1;
    var sum = getRoutineSummary();
    if (sum.completed && !r.rewarded) {
      r.rewarded = true;
      state.evoStones += 1;
      state.evoCandy += 5;
      state.lastBattleStoneGain += 1;
      state.lastBattleCandyGain += 5;
      state.shinyBoostBattles = Math.max(state.shinyBoostBattles, 3);
    }
  }

  function pickNextRoutineSubject() {
    var r = ensureTodayRoutine();
    var altKey = r.altSubject || "english";
    var needs = [];
    if ((r.solved.korean || 0) < ROUTINE_TARGETS.korean) needs.push("korean");
    if ((r.solved.math || 0) < ROUTINE_TARGETS.math) needs.push("math");
    if ((r.solved[altKey] || 0) < ROUTINE_TARGETS.alt) needs.push(altKey);
    if (needs.length === 0) return null;
    return needs[Math.floor(Math.random() * needs.length)];
  }

  function openRoutineModal() {
    window.SoundFX.click();
    renderRoutineModal();
    document.getElementById("routine-modal").classList.remove("hidden");
  }

  function closeRoutineModal() {
    document.getElementById("routine-modal").classList.add("hidden");
  }

  function renderRoutineModal() {
    var sum = getRoutineSummary();
    document.getElementById("routine-complete-banner").classList.toggle("hidden", !sum.completed);
    var altMeta = sum.altSubject === "hanja"
      ? { key: "hanja", title: "漢 한자 (오늘의 격일 과목)", desc: "8급 한자 뜻·음 및 화선지 획순 따라쓰기" }
      : { key: "english", title: "🔤 영어 (오늘의 격일 과목)", desc: "알파벳·파닉스 원어 발음 및 기초 표현" };

    var rows = [
      { key: "korean", title: "📝 국어 (매일 주력)", desc: "자모·받침 3조각 한글 조합 및 낱말·문장", done: sum.kDone, target: ROUTINE_TARGETS.korean },
      { key: "math", title: "🔢 수학 (매일 주력)", desc: "동적 시각 교구 및 화면 숫자 패드 연산", done: sum.mDone, target: ROUTINE_TARGETS.math },
      { key: altMeta.key, title: altMeta.title, desc: altMeta.desc, done: sum.aDone, target: ROUTINE_TARGETS.alt }
    ];

    var html = "";
    for (var i = 0; i < rows.length; i++) {
      var it = rows[i];
      var isDone = it.done >= it.target;
      html +=
        '<div class="routine-subj-row' + (isDone ? " done" : "") + '">' +
        '<div class="routine-subj-left">' +
        '<div class="routine-subj-title">' + (isDone ? "✅ " : "▶ ") + it.title + "</div>" +
        '<div class="routine-subj-desc">' + it.desc + "</div>" +
        "</div>" +
        '<div class="routine-subj-prog">' + it.done + " / " + it.target + "문항</div>" +
        "</div>";
    }
    var dueRev = getActiveReviewEntries(true).length;
    html +=
      '<div class="routine-subj-row' + (dueRev === 0 ? " done" : "") + '">' +
      '<div class="routine-subj-left">' +
      '<div class="routine-subj-title">🌈 간격 복습 & 💡 창의력 보너스</div>' +
      '<div class="routine-subj-desc">오늘 도래한 복습 문제 ' + dueRev + '개 · 보유 보상 🍬' + state.evoCandy + ' · 💎' + state.evoStones + "</div>" +
      "</div>" +
      '<div class="routine-subj-prog">' + (dueRev > 0 ? ("복습 " + dueRev + "개") : "완료!") + "</div>" +
      "</div>";

    document.getElementById("routine-subject-cards").innerHTML = html;
    document.getElementById("btn-routine-toggle-mode").textContent =
      state.routineActive ? "🎯 루틴 집중 출제: 켜짐" : "🎯 루틴 집중 출제: 꺼짐";
  }

  var POKE_SPRITE_CACHE_NAME = "poke-sprites-v1";
  var offlinePackState = {
    supported: false,
    audited: false,
    downloadingTier: "", // '' | 'fast' | 'hd' | 'shiny'
    cancelRequested: false,
    fastSet: {},
    hdSet: {},
    shinySet: {},
    fastCount: 0,
    hdCount: 0,
    shinyCount: 0
  };

  G.activeHanjaGradeTab = "all";

  var GYM_TITLES_BY_REGION = {
    forest: "🌿 초록 숲 체육관 배틀!",
    city: "⚡ 반짝 도시 체육관 배틀!",
    desert: "🔥 모래 사막 체육관 배틀!",
    sea: "🌊 푸른 바다 체육관 배틀!"
  };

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
  // 다른 파일에서 쓰는 이름
  G.ALL_STATIC_QUESTIONS = ALL_STATIC_QUESTIONS;
  G.CREATIVE_DIFF_LABELS = CREATIVE_DIFF_LABELS;
  G.CREATIVE_DIFF_MIN = CREATIVE_DIFF_MIN;
  G.CREATIVE_DIFF_TIERS = CREATIVE_DIFF_TIERS;
  G.DATA_URI_CACHE = DATA_URI_CACHE;
  G.DEX_PAGE_CHUNK = DEX_PAGE_CHUNK;
  G.GYM_TITLES_BY_REGION = GYM_TITLES_BY_REGION;
  G.POKEAPI_SPRITE_CACHE = POKEAPI_SPRITE_CACHE;
  G.POKEMON_BY_ID = POKEMON_BY_ID;
  G.POKESPRITE_SLUGS = POKESPRITE_SLUGS;
  G.POKE_SPRITE_CACHE_NAME = POKE_SPRITE_CACHE_NAME;
  G.QUESTION_BY_ID = QUESTION_BY_ID;
  G.REGION_BG_IMAGES = REGION_BG_IMAGES;
  G.STAGE_PRESET_DEFS = STAGE_PRESET_DEFS;
  G.addDaysLocalStr = addDaysLocalStr;
  G.applySavedPayload = applySavedPayload;
  G.battle = battle;
  G.buildSerializableState = buildSerializableState;
  G.checkQuizState = checkQuizState;
  G.chooseGradeStage = chooseGradeStage;
  G.closeRoutineModal = closeRoutineModal;
  G.countUnitCorrect = countUnitCorrect;
  G.dexRenderState = dexRenderState;
  G.ensureTodayRoutine = ensureTodayRoutine;
  G.field = field;
  G.firstStageIndexWithUnits = firstStageIndexWithUnits;
  G.formatShortDate = formatShortDate;
  G.getRoutineSummary = getRoutineSummary;
  G.getSubjectStage = getSubjectStage;
  G.getTodayLocalStr = getTodayLocalStr;
  G.getUnitTargetCount = getUnitTargetCount;
  G.interactiveState = interactiveState;
  G.isLateSubjectOn = isLateSubjectOn;
  G.isQuestionInCurrentStage = isQuestionInCurrentStage;
  G.josa = josa;
  G.lateSubjects = lateSubjects;
  G.modalState = modalState;
  G.netState = netState;
  G.normalizeDexEntry = normalizeDexEntry;
  G.offlinePackState = offlinePackState;
  G.openRoutineModal = openRoutineModal;
  G.padDexNum = padDexNum;
  G.pickNextRoutineSubject = pickNextRoutineSubject;
  G.pushUnique = pushUnique;
  G.recordQuizAttempt = recordQuizAttempt;
  G.recordRoutineSubjectSolved = recordRoutineSubjectSolved;
  G.renderRoutineModal = renderRoutineModal;
  G.resetSaveData = resetSaveData;
  G.saveState = saveState;
  G.shuffle = shuffle;
  G.state = state;
  G.subjectBadge = subjectBadge;
  G.syncTiersFromUnits = syncTiersFromUnits;
  G.usesBaseGenerators = usesBaseGenerators;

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
