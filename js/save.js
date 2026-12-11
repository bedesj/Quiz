// 포켓몬 퀴즈 대모험 - 저장·불러오기·백업(localStorage, IndexedDB)
(function () {
  var G = window.PokeQuizInternal;
  // 다른 파일에서 만든 값
  var CREATIVE_DIFF_TIERS = G.CREATIVE_DIFF_TIERS;
  var LEGACY_STORAGE_KEY = G.LEGACY_STORAGE_KEY;
  var STORAGE_KEY = G.STORAGE_KEY;
  var state = G.state;
  // 다른 파일의 함수 부르기
  function ensureTodayRoutine() { return G.ensureTodayRoutine.apply(this, arguments); }
  function findUnitIdxForTier() { return G.findUnitIdxForTier.apply(this, arguments); }
  function getTodayLocalStr() { return G.getTodayLocalStr.apply(this, arguments); }
  function lateSubjects() { return G.lateSubjects.apply(this, arguments); }
  function syncTiersFromUnits() { return G.syncTiersFromUnits.apply(this, arguments); }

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
  // 다른 파일에서 쓰는 이름
  G.applySavedPayload = applySavedPayload;
  G.buildSerializableState = buildSerializableState;
  G.loadState = loadState;
  G.normalizeDexEntry = normalizeDexEntry;
  G.resetSaveData = resetSaveData;
  G.restoreFromIndexedDbIfEmpty = restoreFromIndexedDbIfEmpty;
  G.saveState = saveState;
})();
