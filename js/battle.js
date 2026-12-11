// 포켓몬 퀴즈 대모험 - 배틀 진행, 문제 고르기, 포획·도망
(function () {
  var G = window.PokeQuizInternal;
  // 다른 파일에서 만든 값
  var ALL_STATIC_QUESTIONS = G.ALL_STATIC_QUESTIONS;
  var CREATIVE_DIFF_MIN = G.CREATIVE_DIFF_MIN;
  var GYM_TITLES_BY_REGION = G.GYM_TITLES_BY_REGION;
  var battle = G.battle;
  var state = G.state;
  // 다른 파일의 함수 부르기
  function applyPokemonImage() { return G.applyPokemonImage.apply(this, arguments); }
  function clearBattleTimers() { return G.clearBattleTimers.apply(this, arguments); }
  function getActiveReviewEntries() { return G.getActiveReviewEntries.apply(this, arguments); }
  function getRoutineSummary() { return G.getRoutineSummary.apply(this, arguments); }
  function isCaught() { return G.isCaught.apply(this, arguments); }
  function isLateSubjectOn() { return G.isLateSubjectOn.apply(this, arguments); }
  function isQuestionInCurrentStage() { return G.isQuestionInCurrentStage.apply(this, arguments); }
  function lateSubjects() { return G.lateSubjects.apply(this, arguments); }
  function padDexNum() { return G.padDexNum.apply(this, arguments); }
  function pickNextRoutineSubject() { return G.pickNextRoutineSubject.apply(this, arguments); }
  function pushUnique() { return G.pushUnique.apply(this, arguments); }
  function reconstructReviewQuestion() { return G.reconstructReviewQuestion.apply(this, arguments); }
  function renderPartnerInBattle() { return G.renderPartnerInBattle.apply(this, arguments); }
  function renderQuestionAndChoices() { return G.renderQuestionAndChoices.apply(this, arguments); }
  function renderTypeBadgesHtml() { return G.renderTypeBadgesHtml.apply(this, arguments); }
  function rollIsShiny() { return G.rollIsShiny.apply(this, arguments); }
  function showScreen() { return G.showScreen.apply(this, arguments); }
  function shuffle() { return G.shuffle.apply(this, arguments); }
  function stopFieldLoop() { return G.stopFieldLoop.apply(this, arguments); }
  function usesBaseGenerators() { return G.usesBaseGenerators.apply(this, arguments); }

  // ---------------- 6. 배틀 시스템 ----------------
  function pickPokemonForBattle(regionId, isGold) {
    var pool = window.POKEMON_DATA.filter(function (p) {
      return p.region === regionId && !!p.rare === !!isGold;
    });
    if (pool.length === 0) {
      pool = window.POKEMON_DATA.filter(function (p) { return !!p.rare === !!isGold; });
    }
    var uncaught = pool.filter(function (p) { return !isCaught(p.id); });
    var source = (uncaught.length > 0 && Math.random() < 0.78) ? uncaught : pool;
    return source[Math.floor(Math.random() * source.length)];
  }

  function pickDistractorNames(poke) {
    var sameRegion = window.POKEMON_DATA.filter(function (p) {
      return p.region === poke.region && p.id !== poke.id;
    });
    var pool = sameRegion.length >= 10 ? sameRegion : window.POKEMON_DATA.filter(function (p) {
      return p.id !== poke.id;
    });
    var picked = [];
    var used = {};
    used[poke.name] = true;
    while (picked.length < 3) {
      var cand = pool[Math.floor(Math.random() * pool.length)];
      if (!used[cand.name]) {
        used[cand.name] = true;
        picked.push(cand.name);
      }
    }
    return picked;
  }

  function getActiveSubjects() {
    var list = ["korean", "math"].concat(lateSubjects().filter(isLateSubjectOn)).concat(["english"]);
    if (state.creativeEnabled !== false) list.push("creative");
    if (state.hanjaEnabled) list.push("hanja");
    return list;
  }

  function getSynergyTypesForPokemon(poke) {
    var out = [];
    if (!poke || !Array.isArray(poke.types)) return out;
    var wMap = window.TYPE_WEAKNESS_MAP || {};
    for (var i = 0; i < poke.types.length; i++) {
      var t = poke.types[i];
      var weakList = wMap[t] || [];
      for (var j = 0; j < weakList.length; j++) pushUnique(out, weakList[j]);
      pushUnique(out, t);
    }
    return out;
  }

  function annotateSynergy(q, poke) {
    var synTypes = getSynergyTypesForPokemon(poke);
    var map = window.SUBJECT_DOMAIN_TYPE_MAP || {};
    var pType = q.pokeType || "";
    var isSyn = pType && synTypes.indexOf(pType) !== -1;
    var meta = map[pType] || null;
    q.isSynergy = !!isSyn;
    q.synergyMove = (isSyn && meta) ? meta.move : "";
    return q;
  }

  function cloneQuestionForBattle(picked, poke) {
    var cloned = {
      id: picked.id,
      seed: picked.seed || null,
      templateId: picked.templateId || null,
      svg: picked.svg || "",
      subject: picked.subject || picked.category,
      category: picked.subject || picked.category,
      unit: picked.unit || "",
      tier: picked.tier || 2,
      domain: picked.domain || "",
      pokeType: picked.pokeType || "",
      format: picked.format || "choice",
      inputType: picked.inputType || "choice",
      assembleMode: picked.assembleMode || "",
      parts: picked.parts ? picked.parts.slice() : null,
      tiles: picked.tiles ? shuffle(picked.tiles) : null,
      hanjaChar: picked.hanjaChar || "",
      hanjaHun: picked.hanjaHun || "",
      strokes: picked.strokes || null,
      question: picked.question,
      choices: shuffle(picked.choices || [picked.answer, "1", "2", "3"]),
      answer: picked.answer,
      hint: picked.hint || "",
      ttsKo: picked.ttsKo || picked.question,
      ttsEn: picked.ttsEn || ""
    };
    // 수학 문항 중 정답이 0~99 자연수이고 조작 입력기가 켜져 있으면 화면 내 숫자 패드(numpad)로 전환!
    var needsVisibleChoices = (
      !cloned.svg &&
      /다음\s*(숫자|수|중)|어느\s*것|바르게\s*쓴|고르세요/.test(String(cloned.question))
    );
    if (
      state.interactiveInputsOn &&
      !needsVisibleChoices &&
      cloned.inputType === "choice" &&
      cloned.subject === "math" &&
      /^(?:0|[1-9]\d?)$/.test(String(cloned.answer).trim()) &&
      (state.forceInputTypeNext === "numpad" || Math.random() < 0.55)
    ) {
      cloned.inputType = "numpad";
      if (state.forceInputTypeNext === "numpad") state.forceInputTypeNext = "";
    }
    return annotateSynergy(cloned, poke);
  }

  var RECENT_QUESTION_MEMORY = 200;   // 최근에 낸 고정 문제를 이만큼 기억해 두고 피한다
  var RECENT_DYNAMIC_MEMORY = 40;     // 즉석에서 만든 문제는 이만큼 기억해 둔다
  var recentDynamicKeys = [];
  var STATIC_ID_LOOKUP = null;

  function dynamicQuestionKey(q) {
    return [q.subject || q.category || "", q.inputType || "", q.question || "", q.answer || "", (q.choices || []).join(","), q.svg ? String(q.svg).length : ""].join("|");
  }

  // 문제 하나를 고른다. 즉석에서 만든 문제가 방금 나온 것과 같으면 몇 번 더 만들어 본다.
  function pickSubjectQuestionWithinTier(subj, maxTier, alreadySelected, preferTypes, specificUnitId) {
    if (!STATIC_ID_LOOKUP) {
      STATIC_ID_LOOKUP = {};
      for (var si = 0; si < ALL_STATIC_QUESTIONS.length; si++) STATIC_ID_LOOKUP[ALL_STATIC_QUESTIONS[si].id] = true;
    }
    var forced = !!(state.forceInputTypeNext || state.forceVisualSubj);
    var picked = null, best = null, bestAge = Infinity, bestKey = "";
    var remember = function (k) {
      var at = recentDynamicKeys.indexOf(k);
      if (at !== -1) recentDynamicKeys.splice(at, 1);
      recentDynamicKeys.push(k);
      if (recentDynamicKeys.length > RECENT_DYNAMIC_MEMORY) recentDynamicKeys.shift();
    };
    for (var attempt = 0; attempt < 10; attempt++) {
      picked = pickSubjectQuestionOnce(subj, maxTier, alreadySelected, preferTypes, specificUnitId);
      if (!picked || forced) return picked;
      if (picked.id && STATIC_ID_LOOKUP[picked.id]) return picked;
      var key = dynamicQuestionKey(picked);
      var seenInBattle = (alreadySelected || []).some(function (s) { return dynamicQuestionKey(s) === key; });
      var age = recentDynamicKeys.lastIndexOf(key);   // -1 이면 최근에 나온 적 없음
      if (!seenInBattle && age === -1) { remember(key); return picked; }
      // 모두 최근에 나온 것뿐이면, 그중 가장 오래전에 나온 것을 고른다
      if (!seenInBattle && age < bestAge) { best = picked; bestAge = age; bestKey = key; }
    }
    if (best) { remember(bestKey); return best; }
    return picked;
  }

  function pickSubjectQuestionOnce(subj, maxTier, alreadySelected, preferTypes, specificUnitId) {
    var cappedTier = Math.max(1, Math.min(10, Number(maxTier) || 2));

    // 강제 조작 입력기 테스트/미리보기 요청 처리
    if (state.forceInputTypeNext === "hangul_assemble" && subj === "korean" && typeof window.generateHangulBuildQuestion === "function") {
      state.forceInputTypeNext = "";
      return window.generateHangulBuildQuestion(cappedTier, specificUnitId);
    }
    if (state.forceInputTypeNext === "hanja_trace" && subj === "hanja" && typeof window.generateHanjaTraceQuestion === "function") {
      state.forceInputTypeNext = "";
      return window.generateHanjaTraceQuestion(cappedTier, state.knownHanja);
    }

    // 일반 플레이 중 조작형 교구(3조각 한글 조합기 & 한자 획순 따라쓰기) 자연 출제!
    if (state.interactiveInputsOn) {
      if (subj === "korean" && usesBaseGenerators(subj) && Math.random() < 0.45 && typeof window.generateHangulBuildQuestion === "function") {
        return window.generateHangulBuildQuestion(cappedTier, specificUnitId);
      }
      if (subj === "hanja" && Math.random() < 0.45 && typeof window.generateHanjaTraceQuestion === "function") {
        var alreadyHasTrace = alreadySelected && alreadySelected.some(function (s) { return s.inputType === "hanja_trace"; });
        if (!alreadyHasTrace) {
          return window.generateHanjaTraceQuestion(cappedTier, state.knownHanja);
        }
      }
    }

    if (state.forceVisualSubj === subj) {
      state.forceVisualSubj = "";
      if (subj === "creative" && typeof window.generateDynamicVisualCreative === "function") {
        return window.generateDynamicVisualCreative(cappedTier);
      }
      if (subj === "math" && typeof window.generateDynamicVisualMath === "function") {
        return window.generateDynamicVisualMath(cappedTier);
      }
    }

    if (!specificUnitId && subj === "math" && usesBaseGenerators(subj)) {
      var rMath = Math.random();
      if (rMath < 0.55 && typeof window.generateDynamicVisualMath === "function") {
        return window.generateDynamicVisualMath(cappedTier);
      }
      if (rMath < 0.75 && typeof window.generateDynamicMathQuestion === "function") {
        return window.generateDynamicMathQuestion(cappedTier);
      }
    }
    if (!specificUnitId && subj === "creative" && Math.random() < 0.50 && typeof window.generateDynamicVisualCreative === "function") {
      return window.generateDynamicVisualCreative(cappedTier);
    }

    var candidates = ALL_STATIC_QUESTIONS.filter(function (q) {
      var qSubj = q.subject || q.category;
      if (qSubj !== subj) return false;
      if (specificUnitId) return q.unit === specificUnitId;
      if (!isQuestionInCurrentStage(q, subj)) return false;
      if (subj === "creative" && (q.tier || 1) < (CREATIVE_DIFF_MIN[state.creativeDiff] || 1)) return false;
      return (q.tier || 1) <= cappedTier;
    });

    // 한자에서 '아는 글자'로 등록된 글자만 포함된 문항은 새 출제 우선순위에서 뒤로 미룸
    if (subj === "hanja" && state.knownHanja.length > 0) {
      var unmastered = candidates.filter(function (q) {
        if (!q.hanjaChars || q.hanjaChars.length === 0) return true;
        return q.hanjaChars.some(function (ch) { return state.knownHanja.indexOf(ch) === -1; });
      });
      if (unmastered.length > 0) candidates = unmastered;
    }

    if (candidates.length === 0) {
      candidates = ALL_STATIC_QUESTIONS.filter(function (q) {
        return (q.subject || q.category) === subj && isQuestionInCurrentStage(q, subj) && (q.tier || 1) <= Math.max(cappedTier, 4);
      });
    }

    // 이번 배틀에서 이미 고른 문제는 뺀다
    var notInBattle = candidates.filter(function (q) {
      return alreadySelected.every(function (s) { return s.id !== q.id; });
    });
    if (notInBattle.length > 0) candidates = notInBattle;
    var fresh = candidates.filter(function (q) {
      return state.recentQuestionIds.indexOf(q.id) === -1;
    });
    var pool = fresh;
    if (pool.length === 0) {
      // 뽑을 수 있는 문제가 모두 최근에 나온 문제이면, 가장 오래전에 나온 것들 가운데에서 고른다
      var ranked = candidates.slice().sort(function (a, b) {
        return state.recentQuestionIds.lastIndexOf(a.id) - state.recentQuestionIds.lastIndexOf(b.id);
      });
      pool = ranked.slice(0, Math.max(1, Math.ceil(ranked.length / 3)));
    }

    if (preferTypes && preferTypes.length > 0) {
      var synPool = pool.filter(function (q) {
        return q.pokeType && preferTypes.indexOf(q.pokeType) !== -1;
      });
      if (synPool.length > 0) pool = synPool;
    }

    var chosen = pool[Math.floor(Math.random() * pool.length)];
    if (chosen) {
      state.recentQuestionIds.push(chosen.id);
      if (state.recentQuestionIds.length > RECENT_QUESTION_MEMORY) state.recentQuestionIds.shift();
    }
    return chosen;
  }

  function pickLearningQuizzes(count, poke, isReviewBattle) {
    var selected = [];
    if (isReviewBattle) {
      var dueList = getActiveReviewEntries(true);
      if (dueList.length === 0) dueList = getActiveReviewEntries(false);
      for (var r = 0; r < dueList.length && selected.length < count; r++) {
        var rq = reconstructReviewQuestion(dueList[r]);
        if (rq) {
          rq.isReviewItem = true;
          selected.push(annotateSynergy(rq, poke));
        }
      }
    }

    // 성취도 화면에서 특정 단원을 눌러 바로 배틀에 진입한 경우!
    var forcedUnit = state.forcedBattleUnit;
    state.forcedBattleUnit = null;
    if (forcedUnit && forcedUnit.subject) {
      while (selected.length < count) {
        var fq = pickSubjectQuestionWithinTier(forcedUnit.subject, 10, selected, null, forcedUnit.unitId);
        if (!fq) break;
        selected.push(cloneQuestionForBattle(fq, poke));
      }
      if (selected.length >= count) return selected;
    }

    // 강제 입력기 지정 시 해당 과목을 최우선 배정!
    if (state.forceInputTypeNext === "hangul_assemble" && typeof window.generateHangulBuildQuestion === "function") {
      state.forceInputTypeNext = "";
      selected.push(cloneQuestionForBattle(window.generateHangulBuildQuestion(state.subjectTiers.korean || 3), poke));
    } else if (state.forceInputTypeNext === "hanja_trace" && typeof window.generateHanjaTraceQuestion === "function") {
      state.forceInputTypeNext = "";
      selected.push(cloneQuestionForBattle(window.generateHanjaTraceQuestion(state.subjectTiers.hanja || 3, state.knownHanja), poke));
    } else if (state.forceInputTypeNext === "numpad" && typeof window.generateDynamicMathQuestion === "function") {
      var nq = window.generateDynamicMathQuestion(state.subjectTiers.math || 3);
      nq.inputType = "numpad";
      state.forceInputTypeNext = "";
      selected.push(cloneQuestionForBattle(nq, poke));
    }

    // 오늘의 루틴 집중 모드가 켜져 있으면 미달성 루틴 과목을 우선 배정!
    if (state.routineActive) {
      var rGuard = 0;
      while (selected.length < count && rGuard < 10) {
        rGuard += 1;
        var nextSubj = pickNextRoutineSubject();
        if (!nextSubj) break;
        var rPicked = pickSubjectQuestionWithinTier(nextSubj, state.subjectTiers[nextSubj] || 2, selected, null);
        if (rPicked) selected.push(cloneQuestionForBattle(rPicked, poke));
      }
      if (selected.length >= count) return selected;
    }

    var activeSubjects = getActiveSubjects();
    var synTypes = getSynergyTypesForPokemon(poke);
    var dMap = window.SUBJECT_DOMAIN_TYPE_MAP || {};
    var orderedSubjects = shuffle(activeSubjects);
    for (var st = 0; st < synTypes.length; st++) {
      var tInfo = dMap[synTypes[st]];
      if (tInfo && activeSubjects.indexOf(tInfo.subject) !== -1) {
        orderedSubjects = [tInfo.subject].concat(orderedSubjects.filter(function (s) { return s !== tInfo.subject; }));
        break;
      }
    }

    var idx = 0;
    while (selected.length < count && idx < 20) {
      var subj = orderedSubjects[idx % orderedSubjects.length];
      var subjTier = state.subjectTiers[subj] || 2;
      var rawPicked = pickSubjectQuestionWithinTier(subj, subjTier, selected, idx === 0 ? synTypes : null);
      if (rawPicked) selected.push(cloneQuestionForBattle(rawPicked, poke));
      idx += 1;
    }
    return selected;
  }

  function enterBattle(isGold, isReview) {
    stopFieldLoop();
    clearBattleTimers();

    if (isGold) state.normalBattlesSinceGold = 0;
    else if (!isReview) state.normalBattlesSinceGold += 1;

    var poke = pickPokemonForBattle(state.regionId, !!isGold);
    var isShiny = rollIsShiny(!!isGold, !!isReview);
    var distractors = pickDistractorNames(poke);
    var nameChoices = shuffle([poke.name, distractors[0], distractors[1], distractors[2]]);

    var qCount = isGold ? 4 : 2;
    if (isReview) {
      var availRev = getActiveReviewEntries(true).length || getActiveReviewEntries(false).length;
      qCount = Math.max(2, Math.min(3, availRev));
    }

    battle.active = true;
    battle.isGold = !!isGold;
    battle.isReview = !!isReview;
    battle.isShiny = !!isShiny;
    battle.pokemon = poke;
    battle.hearts = 3;
    battle.wrongCount = 0;
    battle.stage = "silhouette";
    battle.currentChoiceList = nameChoices;
    battle.currentAnswer = poke.name;
    battle.disabledIndices = [];
    battle.quizzes = pickLearningQuizzes(qCount, poke, !!isReview);
    battle.quizIndex = 0;
    battle.hadWrongOnCurrentQuiz = false;
    battle.locked = false;
    state.lastBattleCandyGain = 0;
    state.lastBattleStoneGain = 0;

    window.SoundFX.battleStart(!!isGold, isShiny, !!isReview);
    showScreen("battle");
    renderBattleView();
  }

  function getBattleCatchRate() {
    var wrongs = Number(battle.wrongCount || 0);
    if (battle.hearts >= 3 && wrongs === 0) return 1.0;
    if (battle.hearts === 2 && wrongs <= 1) return 0.80;
    return 0.50;
  }

  function renderHearts() {
    var html = "";
    for (var i = 0; i < 3; i++) {
      html += '<span class="heart-icon">' + (i < battle.hearts ? "❤️" : "🤍") + "</span>";
    }
    document.getElementById("battle-hearts").innerHTML = html;

    var hText = document.getElementById("battle-hearts-count-text");
    if (hText) {
      hText.textContent = battle.hearts + " / 3";
    }
    var rate = getBattleCatchRate();
    var pct = Math.round(rate * 100);
    var rateCls = pct === 100 ? "rate-100" : (pct === 80 ? "rate-80" : "rate-50");
    var ratePill = document.getElementById("battle-catch-rate-pill");
    if (ratePill) {
      ratePill.textContent = "🎯 포획 " + pct + "%";
      ratePill.classList.remove("rate-100", "rate-80", "rate-50");
      ratePill.classList.add(rateCls);
    }
    var gaugeFill = document.getElementById("wild-catch-gauge-fill");
    if (gaugeFill) {
      gaugeFill.classList.remove("rate-100", "rate-80", "rate-50");
      gaugeFill.classList.add(rateCls);
    }
  }

  function formatBattlePokemonDisplayName() {
    return (battle.isShiny ? "✨ 색이 다른 " : "") + padDexNum(battle.pokemon.id) + " " + battle.pokemon.name;
  }

  function resolveActiveBattleRegion() {
    if (state.regionId && GYM_TITLES_BY_REGION[state.regionId]) return state.regionId;
    if (battle.pokemon && battle.pokemon.region && GYM_TITLES_BY_REGION[battle.pokemon.region]) {
      return battle.pokemon.region;
    }
    return "forest";
  }

  function applyBattleRegionGymTheme(explicitRegion) {
    var rk = (explicitRegion && GYM_TITLES_BY_REGION[explicitRegion])
      ? explicitRegion
      : resolveActiveBattleRegion();
    var gymBgs = (window.THEME_ASSETS && window.THEME_ASSETS.gymBgs) || {};
    var gymUrl = gymBgs[rk] || (window.THEME_ASSETS && window.THEME_ASSETS.battleBg) || "";

    var stageCard = document.getElementById("pokemon-stage-card");
    if (stageCard) {
      stageCard.setAttribute("data-region", rk);
      if (gymUrl) {
        stageCard.style.setProperty("--gym-bg-url", 'url("' + gymUrl + '")');
      }
    }
    var battleScreen = document.getElementById("screen-battle");
    if (battleScreen && gymUrl) {
      battleScreen.style.backgroundImage = 'url("' + gymUrl + '")';
    }
    if (state.screen === "battle") {
      var centerLabel = document.getElementById("top-center-label");
      if (centerLabel && !battle.isReview && !battle.isGold && !battle.isShiny) {
        centerLabel.textContent = GYM_TITLES_BY_REGION[rk] || "⚔️ 포켓몬 체육관 배틀!";
      }
    }
  }

  function renderBattleView() {
    renderHearts();
    renderPartnerInBattle();
    applyBattleRegionGymTheme();
    var caughtMark = document.getElementById('wild-caught-ball-mark');
    if (caughtMark && battle.pokemon) {
      caughtMark.classList.toggle('hidden', battle.stage === 'silhouette' || !Boolean(state.caught && state.caught[String(battle.pokemon.id)]));
    }
    var stageCard = document.getElementById("pokemon-stage-card");
    stageCard.classList.toggle("gold-stage", battle.isGold && !battle.isShiny && !battle.isReview);
    stageCard.classList.toggle("review-stage", battle.isReview && !battle.isShiny);
    stageCard.classList.toggle("shiny-stage", battle.isShiny);

    var rPill = document.getElementById("battle-routine-pill");
    if (rPill) {
      var rSum = getRoutineSummary();
      rPill.classList.toggle("hidden", !state.routineActive);
      rPill.textContent = rSum.completed ? "📅 루틴 달성! 🎉" : ("📅 루틴 " + rSum.totalDone + "/" + rSum.totalTarget);
    }

    var boostPill = document.getElementById("battle-boost-pill");
    boostPill.classList.toggle("hidden", state.shinyBoostBattles <= 0 && !battle.isReview);
    boostPill.textContent = battle.isReview ? "🌈 오답 복습 배틀!" : ("🍀 이로치 부스트 (" + state.shinyBoostBattles + ")");

    document.getElementById("battle-shiny-pill").classList.toggle("hidden", !battle.isShiny);
    document.getElementById("shiny-alert-banner").classList.toggle("hidden", !battle.isShiny);

    var stagePill = document.getElementById("battle-stage-pill");
    var imgEl = document.getElementById("battle-pokemon-img");
    imgEl.className = battle.stage === "silhouette" ? "is-silhouette" : "";
    applyPokemonImage(imgEl, battle.pokemon, battle.isShiny);

    document.getElementById("throw-ball").className =
      "throw-ball" + (battle.isReview ? " review-ball" : (battle.isGold ? " gold-ball" : ""));

    document.getElementById("battle-quiz-panel").classList.remove("hidden");
    document.getElementById("battle-result-box").classList.add("hidden");

    if (battle.stage === "silhouette") {
      stagePill.textContent = battle.isReview
        ? "🌈 복습 볼 · 누구일까?"
        : (battle.isGold ? "✨ 전설·희귀 · 누구일까?" : "❓ 실루엣 퀴즈");
      document.getElementById("battle-pokemon-name").textContent = battle.isShiny ? "✨ ???" : "???";
      document.getElementById("battle-pokemon-types").innerHTML = "";
      renderQuestionAndChoices(
        { name: "포켓몬 이름 맞히기", emoji: "🔍", color: "#5c6bc0" },
        battle.isShiny ? "반짝반짝! 색이 다른 그림자의 포켓몬은 누구일까?" : "검은 그림자의 포켓몬은 누구일까?",
        battle.currentChoiceList,
        battle.disabledIndices,
        "",
        null
      );
    } else if (battle.stage === "quiz") {
      var q = battle.quizzes[battle.quizIndex];
      var catKey = q.subject || q.category;
      var catMeta = window.QUIZ_CATEGORIES[catKey] || { name: "퀴즈", emoji: "⭐", color: "#42a5f5" };
      stagePill.textContent =
        (battle.isReview ? "🌈 복습 " : (battle.isGold ? "✨ 황금볼 " : "")) +
        "문제 " + (battle.quizIndex + 1) + " / " + battle.quizzes.length;
      document.getElementById("battle-pokemon-name").textContent = formatBattlePokemonDisplayName();
      document.getElementById("battle-pokemon-types").innerHTML = renderTypeBadgesHtml(battle.pokemon.types);
      renderQuestionAndChoices(catMeta, q.question, battle.currentChoiceList, battle.disabledIndices, "", q);
    }
  }
  // 다른 파일에서 쓰는 이름
  G.applyBattleRegionGymTheme = applyBattleRegionGymTheme;
  G.cloneQuestionForBattle = cloneQuestionForBattle;
  G.enterBattle = enterBattle;
  G.formatBattlePokemonDisplayName = formatBattlePokemonDisplayName;
  G.getBattleCatchRate = getBattleCatchRate;
  G.pickLearningQuizzes = pickLearningQuizzes;
  G.renderBattleView = renderBattleView;
  G.renderHearts = renderHearts;
  G.resolveActiveBattleRegion = resolveActiveBattleRegion;
})();
