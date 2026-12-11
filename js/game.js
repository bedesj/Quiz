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
  function getShinyOwnedCount() { return G.getShinyOwnedCount.apply(this, arguments); }
  function handleLaunchShortcutAction() { return G.handleLaunchShortcutAction.apply(this, arguments); }
  function initOfflineSpriteSystem() { return G.initOfflineSpriteSystem.apply(this, arguments); }
  function initPwaSupport() { return G.initPwaSupport.apply(this, arguments); }
  function initSaveManageEvents() { return G.initSaveManageEvents.apply(this, arguments); }
  function isRunningStandalonePwa() { return G.isRunningStandalonePwa.apply(this, arguments); }
  function markSpriteCachedInMemory() { return G.markSpriteCachedInMemory.apply(this, arguments); }
  function openDexModal() { return G.openDexModal.apply(this, arguments); }
  function openOfflinePackModal() { return G.openOfflinePackModal.apply(this, arguments); }
  function openSaveManageModal() { return G.openSaveManageModal.apply(this, arguments); }
  function pickLearningQuizzes() { return G.pickLearningQuizzes.apply(this, arguments); }
  function populateGenerationSelect() { return G.populateGenerationSelect.apply(this, arguments); }
  function refreshCurrentScreenViews() { return G.refreshCurrentScreenViews.apply(this, arguments); }
  function renderBattleView() { return G.renderBattleView.apply(this, arguments); }
  function renderPokedexScreen() { return G.renderPokedexScreen.apply(this, arguments); }
  function renderTypeBadgesHtml() { return G.renderTypeBadgesHtml.apply(this, arguments); }
  function resetLearningProgressOnly() { return G.resetLearningProgressOnly.apply(this, arguments); }
  function showScreen() { return G.showScreen.apply(this, arguments); }
  function spawnBall() { return G.spawnBall.apply(this, arguments); }
  function startQuizQuestion() { return G.startQuizQuestion.apply(this, arguments); }
  function updateDexModalContent() { return G.updateDexModalContent.apply(this, arguments); }
  function updateFieldHintBar() { return G.updateFieldHintBar.apply(this, arguments); }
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

  // ---------------- HOME 3D 1순위 이미지 엔진 & 3D 뷰어 ----------------
  function initImageProviders() {
    loadPokeSpriteSlugMap(
      "https://cdn.jsdelivr.net/npm/pokesprite-images@2.7.0/data/pokemon.json",
      "https://unpkg.com/pokesprite-images@2.7.0/data/pokemon.json"
    );
    probeImageHost(
      "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/home/25.png",
      2000,
      function (ok) {
        netState.jsdelivr = ok ? "ok" : "blocked";
        if (ok) {
          netState.consecutiveTotalFailures = 0;
          upgradeFallbackImagesInDom();
        }
      }
    );
    probeImageHost(
      "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/25.png",
      2000,
      function (ok) {
        netState.rawGitHub = ok ? "ok" : "blocked";
        if (ok) {
          netState.consecutiveTotalFailures = 0;
          upgradeFallbackImagesInDom();
        }
      }
    );
  }

  function probeImageHost(testUrl, timeoutMs, cb) {
    var done = false;
    var probe = new Image();
    probe.referrerPolicy = "no-referrer";
    var timer = setTimeout(function () {
      if (done) return;
      done = true;
      probe.onload = null;
      probe.onerror = null;
      cb(false);
    }, timeoutMs);
    probe.onload = function () {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cb(probe.naturalWidth > 0);
    };
    probe.onerror = function () {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cb(false);
    };
    probe.src = testUrl;
  }

  function ingestPokeSpriteJson(jsonObj) {
    if (!jsonObj || typeof jsonObj !== "object") return false;
    var keys = Object.keys(jsonObj);
    var count = 0;
    for (var i = 0; i < keys.length; i++) {
      var entry = jsonObj[keys[i]];
      var numId = parseInt((entry && entry.idx) ? entry.idx : keys[i], 10);
      if (numId > 0 && entry && entry.slug && entry.slug.eng) {
        POKESPRITE_SLUGS[numId] = entry.slug.eng;
        count += 1;
      }
    }
    if (count > 0) {
      netState.slugsLoaded = true;
      netState.jsdelivr = "ok";
      netState.consecutiveTotalFailures = 0;
      upgradeFallbackImagesInDom();
      return true;
    }
    return false;
  }

  function loadPokeSpriteSlugMap(primaryUrl, backupUrl) {
    if (typeof window.fetch !== "function") return;
    try {
      window.fetch(primaryUrl)
        .then(function (res) {
          if (!res.ok) throw new Error("status " + res.status);
          return res.json();
        })
        .then(function (data) { ingestPokeSpriteJson(data); })
        .catch(function () {
          try {
            window.fetch(backupUrl)
              .then(function (res2) {
                if (!res2.ok) throw new Error("status " + res2.status);
                return res2.json();
              })
              .then(function (data2) { ingestPokeSpriteJson(data2); })
              .catch(function () {});
          } catch (e2) {}
        });
    } catch (e) {}
  }

  function fetchPokeApiSpriteUrls(pokeId, callback) {
    if (POKEAPI_SPRITE_CACHE[pokeId]) {
      callback(POKEAPI_SPRITE_CACHE[pokeId]);
      return;
    }
    if (netState.pokeApi === "blocked" || typeof window.fetch !== "function") {
      callback(null);
      return;
    }
    var finished = false;
    var controller = typeof window.AbortController === "function" ? new window.AbortController() : null;
    var timer = setTimeout(function () {
      if (finished) return;
      finished = true;
      if (controller) { try { controller.abort(); } catch (e) {} }
      callback(null);
    }, 2000);

    try {
      var opts = controller ? { signal: controller.signal } : {};
      window.fetch("https://pokeapi.co/api/v2/pokemon/" + pokeId, opts)
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then(function (data) {
          if (finished) return;
          finished = true;
          clearTimeout(timer);
          netState.pokeApi = "ok";
          var sp = (data && data.sprites) || {};
          var other = sp.other || {};
          var art = other["official-artwork"] || {};
          var home = other.home || {};
          var showdown = other.showdown || {};
          var normalList = [];
          var shinyList = [];
          pushUnique(normalList, home.front_default);
          pushUnique(normalList, art.front_default);
          pushUnique(normalList, showdown.front_default);
          pushUnique(normalList, sp.front_default);
          pushUnique(shinyList, home.front_shiny);
          pushUnique(shinyList, art.front_shiny);
          pushUnique(shinyList, showdown.front_shiny);
          pushUnique(shinyList, sp.front_shiny);
          var entry = { normal: normalList, shiny: shinyList };
          POKEAPI_SPRITE_CACHE[pokeId] = entry;
          callback(entry);
        })
        .catch(function () {
          if (finished) return;
          finished = true;
          clearTimeout(timer);
          netState.pokeApi = "blocked";
          callback(null);
        });
    } catch (e) {
      if (!finished) {
        finished = true;
        clearTimeout(timer);
        netState.pokeApi = "blocked";
        callback(null);
      }
    }
  }

  function buildPokemonImageCandidates(pokemon, useShiny) {
    var id = pokemon.id;
    var slug = POKESPRITE_SLUGS[id] || "";
    var urls = [];
    var cdnHome = "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/home/" + (useShiny ? "shiny/" : "") + id + ".png";
    var cdnArt = "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/official-artwork/" + (useShiny ? "shiny/" : "") + id + ".png";
    var rawHome = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/" + (useShiny ? "shiny/" : "") + id + ".png";
    var rawArt = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/" + (useShiny ? "shiny/" : "") + id + ".png";

    if (netState.jsdelivr !== "blocked") {
      pushUnique(urls, cdnHome);
      pushUnique(urls, cdnArt);
    }
    if (netState.rawGitHub === "ok") {
      pushUnique(urls, rawHome);
      pushUnique(urls, rawArt);
    }
    if (!useShiny && id <= 649) {
      pushUnique(urls, "https://cdn.jsdelivr.net/npm/pokeapi-sprites@2.0.4/sprites/pokemon/other/dream-world/" + id + ".svg");
    }
    if (useShiny && id <= 649) {
      pushUnique(urls, "https://cdn.jsdelivr.net/npm/pokeapi-sprites@2.0.4/sprites/pokemon/versions/generation-v/black-white/animated/shiny/" + id + ".gif");
    }
    if (slug) {
      var variantFolder = useShiny ? "shiny" : "regular";
      pushUnique(urls, "https://cdn.jsdelivr.net/npm/pokesprite-images@2.7.0/pokemon-gen8/" + variantFolder + "/" + slug + ".png");
    }
    if (netState.rawGitHub !== "blocked") {
      pushUnique(urls, rawHome);
      pushUnique(urls, rawArt);
    }
    if (POKEAPI_SPRITE_CACHE[id]) {
      var apiList = useShiny ? POKEAPI_SPRITE_CACHE[id].shiny : POKEAPI_SPRITE_CACHE[id].normal;
      for (var k = 0; k < apiList.length; k++) pushUnique(urls, apiList[k]);
    }
    return urls;
  }

  function getPokemonFallbackSvg(pokemon, useShiny) {
    var mainType = (pokemon.types && pokemon.types[0]) || "노말";
    var subType = (pokemon.types && pokemon.types[1]) || mainType;
    var baseColor = (window.TYPE_COLORS && window.TYPE_COLORS[mainType]) || "#4FC3F7";
    var accentColor = (window.TYPE_COLORS && window.TYPE_COLORS[subType]) || "#FFD54F";
    var color = useShiny ? "#FFD54F" : baseColor;
    var subCol = useShiny ? "#F48FB1" : accentColor;
    var belly = useShiny ? "#FFF9C4" : "#FFFDF7";
    var seed = pokemon.id;
    var nonElectricArchs = [0, 1, 2, 4, 5, 6, 7];
    var arch = nonElectricArchs[seed % nonElectricArchs.length];
    if (mainType === "전기" || subType === "전기") arch = 3;
    else if (mainType === "비행") arch = 1;
    else if (mainType === "물" || mainType === "얼음") arch = (seed % 2 === 0) ? 2 : 5;
    else if (mainType === "바위" || mainType === "강철" || mainType === "땅") arch = 4;
    else if (mainType === "고스트" || mainType === "에스퍼" || subType === "에스퍼") arch = (seed % 2 === 0) ? 5 : 6;
    else if (mainType === "드래곤" || mainType === "불꽃") arch = (seed % 2 === 0) ? 7 : 1;
    else if (mainType === "풀" || mainType === "벌레") arch = 0;

    var bodyParts = "";
    if (arch === 0) {
      bodyParts =
        '<path d="M120,24 C95,18 82,42 108,58 C92,38 148,38 132,58 C158,42 145,18 120,24 Z" fill="#66BB6A" stroke="#22313f" stroke-width="5"/>' +
        '<ellipse cx="120" cy="70" rx="34" ry="20" fill="' + subCol + '" stroke="#22313f" stroke-width="5"/>' +
        '<ellipse cx="78" cy="186" rx="20" ry="15" fill="' + color + '" stroke="#22313f" stroke-width="5"/>' +
        '<ellipse cx="162" cy="186" rx="20" ry="15" fill="' + color + '" stroke="#22313f" stroke-width="5"/>' +
        '<ellipse cx="120" cy="134" rx="66" ry="54" fill="' + color + '" stroke="#22313f" stroke-width="6"/>' +
        '<ellipse cx="120" cy="148" rx="40" ry="30" fill="' + belly + '" opacity="0.88"/>';
    } else if (arch === 1) {
      bodyParts =
        '<path d="M58,118 L14,76 L34,132 L18,148 L66,146 Z" fill="' + subCol + '" stroke="#22313f" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="M182,118 L226,76 L206,132 L222,148 L174,146 Z" fill="' + subCol + '" stroke="#22313f" stroke-width="5" stroke-linejoin="round"/>' +
        '<polygon points="104,52 120,20 136,52" fill="' + subCol + '" stroke="#22313f" stroke-width="5"/>' +
        '<ellipse cx="96" cy="192" rx="14" ry="12" fill="#FFB300" stroke="#22313f" stroke-width="5"/>' +
        '<ellipse cx="144" cy="192" rx="14" ry="12" fill="#FFB300" stroke="#22313f" stroke-width="5"/>' +
        '<ellipse cx="120" cy="128" rx="52" ry="60" fill="' + color + '" stroke="#22313f" stroke-width="6"/>' +
        '<ellipse cx="120" cy="144" rx="33" ry="36" fill="' + belly + '" opacity="0.9"/>';
    } else if (arch === 2) {
      bodyParts =
        '<path d="M170,142 Q224,112 216,156 Q226,184 174,166 Z" fill="' + subCol + '" stroke="#22313f" stroke-width="5"/>' +
        '<polygon points="120,30 98,68 142,68" fill="' + subCol + '" stroke="#22313f" stroke-width="5"/>' +
        '<ellipse cx="52" cy="134" rx="22" ry="12" transform="rotate(-24 52 134)" fill="' + color + '" stroke="#22313f" stroke-width="5"/>' +
        '<ellipse cx="120" cy="130" rx="60" ry="56" fill="' + color + '" stroke="#22313f" stroke-width="6"/>' +
        '<ellipse cx="116" cy="146" rx="38" ry="30" fill="' + belly + '" opacity="0.88"/>';
    } else if (arch === 3) {
      bodyParts =
        '<polygon points="172,148 214,116 196,104 224,74 182,98 196,112 162,134" fill="#FFD54F" stroke="#22313f" stroke-width="5" stroke-linejoin="round"/>' +
        '<polygon points="78,74 50,18 102,58" fill="' + color + '" stroke="#22313f" stroke-width="5"/>' +
        '<polygon points="162,74 190,18 138,58" fill="' + color + '" stroke="#22313f" stroke-width="5"/>' +
        '<ellipse cx="88" cy="188" rx="18" ry="12" fill="' + color + '" stroke="#22313f" stroke-width="5"/>' +
        '<ellipse cx="152" cy="188" rx="18" ry="12" fill="' + color + '" stroke="#22313f" stroke-width="5"/>' +
        '<ellipse cx="120" cy="130" rx="56" ry="56" fill="' + color + '" stroke="#22313f" stroke-width="6"/>' +
        '<ellipse cx="120" cy="148" rx="34" ry="28" fill="' + belly + '" opacity="0.86"/>';
    } else if (arch === 4) {
      bodyParts =
        '<polygon points="72,68 54,32 94,54" fill="' + subCol + '" stroke="#22313f" stroke-width="5"/>' +
        '<polygon points="168,68 186,32 146,54" fill="' + subCol + '" stroke="#22313f" stroke-width="5"/>' +
        '<rect x="34" y="108" width="28" height="48" rx="12" fill="' + color + '" stroke="#22313f" stroke-width="5"/>' +
        '<rect x="178" y="108" width="28" height="48" rx="12" fill="' + color + '" stroke="#22313f" stroke-width="5"/>' +
        '<polygon points="68,62 172,62 192,132 166,192 74,192 48,132" fill="' + color + '" stroke="#22313f" stroke-width="6" stroke-linejoin="round"/>' +
        '<polygon points="88,132 152,132 144,178 96,178" fill="' + belly + '" opacity="0.8"/>';
    } else if (arch === 5) {
      bodyParts =
        '<circle cx="68" cy="64" r="22" fill="' + color + '" stroke="#22313f" stroke-width="5"/>' +
        '<circle cx="172" cy="64" r="22" fill="' + color + '" stroke="#22313f" stroke-width="5"/>' +
        '<ellipse cx="86" cy="188" rx="20" ry="12" fill="' + subCol + '" stroke="#22313f" stroke-width="5"/>' +
        '<ellipse cx="154" cy="188" rx="20" ry="12" fill="' + subCol + '" stroke="#22313f" stroke-width="5"/>' +
        '<circle cx="120" cy="128" r="60" fill="' + color + '" stroke="#22313f" stroke-width="6"/>' +
        '<ellipse cx="120" cy="144" rx="38" ry="32" fill="' + belly + '" opacity="0.9"/>';
    } else if (arch === 6) {
      bodyParts =
        '<circle cx="52" cy="96" r="14" fill="' + subCol + '" stroke="#22313f" stroke-width="4"/>' +
        '<circle cx="188" cy="96" r="14" fill="' + subCol + '" stroke="#22313f" stroke-width="4"/>' +
        '<path d="M62,118 C62,64 178,64 178,118 C178,154 192,184 166,192 C150,174 136,196 120,188 C104,196 90,174 74,192 C48,184 62,154 62,118 Z" fill="' + color + '" stroke="#22313f" stroke-width="6" stroke-linejoin="round"/>' +
        '<circle cx="120" cy="50" r="14" fill="#FFF176" stroke="#22313f" stroke-width="4"/>';
    } else {
      bodyParts =
        '<path d="M168,154 Q216,142 206,98 Q228,112 218,78 Q186,88 192,118 Q174,132 158,140 Z" fill="#FF7043" stroke="#22313f" stroke-width="5" stroke-linejoin="round"/>' +
        '<polygon points="90,60 72,22 110,50" fill="' + subCol + '" stroke="#22313f" stroke-width="5"/>' +
        '<polygon points="150,60 168,22 130,50" fill="' + subCol + '" stroke="#22313f" stroke-width="5"/>' +
        '<ellipse cx="90" cy="190" rx="18" ry="13" fill="' + color + '" stroke="#22313f" stroke-width="5"/>' +
        '<ellipse cx="150" cy="190" rx="18" ry="13" fill="' + color + '" stroke="#22313f" stroke-width="5"/>' +
        '<ellipse cx="120" cy="128" rx="54" ry="60" fill="' + color + '" stroke="#22313f" stroke-width="6"/>' +
        '<ellipse cx="120" cy="144" rx="34" ry="34" fill="' + belly + '" opacity="0.88"/>';
    }

    var sparkles = useShiny
      ? '<polygon points="34,38 39,50 51,55 39,60 34,72 29,60 17,55 29,50" fill="#FFF176" stroke="#D97706" stroke-width="2.5"/>' +
        '<polygon points="204,34 208,44 218,48 208,52 204,62 200,52 190,48 200,44" fill="#FFF176" stroke="#D97706" stroke-width="2.5"/>'
      : "";

    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">' +
      bodyParts +
      '<circle cx="96" cy="114" r="9.5" fill="#22313f"/>' +
      '<circle cx="144" cy="114" r="9.5" fill="#22313f"/>' +
      '<circle cx="93" cy="110" r="3.5" fill="#ffffff"/>' +
      '<circle cx="141" cy="110" r="3.5" fill="#ffffff"/>' +
      '<ellipse cx="78" cy="128" rx="9" ry="5.5" fill="#ff8a80" opacity="0.78"/>' +
      '<ellipse cx="162" cy="128" rx="9" ry="5.5" fill="#ff8a80" opacity="0.78"/>' +
      '<path d="M106,130 Q120,143 134,130" fill="none" stroke="#22313f" stroke-width="5" stroke-linecap="round"/>' +
      sparkles +
      "</svg>";
    return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  }

  function setBattleSpinnerVisible(visible) {
    var sp = document.getElementById("battle-img-spinner");
    if (sp) sp.classList.toggle("hidden", !visible);
  }

  var POKE_SPRITE_CACHE_NAME = "poke-sprites-v1";
  var BLOB_URL_CACHE = {};
  var BLOB_TINT_CACHE = {};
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

  function canUseSpriteCacheStorage() {
    try {
      var proto = window.location.protocol;
      return (
        typeof window.caches !== "undefined" &&
        (proto === "https:" || proto === "http:")
      );
    } catch (e) {
      return false;
    }
  }

  function getSpriteUrlBases() {
    var ov = window.POKE_SPRITE_BASE_OVERRIDE || null;
    if (ov && typeof ov === "object") {
      return {
        compact: ov.compact || "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/",
        home: ov.home || "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/home/",
        art: ov.art || "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/official-artwork/",
        rawHome: ov.rawHome || "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/"
      };
    }
    return {
      compact: "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/",
      home: "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/home/",
      art: "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/official-artwork/",
      rawHome: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/"
    };
  }

  function buildSpriteCacheLookupList(pokeId, useShiny) {
    var b = getSpriteUrlBases();
    var pfx = useShiny ? "shiny/" : "";
    var list = [
      { url: b.home + pfx + pokeId + ".png", isTint: false, isCompact: false },
      { url: b.art + pfx + pokeId + ".png", isTint: false, isCompact: false },
      { url: b.rawHome + pfx + pokeId + ".png", isTint: false, isCompact: false },
      { url: b.compact + pfx + pokeId + ".png", isTint: false, isCompact: true }
    ];
    if (useShiny) {
      // 오프라인에서 이로치 전용 PNG가 아직 없을 때 일반 실물 PNG에 황금 이로치 오라를 입혀 회색 대체 그림을 방지!
      list.push({ url: b.home + pokeId + ".png", isTint: true, isCompact: false });
      list.push({ url: b.compact + pokeId + ".png", isTint: true, isCompact: true });
    }
    return list;
  }

  function lookupCachedPokemonBlobUrl(pokemon, useShiny, cb) {
    var cacheKey = pokemon.id + (useShiny ? "_s" : "_n");
    if (BLOB_URL_CACHE[cacheKey]) {
      cb({ url: BLOB_URL_CACHE[cacheKey], isTint: !!BLOB_TINT_CACHE[cacheKey] });
      return;
    }
    if (!canUseSpriteCacheStorage()) {
      cb(null);
      return;
    }
    var targets = buildSpriteCacheLookupList(pokemon.id, !!useShiny);
    // 1차 캐시 조회에서는 실제 이로치 PNG만 먼저 찾고, 네트워크까지 실패했을 때 2차로 일반 실물 황금 틴트를 사용
    if (useShiny && !(typeof navigator !== "undefined" && navigator.onLine === false)) {
      targets = targets.filter(function (t) { return !t.isTint; });
    }

    window.caches.open(POKE_SPRITE_CACHE_NAME).then(function (cache) {
      var idx = 0;
      function nextMatch() {
        if (idx >= targets.length) {
          cb(null);
          return;
        }
        var item = targets[idx++];
        cache.match(item.url, { ignoreSearch: true }).then(function (res) {
          if (res && res.ok) {
            return res.blob().then(function (blob) {
              if (blob && blob.size > 64) {
                var objUrl = URL.createObjectURL(blob);
                if (!item.isTint) {
                  BLOB_URL_CACHE[cacheKey] = objUrl;
                  BLOB_TINT_CACHE[cacheKey] = false;
                }
                cb({ url: objUrl, isTint: item.isTint, isCompact: item.isCompact });
                return;
              }
              nextMatch();
            });
          }
          nextMatch();
        }).catch(function () {
          nextMatch();
        });
      }
      nextMatch();
    }).catch(function () {
      cb(null);
    });
  }

  function saveUrlToPokemonCacheSilently(targetUrl, pokeId, tierHint) {
    if (!canUseSpriteCacheStorage() || !targetUrl || targetUrl.indexOf("http") !== 0) return;
    window.caches.open(POKE_SPRITE_CACHE_NAME).then(function (cache) {
      cache.match(targetUrl, { ignoreSearch: true }).then(function (existing) {
        if (existing && existing.ok) {
          markSpriteCachedInMemory(pokeId, tierHint);
          return;
        }
        var req = new Request(targetUrl, { mode: "cors", credentials: "omit" });
        window.fetch(req).then(function (res) {
          if (res && res.status === 200) {
            cache.put(targetUrl, res.clone()).then(function () {
              markSpriteCachedInMemory(pokeId, tierHint);
            });
          }
        }).catch(function () {});
      });
    }).catch(function () {});
  }

  var STARTER_PARTNER_IDS = [25, 1, 4, 7, 133];

  function ensureSpecialFormsState() {
    if (!state.specialForms || typeof state.specialForms !== "object") {
      state.specialForms = { activeByBaseId: {}, expiresByBaseId: {}, partnerFormKey: null };
    }
    if (!state.specialForms.activeByBaseId || typeof state.specialForms.activeByBaseId !== "object") {
      state.specialForms.activeByBaseId = {};
    }
    if (!state.specialForms.expiresByBaseId || typeof state.specialForms.expiresByBaseId !== "object") {
      state.specialForms.expiresByBaseId = {};
    }
    return state.specialForms;
  }

  function formatRemainingTimeShort(ms) {
    var totalSec = Math.max(0, Math.ceil(Number(ms || 0) / 1000));
    var min = Math.floor(totalSec / 60);
    var sec = totalSec % 60;
    return min + ":" + (sec < 10 ? "0" : "") + sec;
  }

  function getSpecialFormRemainingMs(baseId) {
    var sfState = ensureSpecialFormsState();
    var bid = String(baseId);
    var key = sfState.activeByBaseId[bid];
    if (!key || typeof window.getSpecialFormByKey !== "function") return null;
    var formObj = window.getSpecialFormByKey(key);
    if (!formObj) return null;
    var durMs = typeof window.getSpecialFormDurationMs === "function" ? window.getSpecialFormDurationMs(formObj) : null;
    if (!durMs) return null;
    var exp = Number(sfState.expiresByBaseId[bid] || 0);
    if (!(exp > 0)) return null;
    return Math.max(0, exp - Date.now());
  }

  function activateSpecialForm(baseId, formObj) {
    if (!formObj) return;
    var sfState = ensureSpecialFormsState();
    var bid = String(baseId);
    sfState.activeByBaseId[bid] = formObj.key;
    var durMs = typeof window.getSpecialFormDurationMs === "function" ? window.getSpecialFormDurationMs(formObj) : null;
    if (durMs && durMs > 0) {
      sfState.expiresByBaseId[bid] = Date.now() + durMs;
    } else {
      delete sfState.expiresByBaseId[bid];
    }
    if (Number(state.partnerId) === Number(baseId)) {
      sfState.partnerFormKey = formObj.key;
    }
  }

  function deactivateSpecialForm(baseId) {
    var sfState = ensureSpecialFormsState();
    var bid = String(baseId);
    delete sfState.activeByBaseId[bid];
    delete sfState.expiresByBaseId[bid];
    if (Number(state.partnerId) === Number(baseId)) {
      sfState.partnerFormKey = null;
    }
  }

  function pruneExpiredSpecialForms(silent) {
    var sfState = ensureSpecialFormsState();
    var now = Date.now();
    var expiredIds = [];
    Object.keys(sfState.expiresByBaseId).forEach(function (bid) {
      var exp = Number(sfState.expiresByBaseId[bid] || 0);
      if (exp > 0 && now >= exp) {
        expiredIds.push(bid);
      }
    });
    if (!expiredIds.length) return false;

    var expiredPartner = false;
    var expiredModalPoke = null;
    for (var i = 0; i < expiredIds.length; i++) {
      var bid = expiredIds[i];
      var oldKey = sfState.activeByBaseId[bid];
      var oldForm = (oldKey && typeof window.getSpecialFormByKey === "function") ? window.getSpecialFormByKey(oldKey) : null;
      delete sfState.activeByBaseId[bid];
      delete sfState.expiresByBaseId[bid];
      if (Number(state.partnerId) === Number(bid)) {
        sfState.partnerFormKey = null;
        expiredPartner = true;
      }
      if (modalState && modalState.pokemon && Number(modalState.pokemon.id) === Number(bid)) {
        expiredModalPoke = { poke: modalState.pokemon, form: oldForm };
      }
    }
    saveState();
    if (!silent) {
      updatePartnerButtonsUI();
      if (expiredPartner && state.screen === "battle" && battle.active) {
        renderPartnerInBattle();
      }
      if (expiredModalPoke) {
        var dexModal = document.getElementById("dex-modal");
        if (dexModal && !dexModal.classList.contains("hidden")) {
          var kindLabel = (expiredModalPoke.form && expiredModalPoke.form.kind === "primal") ? "원시회귀" : "메가진화";
          modalState.justSpecialMsg = "⏳ " + kindLabel + " 시간제한이 끝나 원래 모습(" + expiredModalPoke.poke.name + ")으로 돌아왔어요!";
          updateDexModalContent();
        }
      }
      if (state.screen === "pokedex") {
        renderPokedexScreen();
      }
    }
    return true;
  }

  function updateSpecialFormCountdownUI() {
    var sfState = ensureSpecialFormsState();
    var hasTimed = Object.keys(sfState.expiresByBaseId).length > 0;
    if (!hasTimed) return;

    updatePartnerButtonsUI();

    if (state.screen === "battle" && battle.active) {
      var partner = getPartnerPokemon();
      var sp = getActiveSpecialFormForBase(partner.id);
      var spBtn = document.getElementById("btn-battle-special-form");
      if (spBtn && sp) {
        var remMs = getSpecialFormRemainingMs(partner.id);
        if (remMs !== null) {
          spBtn.textContent = "⏳ " + sp.name + " (" + formatRemainingTimeShort(remMs) + ")";
        }
      }
    }

    var dexModal = document.getElementById("dex-modal");
    if (dexModal && !dexModal.classList.contains("hidden") && modalState && modalState.pokemon) {
      var mPoke = modalState.pokemon;
      var mSp = getActiveSpecialFormForBase(mPoke.id);
      if (mSp) {
        var mRem = getSpecialFormRemainingMs(mPoke.id);
        var spBadge = document.getElementById("modal-special-evo-badge");
        if (spBadge && mRem !== null) {
          spBadge.textContent = "⏳ " + formatRemainingTimeShort(mRem) + " · PokéAPI #" + mSp.pokeapiId;
        }
        var activeBtn = document.querySelector('#modal-special-evo-actions .special-evo-btn.is-active[data-spkey="' + mSp.key + '"]');
        if (activeBtn && mRem !== null) {
          var timeTag = activeBtn.querySelector(".sp-rem-time");
          if (timeTag) timeTag.textContent = " · ⏳ " + formatRemainingTimeShort(mRem);
        }
      }
    }
  }

  var specialFormTimerStarted = false;
  function startSpecialFormCountdownLoop() {
    if (specialFormTimerStarted) return;
    specialFormTimerStarted = true;
    setInterval(function () {
      pruneExpiredSpecialForms(false);
      updateSpecialFormCountdownUI();
    }, 1000);
  }

  function getActiveSpecialFormForBase(baseId) {
    var sfState = ensureSpecialFormsState();
    var bid = String(baseId);
    var key = sfState.activeByBaseId[bid];
    if (!key || typeof window.getSpecialFormByKey !== "function") return null;
    var formObj = window.getSpecialFormByKey(key);
    if (!formObj) return null;
    var durMs = typeof window.getSpecialFormDurationMs === "function" ? window.getSpecialFormDurationMs(formObj) : null;
    if (durMs && durMs > 0) {
      var exp = Number(sfState.expiresByBaseId[bid] || 0);
      if (exp > 0 && Date.now() >= exp) {
        delete sfState.activeByBaseId[bid];
        delete sfState.expiresByBaseId[bid];
        if (Number(state.partnerId) === Number(baseId)) sfState.partnerFormKey = null;
        return null;
      }
    }
    return formObj;
  }

  function getSpecialFormDisplayMeta(formObj) {
    if (!formObj) return null;
    var cached = typeof window.getSpecialFormCachedMeta === "function" ? window.getSpecialFormCachedMeta(formObj.key) : null;
    return {
      key: formObj.key,
      kind: formObj.kind,
      baseId: formObj.baseId,
      partnerId: formObj.partnerId || null,
      pokeapiId: formObj.pokeapiId,
      name: formObj.name,
      types: (cached && Array.isArray(cached.types) && cached.types.length) ? cached.types : formObj.types,
      item: formObj.item,
      ability: formObj.ability,
      baseStatTotal: cached && cached.baseStatTotal ? cached.baseStatTotal : null,
      hydrated: !!(cached && cached.hydrated)
    };
  }

  function applySpecialFormImage(imgEl, basePoke, formObj, useShiny, isBack) {
    if (!imgEl || !basePoke || !formObj) return;
    var reqId = String(++G.imageReqSeq);
    imgEl.referrerPolicy = "no-referrer";
    imgEl.dataset.reqId = reqId;
    imgEl.dataset.pokeId = String(formObj.pokeapiId || basePoke.id);
    imgEl.classList.remove("is-pixel-sprite", "is-over-shoulder-back", "offline-shiny-tint", "special-form-aura-mega", "special-form-aura-primal", "special-form-aura-fusion", "special-form-aura-crowned", "special-form-aura-form_change");
    imgEl.classList.add(formObj.kind === "primal" ? "special-form-aura-primal" : formObj.kind === "crowned" ? "special-form-aura-crowned" : formObj.kind === "form_change" ? "special-form-aura-form_change" : (formObj.kind === "fusion" || formObj.kind === "ultra_burst") ? "special-form-aura-fusion" : "special-form-aura-mega");

    var isOfflineNow = (typeof navigator !== "undefined" && navigator.onLine === false);
    var cands = (!isOfflineNow && typeof window.buildSpecialFormSpriteCandidates === "function")
      ? window.buildSpecialFormSpriteCandidates(formObj, !!useShiny, !!isBack)
      : [];

    function fallbackToBase() {
      if (imgEl.dataset.reqId !== reqId) return;
      if (isBack) {
        applyPartnerBackImage(imgEl, basePoke, !!useShiny);
      } else {
        applyPokemonImage(imgEl, basePoke, !!useShiny);
      }
      imgEl.classList.add(formObj.kind === "primal" ? "special-form-aura-primal" : formObj.kind === "crowned" ? "special-form-aura-crowned" : formObj.kind === "form_change" ? "special-form-aura-form_change" : (formObj.kind === "fusion" || formObj.kind === "ultra_burst") ? "special-form-aura-fusion" : "special-form-aura-mega");
    }

    function tryIdx(idx) {
      if (imgEl.dataset.reqId !== reqId) return;
      if (idx >= cands.length) {
        fallbackToBase();
        return;
      }
      var u = cands[idx];
      imgEl.onload = function () {
        if (imgEl.dataset.reqId !== reqId) return;
        var nw = imgEl.naturalWidth || 0;
        imgEl.classList.toggle("is-pixel-sprite", nw > 0 && nw <= 136);
      };
      imgEl.onerror = function () {
        if (imgEl.dataset.reqId !== reqId) return;
        tryIdx(idx + 1);
      };
      imgEl.src = u;
    }

    if (typeof window.fetchSpecialFormFromPokeApi === "function" && !isOfflineNow) {
      window.fetchSpecialFormFromPokeApi(formObj.key, function () {});
    }
    tryIdx(0);
  }

  function isPartnerSelectable(pokeId) {
    var nid = Number(pokeId);
    if (STARTER_PARTNER_IDS.indexOf(nid) !== -1) return true;
    return getOwnedCount(nid) >= 1;
  }

  function getPartnerPokemon() {
    var pid = Number(state.partnerId) || 25;
    if (!isPartnerSelectable(pid)) {
      pid = 25;
      state.partnerId = 25;
      state.partnerShiny = false;
    }
    var pObj = POKEMON_BY_ID[pid] || POKEMON_BY_ID[25] || window.POKEMON_DATA[0];
    if (state.partnerShiny && getShinyOwnedCount(pObj.id) < 1) {
      state.partnerShiny = false;
    }
    return pObj;
  }

  function setPartnerPokemon(pokeId, useShiny) {
    var nid = Number(pokeId);
    if (!POKEMON_BY_ID[nid] || !isPartnerSelectable(nid)) return false;
    state.partnerId = nid;
    state.partnerShiny = !!(useShiny && getShinyOwnedCount(nid) >= 1);
    if (!state.specialForms) state.specialForms = { activeByBaseId: {}, partnerFormKey: null };
    state.specialForms.partnerFormKey = state.specialForms.activeByBaseId[String(nid)] || null;
    saveState();
    updatePartnerButtonsUI();
    if (state.screen === "battle" && battle.active) {
      renderPartnerInBattle();
    }
    if (state.screen === "pokedex") {
      renderPokedexScreen();
    }
    return true;
  }

  function makePartnerBackFallbackSvg(pokemon, useShiny) {
    var primaryType = (pokemon && pokemon.types && pokemon.types[0]) || "노말";
    var colorMap = {
      "전기": "#ffd43b", "불꽃": "#ff8743", "물": "#4dabf7", "풀": "#69db7c",
      "에스퍼": "#f783ac", "페어리": "#faa2c1", "드래곤": "#748ffc", "악": "#495057",
      "강철": "#adb5bd", "바위": "#c08552", "땅": "#e0a96d", "얼음": "#99e9f2",
      "격투": "#e8590c", "독": "#be4bdb", "벌레": "#94d82d", "비행": "#74c0fc",
      "고스트": "#845ef7", "노말": "#dee2e6"
    };
    var bodyCol = useShiny ? "#ffe066" : (colorMap[primaryType] || "#ffd43b");
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">' +
      '<path d="M96,128 Q132,126 142,92 Q124,104 98,112 Z" fill="' + bodyCol + '" stroke="#232538" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M48,62 L30,22 Q52,28 66,50 Z" fill="' + bodyCol + '" stroke="#232538" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M88,58 L118,20 Q120,42 102,64 Z" fill="' + bodyCol + '" stroke="#232538" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M40,146 C36,116 44,92 56,82 C46,64 56,40 80,40 C104,40 112,64 102,82 C112,96 114,120 106,146 Z" fill="' + bodyCol + '" stroke="#232538" stroke-width="5.5" stroke-linejoin="round"/>' +
      '</svg>';
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

  function applyPartnerBackImage(imgEl, pokemon, useShiny) {
    if (!imgEl || !pokemon) return;
    var reqId = String(++G.imageReqSeq);
    imgEl.referrerPolicy = "no-referrer";
    imgEl.dataset.reqId = reqId;
    imgEl.dataset.pokeId = String(pokemon.id);
    imgEl.dataset.isBack = "1";
    imgEl.classList.remove("is-pixel-sprite", "is-over-shoulder-back", "offline-shiny-tint");

    var backKey = pokemon.id + (useShiny ? "_bs" : "_bn");
    var builtinMap = window.BUILTIN_BACK_SPRITES || {};
    var offlineMap = window.OFFLINE_SPRITE_DATA_URIS || {};

    // 1순위: 로컬 사전 번들 뒷모습 데이터(OFFLINE_SPRITE_DATA_URIS['25_bn' 등])
    if (offlineMap[backKey]) {
      imgEl.onload = null;
      imgEl.onerror = null;
      imgEl.src = offlineMap[backKey];
      imgEl.dataset.backSource = "offline_bundle";
      return;
    }

    var pfx = useShiny ? "shiny/" : "";
    var isOfflineNow = (typeof navigator !== "undefined" && navigator.onLine === false);
    var candidates = [];
    if (!isOfflineNow && window.HAS_LOCAL_SPRITES_DIR && typeof window.location !== "undefined" && window.location.protocol !== "blob:") {
      candidates.push("./sprites/back/" + pfx + pokemon.id + ".png");
    }
    if (!isOfflineNow) {
      candidates.push("https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/back/" + pfx + pokemon.id + ".png");
      candidates.push("https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/" + pfx + pokemon.id + ".png");
      if (useShiny) {
        candidates.push("https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/back/" + pokemon.id + ".png");
      }
    }

    function useFallbackBackView() {
      if (imgEl.dataset.reqId !== reqId) return;
      // 기본 스타팅 5종(피카츄·이상해씨·파이리·꼬부기·이브이)은 정밀 제작된 내장 뒷모습 일러스트 즉시 표시!
      if (builtinMap[backKey] || builtinMap[pokemon.id + "_bn"]) {
        imgEl.onerror = null;
        imgEl.src = builtinMap[backKey] || builtinMap[pokemon.id + "_bn"];
        imgEl.dataset.backSource = "builtin_svg";
        return;
      }
      // 8·9세대 등 공식 back 도트가 없는 종이거나 오프라인일 때: 캐시된 실물 스프라이트를 우상단 대각선 어깨너머 시점으로 표시, 없으면 뒷모습 SVG!
      lookupCachedPokemonBlobUrl(pokemon, !!useShiny, function (cachedHit) {
        if (imgEl.dataset.reqId !== reqId) return;
        if (cachedHit && cachedHit.url) {
          imgEl.classList.add("is-over-shoulder-back");
          imgEl.onerror = function () {
            if (imgEl.dataset.reqId !== reqId) return;
            imgEl.classList.remove("is-over-shoulder-back");
            imgEl.src = makePartnerBackFallbackSvg(pokemon, useShiny);
            imgEl.dataset.backSource = "fallback_svg";
          };
          imgEl.src = cachedHit.url;
          imgEl.dataset.backSource = "over_shoulder";
        } else if (!isOfflineNow) {
          var frontUrl = getSpriteUrlBases().home + (useShiny ? "shiny/" : "") + pokemon.id + ".png";
          imgEl.classList.add("is-over-shoulder-back");
          imgEl.onerror = function () {
            if (imgEl.dataset.reqId !== reqId) return;
            imgEl.classList.remove("is-over-shoulder-back");
            imgEl.src = makePartnerBackFallbackSvg(pokemon, useShiny);
            imgEl.dataset.backSource = "fallback_svg";
          };
          imgEl.src = frontUrl;
          imgEl.dataset.backSource = "over_shoulder_live";
        } else {
          imgEl.src = makePartnerBackFallbackSvg(pokemon, useShiny);
          imgEl.dataset.backSource = "fallback_svg";
        }
      });
    }

    // poke-sprites-v1 캐시 내 공식 back 스프라이트 우선 확인
    if (canUseSpriteCacheStorage()) {
      window.caches.open("poke-sprites-v1").then(function (cache) {
        var checkUrls = [
          "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/back/" + pfx + pokemon.id + ".png",
          "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/" + pfx + pokemon.id + ".png"
        ];
        var idx = 0;
        function nextCache() {
          if (imgEl.dataset.reqId !== reqId) return;
          if (idx >= checkUrls.length) {
            tryNetworkCandidates(0);
            return;
          }
          var u = checkUrls[idx++];
          cache.match(u).then(function (resp) {
            if (resp && resp.ok) {
              resp.blob().then(function (blob) {
                if (imgEl.dataset.reqId !== reqId) return;
                var bUrl = URL.createObjectURL(blob);
                imgEl.classList.add("is-pixel-sprite");
                imgEl.src = bUrl;
                imgEl.dataset.backSource = "cache_back_png";
              });
            } else {
              nextCache();
            }
          }).catch(nextCache);
        }
        nextCache();
      }).catch(function () { tryNetworkCandidates(0); });
    } else {
      tryNetworkCandidates(0);
    }

    function tryNetworkCandidates(cIdx) {
      if (imgEl.dataset.reqId !== reqId) return;
      if (cIdx >= candidates.length) {
        useFallbackBackView();
        return;
      }
      var tryUrl = candidates[cIdx];
      imgEl.onload = function () {
        if (imgEl.dataset.reqId !== reqId) return;
        var nw = imgEl.naturalWidth || 0;
        imgEl.classList.toggle("is-pixel-sprite", nw > 0 && nw <= 136);
        imgEl.dataset.backSource = "official_back_png";
        if (canUseSpriteCacheStorage() && tryUrl.indexOf("https://") === 0) {
          window.caches.open("poke-sprites-v1").then(function (c) { c.add(tryUrl).catch(function () {}); });
        }
      };
      imgEl.onerror = function () {
        if (imgEl.dataset.reqId !== reqId) return;
        tryNetworkCandidates(cIdx + 1);
      };
      imgEl.src = tryUrl;
    }
  }

  function updatePartnerButtonsUI() {
    var partner = getPartnerPokemon();
    var sp = getActiveSpecialFormForBase(partner.id);
    var spMeta = sp ? getSpecialFormDisplayMeta(sp) : null;
    var dispName = spMeta ? spMeta.name : partner.name;
    var remMs = sp ? getSpecialFormRemainingMs(partner.id) : null;
    var timeSuffix = (remMs !== null) ? (" (" + formatRemainingTimeShort(remMs) + ")") : "";
    var pTitleBtn = document.getElementById("btn-open-partner-title");
    if (pTitleBtn) {
      pTitleBtn.textContent = "🤝 파트너: " + (state.partnerShiny ? "✨" : "") + dispName + timeSuffix;
    }
    var pTopBtn = document.getElementById("btn-top-partner");
    if (pTopBtn) {
      pTopBtn.textContent = "🤝 " + (state.partnerShiny ? "✨" : "") + dispName + timeSuffix;
      pTopBtn.classList.toggle("hidden", state.screen === "battle");
    }
  }

  function toggleBattlePartnerSpecialForm() {
    var partner = getPartnerPokemon();
    var forms = typeof window.getSpecialFormsForBaseId === "function" ? window.getSpecialFormsForBaseId(partner.id) : [];
    if (!forms.length) return;
    if (!state.specialForms) state.specialForms = { activeByBaseId: {}, partnerFormKey: null };
    var curKey = state.specialForms.activeByBaseId[String(partner.id)] || null;
    var curIdx = -1;
    for (var i = 0; i < forms.length; i++) {
      if (forms[i].key === curKey) { curIdx = i; break; }
    }
    var nextForm = (curIdx + 1 < forms.length) ? forms[curIdx + 1] : null;
    // 합체진화 폼은 파트너 전설이 없어도 배틀 미리보기/소유 시 바로 전환 가능하되, 울트라버스트는 황혼/새벽 다음 순서로 자연 순환
    if (nextForm) {
      activateSpecialForm(partner.id, nextForm);
      if (window.SoundFX && window.SoundFX.evolveFanfare) window.SoundFX.evolveFanfare();
    } else {
      deactivateSpecialForm(partner.id);
      if (window.SoundFX && window.SoundFX.click) window.SoundFX.click();
    }
    saveState();
    updatePartnerButtonsUI();
    renderPartnerInBattle();
  }

  function renderPartnerInBattle() {
    var partner = getPartnerPokemon();
    var sp = getActiveSpecialFormForBase(partner.id);
    var spMeta = sp ? getSpecialFormDisplayMeta(sp) : null;
    var dispName = spMeta ? spMeta.name : partner.name;
    var dispTypes = spMeta ? spMeta.types : partner.types;

    var pNameEl = document.getElementById("battle-partner-name");
    if (pNameEl) {
      pNameEl.textContent = (state.partnerShiny ? "✨ " : "") + dispName;
    }
    var pTypesEl = document.getElementById("battle-partner-types");
    if (pTypesEl) {
      pTypesEl.innerHTML = renderTypeBadgesHtml(dispTypes);
    }
    var pImgEl = document.getElementById("battle-partner-img");
    if (pImgEl) {
      if (sp) {
        applySpecialFormImage(pImgEl, partner, sp, !!state.partnerShiny, true);
      } else {
        pImgEl.classList.remove("special-form-aura-mega", "special-form-aura-primal", "special-form-aura-fusion", "special-form-aura-crowned", "special-form-aura-form_change");
        applyPartnerBackImage(pImgEl, partner, !!state.partnerShiny);
      }
    }
    var spBtn = document.getElementById("btn-battle-special-form");
    if (spBtn) {
      var forms = typeof window.getSpecialFormsForBaseId === "function" ? window.getSpecialFormsForBaseId(partner.id) : [];
      if (!forms.length) {
        spBtn.classList.add("hidden");
      } else {
        spBtn.classList.remove("hidden");
        spBtn.classList.toggle("is-active", !!sp);
        if (sp) {
          var spRemMs = getSpecialFormRemainingMs(partner.id);
          spBtn.textContent = (spRemMs !== null)
            ? ("⏳ " + sp.name + " (" + formatRemainingTimeShort(spRemMs) + ")")
            : ("✨ " + sp.name + " (해제/다음)");
        } else {
          var f0 = forms[0];
          spBtn.textContent = f0.kind === "primal"
            ? "🌋 원시회귀 (3분)"
            : f0.kind === "fusion"
              ? "🧬 합체진화"
              : f0.kind === "crowned"
                ? (f0.key === "zacian-crowned" ? "⚔️ 검의 왕" : "🛡️ 방패의 왕")
                : f0.kind === "form_change"
                  ? "🔄 폼 체인지"
                  : "🌈 메가진화 (3분)";
        }
        spBtn.onclick = toggleBattlePartnerSpecialForm;
      }
    }
  }

  function triggerPartnerAttackMotion() {
    var wrap = document.querySelector(".partner-art-wrap");
    if (!wrap) return;
    wrap.classList.remove("attack-lunge");
    void wrap.offsetWidth;
    wrap.classList.add("attack-lunge");
    setTimeout(function () { wrap.classList.remove("attack-lunge"); }, 460);
  }

  function openPartnerSelectModal() {
    window.SoundFX.click();
    renderPartnerSelectModal();
    var modal = document.getElementById("partner-select-modal");
    if (modal) modal.classList.remove("hidden");
  }

  function renderPartnerSelectModal() {
    var curPartner = getPartnerPokemon();
    var frontImg = document.getElementById("partner-preview-front-img");
    var backImg = document.getElementById("partner-preview-back-img");
    var titleEl = document.getElementById("partner-preview-title");
    var typesEl = document.getElementById("partner-preview-types");
    if (frontImg) applyPokemonImage(frontImg, curPartner, !!state.partnerShiny);
    if (backImg) applyPartnerBackImage(backImg, curPartner, !!state.partnerShiny);
    if (titleEl) {
      titleEl.textContent = (state.partnerShiny ? "✨ 색이 다른 " : "") + padDexNum(curPartner.id) + " " + curPartner.name;
    }
    if (typesEl) {
      typesEl.innerHTML = renderTypeBadgesHtml(curPartner.types);
    }

    var grid = document.getElementById("partner-candidates-grid");
    if (!grid) return;

    // 후보 목록 구성: 기본 스타팅 5종 + 보유(owned >= 1) 포켓몬 전체 (중복 제거)
    var seen = {};
    var cands = [];
    for (var sIdx = 0; sIdx < STARTER_PARTNER_IDS.length; sIdx++) {
      var sid = STARTER_PARTNER_IDS[sIdx];
      var sp = POKEMON_BY_ID[sid];
      if (sp) {
        seen[sid] = true;
        cands.push({ poke: sp, isStarter: true, shiny: false });
        if (getShinyOwnedCount(sid) >= 1) {
          cands.push({ poke: sp, isStarter: false, shiny: true });
        }
      }
    }
    for (var i = 0; i < window.POKEMON_DATA.length; i++) {
      var p = window.POKEMON_DATA[i];
      var ownedCnt = getOwnedCount(p.id);
      if (ownedCnt < 1) continue;
      var shOwned = getShinyOwnedCount(p.id);
      var normalOwned = Math.max(0, ownedCnt - shOwned);
      if (!seen[p.id] && (normalOwned >= 1 || shOwned === 0)) {
        seen[p.id] = true;
        cands.push({ poke: p, isStarter: false, shiny: false });
      }
      if (shOwned >= 1 && STARTER_PARTNER_IDS.indexOf(p.id) === -1) {
        cands.push({ poke: p, isStarter: false, shiny: true });
      }
    }

    var html = "";
    for (var ci = 0; ci < cands.length; ci++) {
      var item = cands[ci];
      var isSel = (curPartner.id === item.poke.id && (!!state.partnerShiny === !!item.shiny));
      var owned = getOwnedCount(item.poke.id);
      var tagTxt = item.shiny
        ? ("✨ 이로치 보유 " + getShinyOwnedCount(item.poke.id))
        : (owned >= 1 ? ("🎒 보유 " + owned + "마리") : "🌟 기본 파트너");
      html +=
        '<button type="button" class="partner-cand-card' + (isSel ? ' selected' : '') + '" data-pid="' + item.poke.id + '" data-pshiny="' + (item.shiny ? '1' : '0') + '">' +
          '<img class="partner-cand-img" alt="' + item.poke.name + '" referrerpolicy="no-referrer" decoding="async" />' +
          '<span class="partner-cand-name">' + (item.shiny ? '✨ ' : '') + item.poke.name + '</span>' +
          '<span class="partner-cand-tag">' + (isSel ? '⭐ 현재 파트너' : tagTxt) + '</span>' +
        '</button>';
    }
    grid.innerHTML = html;

    var cards = grid.querySelectorAll(".partner-cand-card");
    for (var k = 0; k < cards.length; k++) {
      (function (cardEl, itemObj) {
        var cImg = cardEl.querySelector(".partner-cand-img");
        applyPokemonImage(cImg, itemObj.poke, itemObj.shiny);
        cardEl.addEventListener("click", function () {
          setPartnerPokemon(itemObj.poke.id, itemObj.shiny);
          window.SoundFX.correct();
      if (state.screen === 'battle') triggerPartnerAttackMotion();
          renderPartnerSelectModal();
        });
      })(cards[k], cands[k]);
    }
  }

  function applyPokemonImage(imgEl, pokemon, useShiny) {
    if (!imgEl || !pokemon) return;
    var reqId = String(++G.imageReqSeq);
    var isBattleImg = imgEl.id === "battle-pokemon-img";
    var cacheKey = pokemon.id + (useShiny ? "_s" : "_n");
    imgEl.referrerPolicy = "no-referrer";
    imgEl.dataset.reqId = reqId;
    imgEl.dataset.pokeId = String(pokemon.id);
    imgEl.dataset.pokeShiny = useShiny ? "1" : "0";
    imgEl.dataset.usingFallback = "0";
    imgEl.classList.remove("is-pixel-sprite", "offline-shiny-tint");

    if (window.OFFLINE_SPRITE_DATA_URIS && window.OFFLINE_SPRITE_DATA_URIS[cacheKey]) {
      DATA_URI_CACHE[cacheKey] = window.OFFLINE_SPRITE_DATA_URIS[cacheKey];
    }
    if (DATA_URI_CACHE[cacheKey]) {
      imgEl.onload = function () {
        if (imgEl.dataset.reqId !== reqId) return;
        if (imgEl.dataset.savedAlt !== undefined) imgEl.alt = imgEl.dataset.savedAlt;
        if (isBattleImg) setBattleSpinnerVisible(false);
        var nw = imgEl.naturalWidth || 0;
        var isSvgData = DATA_URI_CACHE[cacheKey].indexOf("data:image/svg+xml") === 0;
        imgEl.classList.toggle("is-pixel-sprite", !isSvgData && nw > 0 && nw <= 136);
      };
      imgEl.onerror = null;
      imgEl.src = DATA_URI_CACHE[cacheKey];
      if (imgEl.dataset.savedAlt !== undefined) imgEl.alt = imgEl.dataset.savedAlt;
      if (isBattleImg) setBattleSpinnerVisible(false);
      return;
    }

    // 1순위: 기기 내 영구 포켓몬 캐시(poke-sprites-v1) 직접 조회 — 비행기 모드(오프라인)에서도 2ms 안에 실물 포켓몬 즉시 렌더링!
    lookupCachedPokemonBlobUrl(pokemon, !!useShiny, function (cachedHit) {
      if (imgEl.dataset.reqId !== reqId) return;
      if (cachedHit && cachedHit.url) {
        imgEl.onload = function () {
          if (imgEl.dataset.reqId !== reqId) return;
          if (imgEl.dataset.savedAlt !== undefined) imgEl.alt = imgEl.dataset.savedAlt;
          if (isBattleImg) setBattleSpinnerVisible(false);
          var nw = imgEl.naturalWidth || 0;
          imgEl.classList.toggle("is-pixel-sprite", nw > 0 && nw <= 136);
          imgEl.classList.toggle("offline-shiny-tint", !!cachedHit.isTint);
        };
        imgEl.onerror = function () {
          if (imgEl.dataset.reqId !== reqId) return;
          finishWithFallbackSvg(imgEl, pokemon, useShiny, reqId, isBattleImg);
        };
        imgEl.dataset.usingFallback = "0";
        imgEl.classList.toggle("offline-shiny-tint", !!cachedHit.isTint);
        imgEl.src = cachedHit.url;
        if (imgEl.dataset.savedAlt !== undefined) imgEl.alt = imgEl.dataset.savedAlt;
        if (isBattleImg) setBattleSpinnerVisible(false);
        return;
      }

      // 2순위: 현재 완전 오프라인(비행기 모드)이고 아직 캐시에 없는 번호라면 서킷 브레이커 오염 없이 즉시 폴백 표시
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        finishWithFallbackSvg(imgEl, pokemon, useShiny, reqId, isBattleImg);
        return;
      }

      if (
        (netState.consecutiveTotalFailures >= 6 || (netState.jsdelivr === "blocked" && netState.rawGitHub === "blocked" && G.fetchBridgeFailures >= 3)) &&
        netState.rawGitHub !== "ok" &&
        netState.jsdelivr !== "ok" &&
        netState.pokeApi !== "ok"
      ) {
        finishWithFallbackSvg(imgEl, pokemon, useShiny, reqId, isBattleImg);
        return;
      }

      var candidates = [];
      if (window.HAS_LOCAL_SPRITES_FOLDER || window.location.protocol === "https:" || window.location.protocol === "http:") {
        if (!useShiny && window.HAS_LOCAL_HD_SPRITES) {
          pushUnique(candidates, "./sprites/home/" + pokemon.id + ".png");
        }
        if (window.HAS_LOCAL_SPRITES_FOLDER) {
          pushUnique(candidates, "./sprites/" + (useShiny ? "shiny/" : "") + pokemon.id + ".png");
        }
      }
      var extCands = buildPokemonImageCandidates(pokemon, !!useShiny);
      for (var ec = 0; ec < extCands.length; ec++) pushUnique(candidates, extCands[ec]);
      var b = getSpriteUrlBases();
      pushUnique(candidates, b.compact + (useShiny ? "shiny/" : "") + pokemon.id + ".png");
      var idx = 0;
      var apiTried = false;
      var watchdogId = null;

      if (isBattleImg) setBattleSpinnerVisible(true);
      if (!imgEl.dataset.savedAlt) imgEl.dataset.savedAlt = imgEl.alt || "";
      imgEl.alt = "";

      function clearWatchdog() {
        if (watchdogId !== null) {
          clearTimeout(watchdogId);
          watchdogId = null;
        }
      }

      function tryNext() {
        if (imgEl.dataset.reqId !== reqId) {
          clearWatchdog();
          return;
        }
        clearWatchdog();

        if (idx < candidates.length) {
          var nextUrl = candidates[idx++];
          watchdogId = setTimeout(function () {
            if (imgEl.dataset.reqId !== reqId) return;
            tryNext();
          }, 2200);
          imgEl.src = nextUrl;
          return;
        }

        if (!apiTried && netState.pokeApi !== "blocked") {
          apiTried = true;
          fetchPokeApiSpriteUrls(pokemon.id, function (apiEntry) {
            if (imgEl.dataset.reqId !== reqId) return;
            if (apiEntry) {
              var extra = useShiny ? apiEntry.shiny : apiEntry.normal;
              for (var j = 0; j < extra.length; j++) pushUnique(candidates, extra[j]);
              if (idx < candidates.length) {
                tryNext();
                return;
              }
            }
            netState.consecutiveTotalFailures += 1;
            finishWithFallbackSvg(imgEl, pokemon, useShiny, reqId, isBattleImg);
          });
          return;
        }

        if (G.fetchBridgeFailures < 3 && typeof window.fetch === "function" && candidates.length > 0) {
          var bridgeUrl = candidates[0];
          for (var cIdx = 0; cIdx < candidates.length; cIdx++) {
            if (candidates[cIdx].indexOf("cdn.jsdelivr.net") !== -1 || candidates[cIdx].indexOf("unpkg.com") !== -1) {
              bridgeUrl = candidates[cIdx];
              break;
            }
          }
          fetchUrlAsDataUri(bridgeUrl, function (dataUri) {
            if (imgEl.dataset.reqId !== reqId) return;
            if (dataUri) {
              DATA_URI_CACHE[cacheKey] = dataUri;
              G.fetchBridgeFailures = 0;
              netState.consecutiveTotalFailures = 0;
              imgEl.dataset.usingFallback = "0";
              imgEl.src = dataUri;
              if (imgEl.dataset.savedAlt !== undefined) imgEl.alt = imgEl.dataset.savedAlt;
              if (isBattleImg) setBattleSpinnerVisible(false);
              return;
            }
            G.fetchBridgeFailures += 1;
            netState.consecutiveTotalFailures += 1;
            finishWithFallbackSvg(imgEl, pokemon, useShiny, reqId, isBattleImg);
          });
          return;
        }

        netState.consecutiveTotalFailures += 1;
        finishWithFallbackSvg(imgEl, pokemon, useShiny, reqId, isBattleImg);
      }

      imgEl.onload = function () {
        if (imgEl.dataset.reqId !== reqId) return;
        clearWatchdog();
        if (imgEl.dataset.savedAlt !== undefined) imgEl.alt = imgEl.dataset.savedAlt;
        if (isBattleImg) setBattleSpinnerVisible(false);
        if (imgEl.src.indexOf("data:image/svg+xml") !== 0) {
          netState.consecutiveTotalFailures = 0;
          if (imgEl.src.indexOf("jsdelivr.net") !== -1 || imgEl.src.indexOf("unpkg.com") !== -1) {
            netState.jsdelivr = "ok";
          } else if (imgEl.src.indexOf("raw.githubusercontent.com") !== -1) {
            netState.rawGitHub = "ok";
          }
          var nw = imgEl.naturalWidth || 0;
          var isSvg = imgEl.src.indexOf(".svg") !== -1;
          imgEl.classList.toggle("is-pixel-sprite", !isSvg && nw > 0 && nw <= 136);
          // 온라인에서 불러온 포켓몬 이미지는 영구 캐시에도 CORS 정식 사본으로 자동 저장!
          var loadedTier = useShiny ? "shiny" : (imgEl.src.indexOf("/other/home/") !== -1 ? "hd" : "fast");
          saveUrlToPokemonCacheSilently(imgEl.src, pokemon.id, loadedTier);
        }
      };

      imgEl.onerror = function () {
        if (imgEl.dataset.reqId !== reqId) return;
        tryNext();
      };

      tryNext();
    });
  }

  function fetchUrlAsDataUri(targetUrl, cb) {
    var done = false;
    var ctrl = typeof window.AbortController === "function" ? new window.AbortController() : null;
    var tId = setTimeout(function () {
      if (done) return;
      done = true;
      if (ctrl) { try { ctrl.abort(); } catch (e) {} }
      cb(null);
    }, 2000);
    try {
      var opts = ctrl ? { signal: ctrl.signal } : {};
      window.fetch(targetUrl, opts)
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          if (targetUrl.indexOf(".svg") !== -1) {
            return res.text().then(function (svgTxt) {
              if (svgTxt.indexOf("<svg") === -1) throw new Error("Not SVG");
              if (svgTxt.indexOf("width=") === -1) svgTxt = svgTxt.replace("<svg", '<svg width="240" height="240"');
              return "data:image/svg+xml;utf8," + encodeURIComponent(svgTxt);
            });
          }
          return res.blob().then(function (blob) {
            return new Promise(function (resolve, reject) {
              var reader = new FileReader();
              reader.onloadend = function () { resolve(reader.result); };
              reader.onerror = reject;
              reader.readAsDataURL(blob);
            });
          });
        })
        .then(function (uri) {
          if (done) return;
          done = true;
          clearTimeout(tId);
          cb(typeof uri === "string" && uri.indexOf("data:") === 0 ? uri : null);
        })
        .catch(function () {
          if (done) return;
          done = true;
          clearTimeout(tId);
          cb(null);
        });
    } catch (e) {
      if (!done) {
        done = true;
        clearTimeout(tId);
        cb(null);
      }
    }
  }

  function finishWithFallbackSvg(imgEl, pokemon, useShiny, reqId, isBattleImg) {
    if (imgEl.dataset.reqId !== reqId) return;
    if (useShiny && canUseSpriteCacheStorage() && imgEl.dataset.triedNormalTint !== reqId) {
      imgEl.dataset.triedNormalTint = reqId;
      lookupCachedPokemonBlobUrl(pokemon, false, function (normHit) {
        if (imgEl.dataset.reqId !== reqId) return;
        if (normHit && normHit.url) {
          imgEl.dataset.usingFallback = "0";
          imgEl.classList.add("offline-shiny-tint");
          imgEl.onload = function () {
            if (imgEl.dataset.reqId !== reqId) return;
            if (imgEl.dataset.savedAlt !== undefined) imgEl.alt = imgEl.dataset.savedAlt;
            if (isBattleImg) setBattleSpinnerVisible(false);
          };
          imgEl.onerror = null;
          imgEl.src = normHit.url;
          if (imgEl.dataset.savedAlt !== undefined) imgEl.alt = imgEl.dataset.savedAlt;
          if (isBattleImg) setBattleSpinnerVisible(false);
          return;
        }
        finishWithFallbackSvg(imgEl, pokemon, false, reqId, isBattleImg);
      });
      return;
    }
    imgEl.dataset.usingFallback = "1";
    imgEl.classList.remove("is-pixel-sprite");
    imgEl.onload = function () {
      if (imgEl.dataset.reqId !== reqId) return;
      if (imgEl.dataset.savedAlt !== undefined) imgEl.alt = imgEl.dataset.savedAlt;
      if (isBattleImg) setBattleSpinnerVisible(false);
    };
    imgEl.onerror = null;
    imgEl.src = getPokemonFallbackSvg(pokemon, !!useShiny);
    if (imgEl.dataset.savedAlt !== undefined) imgEl.alt = imgEl.dataset.savedAlt;
    if (isBattleImg) setBattleSpinnerVisible(false);
  }

  function upgradeFallbackImagesInDom() {
    var imgs = document.querySelectorAll('img[data-using-fallback="1"]');
    for (var i = 0; i < imgs.length; i++) {
      var el = imgs[i];
      var pid = Number(el.dataset.pokeId);
      var shiny = el.dataset.pokeShiny === "1";
      var pObj = POKEMON_BY_ID[pid];
      if (pObj) applyPokemonImage(el, pObj, shiny);
    }
  }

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
  G.DEX_PAGE_CHUNK = DEX_PAGE_CHUNK;
  G.GYM_TITLES_BY_REGION = GYM_TITLES_BY_REGION;
  G.POKEMON_BY_ID = POKEMON_BY_ID;
  G.POKE_SPRITE_CACHE_NAME = POKE_SPRITE_CACHE_NAME;
  G.QUESTION_BY_ID = QUESTION_BY_ID;
  G.REGION_BG_IMAGES = REGION_BG_IMAGES;
  G.STAGE_PRESET_DEFS = STAGE_PRESET_DEFS;
  G.activateSpecialForm = activateSpecialForm;
  G.addDaysLocalStr = addDaysLocalStr;
  G.applyPokemonImage = applyPokemonImage;
  G.applySavedPayload = applySavedPayload;
  G.applySpecialFormImage = applySpecialFormImage;
  G.battle = battle;
  G.buildSerializableState = buildSerializableState;
  G.canUseSpriteCacheStorage = canUseSpriteCacheStorage;
  G.checkQuizState = checkQuizState;
  G.chooseGradeStage = chooseGradeStage;
  G.closeRoutineModal = closeRoutineModal;
  G.countUnitCorrect = countUnitCorrect;
  G.deactivateSpecialForm = deactivateSpecialForm;
  G.dexRenderState = dexRenderState;
  G.ensureSpecialFormsState = ensureSpecialFormsState;
  G.ensureTodayRoutine = ensureTodayRoutine;
  G.field = field;
  G.firstStageIndexWithUnits = firstStageIndexWithUnits;
  G.formatRemainingTimeShort = formatRemainingTimeShort;
  G.formatShortDate = formatShortDate;
  G.getActiveSpecialFormForBase = getActiveSpecialFormForBase;
  G.getRoutineSummary = getRoutineSummary;
  G.getSpecialFormDisplayMeta = getSpecialFormDisplayMeta;
  G.getSpecialFormRemainingMs = getSpecialFormRemainingMs;
  G.getSpriteUrlBases = getSpriteUrlBases;
  G.getSubjectStage = getSubjectStage;
  G.getTodayLocalStr = getTodayLocalStr;
  G.getUnitTargetCount = getUnitTargetCount;
  G.interactiveState = interactiveState;
  G.isLateSubjectOn = isLateSubjectOn;
  G.isPartnerSelectable = isPartnerSelectable;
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
  G.renderPartnerInBattle = renderPartnerInBattle;
  G.renderRoutineModal = renderRoutineModal;
  G.resetSaveData = resetSaveData;
  G.saveState = saveState;
  G.shuffle = shuffle;
  G.state = state;
  G.subjectBadge = subjectBadge;
  G.syncTiersFromUnits = syncTiersFromUnits;
  G.updatePartnerButtonsUI = updatePartnerButtonsUI;
  G.upgradeFallbackImagesInDom = upgradeFallbackImagesInDom;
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
