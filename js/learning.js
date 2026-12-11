// 포켓몬 퀴즈 대모험 - 풀이 기록, 간격 복습, 오늘의 루틴
(function () {
  var G = window.PokeQuizInternal;
  // 다른 파일에서 만든 값
  var ALL_STATIC_QUESTIONS = G.ALL_STATIC_QUESTIONS;
  var REVIEW_INTERVAL_DAYS = G.REVIEW_INTERVAL_DAYS;
  var state = G.state;
  // 다른 파일의 함수 부르기
  function addDaysLocalStr() { return G.addDaysLocalStr.apply(this, arguments); }
  function advanceSubjectToNextStage() { return G.advanceSubjectToNextStage.apply(this, arguments); }
  function generateUuid() { return G.generateUuid.apply(this, arguments); }
  function getActiveReviewEntries() { return G.getActiveReviewEntries.apply(this, arguments); }
  function getTodayLocalStr() { return G.getTodayLocalStr.apply(this, arguments); }
  function saveState() { return G.saveState.apply(this, arguments); }
  function syncTiersFromUnits() { return G.syncTiersFromUnits.apply(this, arguments); }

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
  // 다른 파일에서 쓰는 이름
  G.closeRoutineModal = closeRoutineModal;
  G.countUnitCorrect = countUnitCorrect;
  G.ensureTodayRoutine = ensureTodayRoutine;
  G.getRoutineSummary = getRoutineSummary;
  G.getUnitTargetCount = getUnitTargetCount;
  G.openRoutineModal = openRoutineModal;
  G.pickNextRoutineSubject = pickNextRoutineSubject;
  G.recordQuizAttempt = recordQuizAttempt;
  G.recordRoutineSubjectSolved = recordRoutineSubjectSolved;
  G.renderRoutineModal = renderRoutineModal;
})();
