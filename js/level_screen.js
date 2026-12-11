// 포켓몬 퀴즈 대모험 - 학습 수준 정하기 화면
(function () {
  var G = window.PokeQuizInternal;
  // 다른 파일에서 만든 값
  var ALL_STATIC_QUESTIONS = G.ALL_STATIC_QUESTIONS;
  var CREATIVE_DIFF_LABELS = G.CREATIVE_DIFF_LABELS;
  var CREATIVE_DIFF_TIERS = G.CREATIVE_DIFF_TIERS;
  var STAGE_PRESET_DEFS = G.STAGE_PRESET_DEFS;
  var checkQuizState = G.checkQuizState;
  var state = G.state;
  // 다른 파일의 함수 부르기
  function chooseGradeStage() { return G.chooseGradeStage.apply(this, arguments); }
  function countUnitCorrect() { return G.countUnitCorrect.apply(this, arguments); }
  function firstStageIndexWithUnits() { return G.firstStageIndexWithUnits.apply(this, arguments); }
  function getActiveReviewEntries() { return G.getActiveReviewEntries.apply(this, arguments); }
  function getGraduatedReviewCount() { return G.getGraduatedReviewCount.apply(this, arguments); }
  function getSubjectStage() { return G.getSubjectStage.apply(this, arguments); }
  function getUnitTargetCount() { return G.getUnitTargetCount.apply(this, arguments); }
  function isLateSubjectOn() { return G.isLateSubjectOn.apply(this, arguments); }
  function lateSubjects() { return G.lateSubjects.apply(this, arguments); }
  function saveState() { return G.saveState.apply(this, arguments); }
  function shuffle() { return G.shuffle.apply(this, arguments); }
  function subjectBadge() { return G.subjectBadge.apply(this, arguments); }
  function syncTiersFromUnits() { return G.syncTiersFromUnits.apply(this, arguments); }

  // ---------------- 2. 학습 수준 정하기 전용 화면 (참조 4032.png) ----------------
  function computeTwoWeekAutoAdvice() {
    var subjLabels = { korean: "국어", math: "수학", english: "영어", creative: "창의력", hanja: "한자", social: "사회", science: "과학" };
    var keys = ["korean", "math", "english", "hanja"].concat(lateSubjects().filter(isLateSubjectOn));
    for (var i = 0; i < keys.length; i++) {
      var sk = keys[i];
      if (sk === "hanja" && !state.hanjaEnabled) continue;
      var uList = (window.SUBJECT_UNITS && window.SUBJECT_UNITS[sk]) || [];
      var curIdx = state.subjectUnitIdx[sk] || 0;
      var curUnitId = uList[curIdx] ? uList[curIdx].id : "";
      // 지금 단원에서 푼 문제만 센다 (단원을 옮긴 뒤 예전 단원 기록으로 같은 제안이 되풀이되지 않게)
      var logs = state.attempts.filter(function (a) { return a.subject === sk && a.unit === curUnitId; }).slice(-20);
      if (logs.length >= 8) {
        var right = logs.filter(function (a) { return a.correct; }).length;
        var ratio = right / logs.length;
        if (ratio < 0.6 && curIdx > 0) {
          return {
            subject: sk,
            nextIdx: curIdx - 1,
            msg: "📊 최근 " + subjLabels[sk] + " 정답률이 " + Math.round(ratio * 100) + "%예요. 이전 단원으로 한 걸음 낮춰 복습할까요?"
          };
        }
        if (ratio >= 0.95 && curIdx + 1 < uList.length) {
          return {
            subject: sk,
            nextIdx: curIdx + 1,
            msg: "🌟 최근 " + subjLabels[sk] + " 정답률이 " + Math.round(ratio * 100) + "%예요! 다음 단원으로 올라갈까요?"
          };
        }
      }
    }
    return null;
  }

  // 출발 위치 설명: 1학년 1학기는 원래 설명, 다른 단계는 단원 순서로 알려 준다
  function presetDescForStage(def, order) {
    if (getSubjectStage("korean") === "g1a" && getSubjectStage("math") === "g1a") return def.desc;
    return ["첫 단원부터 차근차근 시작해요", "가운데 단원부터 시작해요", "마지막 단원부터 시작해요"][order] || def.desc;
  }

  // 세로 화면에서 ◀ ▶ 대신 쓰는 단원 펼침 목록
  function buildUnitSelectHtml(subjKey, uList, curIdx, disabled) {
    var h = '<select class="level-dropdown unit-select" data-subj="' + subjKey + '" aria-label="단원 고르기"' + (disabled ? " disabled" : "") + ">";
    for (var i = 0; i < uList.length; i++) {
      var mark = state.unitStatus[uList[i].id] ? "✓ " : "";
      h += '<option value="' + i + '"' + (i === curIdx ? " selected" : "") + ">" + mark + uList[i].title + "</option>";
    }
    return h + "</select>";
  }

  // 과목 줄에 넣는 학년 펼침 목록 (그 과목의 단원이 있는 학기만). 학년을 따라가지 않는 과목은 빈 글.
  function buildStageSelectHtml(subjKey) {
    if ((window.GRADED_SUBJECTS || []).indexOf(subjKey) === -1 || !window.stageUnits) return "";
    var stages = (window.GRADE_STAGES || []).filter(function (g) { return window.stageUnits(subjKey, g.id).length > 0; });
    if (stages.length < 2) return "";
    var cur = getSubjectStage(subjKey);
    return '<select class="level-dropdown subj-stage-select" data-subj="' + subjKey + '" aria-label="이 과목의 학년 고르기">' +
      stages.map(function (g) { return '<option value="' + g.id + '"' + (g.id === cur ? " selected" : "") + ">" + g.short + "</option>"; }).join("") + "</select>";
  }

  function renderLevelScreen() {
    syncTiersFromUnits();

    // 2주 정답률 자동 보정 배너
    var adviceEl = document.getElementById("level-auto-advice");
    var advice = computeTwoWeekAutoAdvice();
    if (advice) {
      adviceEl.classList.remove("hidden");
      adviceEl.innerHTML =
        "<span>" + advice.msg + "</span>" +
        '<button type="button" id="btn-apply-advice" class="mini-tool-btn">바로 반영</button>';
      document.getElementById("btn-apply-advice").addEventListener("click", function () {
        state.subjectUnitIdx[advice.subject] = advice.nextIdx;
        state.presetId = "custom";
        syncTiersFromUnits();
        saveState();
        window.SoundFX.correct();
        renderLevelScreen();
      });
    } else {
      adviceEl.classList.add("hidden");
    }

    // 0) 학년(단계) 고르기 — 내용이 준비된 단계만 고를 수 있다
    var gradeRow = document.getElementById("grade-stage-row");
    if (gradeRow && window.GRADE_STAGES) {
      var gHtml = "", lastBand = "";
      for (var gs = 0; gs < window.GRADE_STAGES.length; gs++) {
        var gObj = window.GRADE_STAGES[gs];
        var ready = window.stageHasContent(gObj.id);
        if (gObj.band !== lastBand) { gHtml += '<span class="grade-band-label">' + gObj.band + "</span>"; lastBand = gObj.band; }
        gHtml +=
          '<button type="button" class="grade-stage-btn' + (state.gradeStage === gObj.id ? " active" : "") + (ready ? "" : " not-ready") + '" data-stage="' + gObj.id + '"' + (ready ? "" : " disabled") + ' title="' + gObj.label + (ready ? "" : " (준비 중)") + '">' +
          gObj.short + (ready ? "" : '<small>준비 중</small>') + "</button>";
      }
      gradeRow.innerHTML = gHtml;
      var gBtns = gradeRow.querySelectorAll(".grade-stage-btn");
      for (var gb2 = 0; gb2 < gBtns.length; gb2++) {
        gBtns[gb2].addEventListener("click", function () {
          var chosenStage = this.getAttribute("data-stage");
          if (!window.stageHasContent(chosenStage) || chosenStage === state.gradeStage) return;
          chooseGradeStage(chosenStage);
          saveState();
          window.SoundFX.click();
          renderLevelScreen();
        });
      }
      // 세로 화면용: 같은 내용을 펼침 목록 하나로 (버튼 14개 대신)
      var gSel = document.getElementById("grade-stage-select");
      if (gSel) {
        var oHtml = "", oBand = "";
        for (var go = 0; go < window.GRADE_STAGES.length; go++) {
          var gItem = window.GRADE_STAGES[go], gReady = window.stageHasContent(gItem.id);
          if (gItem.band !== oBand) { oHtml += (oBand ? "</optgroup>" : "") + '<optgroup label="' + gItem.band + '">'; oBand = gItem.band; }
          oHtml += '<option value="' + gItem.id + '"' + (gReady ? "" : " disabled") + (state.gradeStage === gItem.id ? " selected" : "") + ">" + gItem.label + (gReady ? "" : " (준비 중)") + "</option>";
        }
        gSel.innerHTML = oHtml + "</optgroup>";
        gSel.onchange = function () {
          if (!window.stageHasContent(this.value)) return;
          chooseGradeStage(this.value);
          saveState();
          window.SoundFX.click();
          renderLevelScreen();
        };
      }
      var gCur = window.getGradeStage(state.gradeStage);
      var gLabel = document.getElementById("grade-stage-current");
      if (gLabel && gCur) gLabel.textContent = "지금: " + gCur.label;
    }

    // 1) 상단 3단계 일괄 선택 카드 (처음부터 / 기초를 아는 수준 / 앞서 있는 수준)
    var presetRow = document.getElementById("preset-cards-row");
    var pKeys = ["starter", "basic", "advanced"];
    var pHtml = "";
    for (var i = 0; i < pKeys.length; i++) {
      var pk = pKeys[i];
      var def = STAGE_PRESET_DEFS[pk];
      var isSel = state.presetId === pk;
      pHtml +=
        '<button type="button" class="preset-stage-card' + (isSel ? " selected" : "") + '" data-preset="' + pk + '">' +
        '<div class="preset-stage-title">' + def.title + "</div>" +
        '<div class="preset-stage-desc">' + presetDescForStage(def, i) + "</div>" +
        "</button>";
    }
    presetRow.innerHTML = pHtml;
    var pCards = presetRow.querySelectorAll(".preset-stage-card");
    for (var pc = 0; pc < pCards.length; pc++) {
      pCards[pc].addEventListener("click", function () {
        var chosen = this.getAttribute("data-preset");
        var d = STAGE_PRESET_DEFS[chosen];
        if (d) {
          state.presetId = chosen;
          state.subjectUnitIdx.korean = d.unitIdx.korean;
          state.subjectUnitIdx.math = d.unitIdx.math;
          state.subjectUnitIdx.english = d.unitIdx.english;
          state.subjectUnitIdx.hanja = d.unitIdx.hanja;
          // 1학년 1학기가 아닌 단계에서는 단원 수가 다르므로 처음·가운데·끝 순서로 맞춘다
          (window.GRADED_SUBJECTS || []).forEach(function (gk) {
            if (getSubjectStage(gk) !== "g1a") {
              var gLen = ((window.SUBJECT_UNITS || {})[gk] || []).length;
              state.subjectUnitIdx[gk] = Math.max(0, Math.round(pKeys.indexOf(chosen) * (gLen - 1) / 2));
            }
          });
          // 창의력 수준은 1학년 1학기일 때만 출발 위치를 따라가고, 다른 학년에서는 학년에 맞춘 수준을 그대로 둔다
          if ((state.gradeStage || "g1a") === "g1a") state.creativeDiff = d.creativeDiff;
          syncTiersFromUnits();
          saveState();
          window.SoundFX.click();
          renderLevelScreen();
        }
      });
    }

    // 세로 화면용: 출발 위치 카드 3장 대신 펼침 목록 하나 (고르면 같은 카드를 누른 것과 똑같이 동작)
    var presetSel = document.getElementById("preset-select");
    if (presetSel) {
      var psHtml = state.presetId === "custom" ? '<option value="custom" selected>직접 고른 단원 (과목별로 정함)</option>' : "";
      for (var ps = 0; ps < pKeys.length; ps++) {
        var psDef = STAGE_PRESET_DEFS[pKeys[ps]];
        psHtml += '<option value="' + pKeys[ps] + '"' + (state.presetId === pKeys[ps] ? " selected" : "") + ">" + psDef.title + " — " + presetDescForStage(psDef, ps) + "</option>";
      }
      presetSel.innerHTML = psHtml;
      presetSel.onchange = function () {
        var card = presetRow.querySelector('.preset-stage-card[data-preset="' + this.value + '"]');
        if (card) card.click();
      };
    }

    // 2) 과목별로 정하기 5행 (국어·수학·영어·한자 + 창의력 쉬움/보통/어려움)
    var rowsWrap = document.getElementById("subject-unit-rows");
    var subjConfigs = [
      { key: "korean", badge: "📝 국어" },
      { key: "math", badge: "🔢 수학" },
      { key: "english", badge: "🔤 영어" },
      { key: "hanja", badge: "漢 한자" }
    ];
    // 사회·과학은 시작한 뒤에만 수학 다음 줄에 넣는다
    lateSubjects().filter(isLateSubjectOn).forEach(function (lk, li) { subjConfigs.splice(2 + li, 0, { key: lk, badge: subjectBadge(lk) }); });

    var rHtml = "";
    for (var s = 0; s < subjConfigs.length; s++) {
      var sc = subjConfigs[s];
      var uList = (window.SUBJECT_UNITS && window.SUBJECT_UNITS[sc.key]) || [];
      var curIdx = Math.max(0, Math.min(uList.length - 1, state.subjectUnitIdx[sc.key] || 0));
      var uObj = uList[curIdx] || { id: "", title: "-", desc: "" };
      var solved = countUnitCorrect(sc.key, uObj.id);
      var targetCnt = getUnitTargetCount(sc.key, uObj.id);
      var isDisabledHanja = sc.key === "hanja" && !state.hanjaEnabled;

      rHtml +=
        '<div class="subj-unit-row" style="' + (isDisabledHanja ? "opacity:0.5" : "") + '">' +
        '<div class="subj-badge-pill ' + sc.key + '">' + sc.badge + "</div>" +
        buildStageSelectHtml(sc.key) +
        buildUnitSelectHtml(sc.key, uList, curIdx, isDisabledHanja) +
        '<button type="button" class="unit-arrow-btn" data-subj="' + sc.key + '" data-dir="-1"' + (curIdx <= 0 || isDisabledHanja ? " disabled" : "") + ">◀</button>" +
        '<div class="unit-info-box">' +
        '<div class="unit-info-title">' + (isDisabledHanja ? "한자 학습 제외됨 (아래 버튼으로 켤 수 있어요)" : uObj.title) + "</div>" +
        '<div class="unit-info-desc">' + uObj.desc + " · 맞힌 문제 " + solved + "/" + targetCnt + "</div>" +
        "</div>" +
        '<button type="button" class="unit-arrow-btn" data-subj="' + sc.key + '" data-dir="1"' + (curIdx >= uList.length - 1 || isDisabledHanja ? " disabled" : "") + ">▶</button>" +
        (sc.key === "hanja"
          ? ('<button type="button" id="btn-open-known-hanja" class="unit-action-btn">아는 글자 <span class="coral-highlight">' + state.knownHanja.length + '자</span></button>')
          : "") +
        '<button type="button" class="unit-action-btn btn-subj-check" data-subj="' + sc.key + '"' + (isDisabledHanja ? " disabled" : "") + ">🔍 확인 문제</button>" +
        "</div>";
    }

    // 아직 단원이 없는 과목(사회·과학)은 '준비 중'으로만 보여 준다
    var subjList = window.SUBJECT_LIST || [];
    for (var sl = 0; sl < subjList.length; sl++) {
      var sItem = subjList[sl];
      if (window.SUBJECT_UNITS && window.SUBJECT_UNITS[sItem.key]) continue;
      if (sItem.key === "creative") continue;
      var fromStage = window.getGradeStage(sItem.from);
      rHtml +=
        '<div class="subj-unit-row upcoming-subject">' +
        '<div class="subj-badge-pill ' + sItem.key + '">' + sItem.badge + "</div>" +
        '<div class="unit-info-box">' +
        '<div class="unit-info-title">' + (firstStageIndexWithUnits(sItem.key) === -1 ? "준비 중" : (fromStage ? fromStage.short + "부터 시작" : "시작 전")) + "</div>" +
        '<div class="unit-info-desc">' + (fromStage ? fromStage.label : "") + "부터 배우는 과목이에요 · " + (firstStageIndexWithUnits(sItem.key) === -1 ? "단원과 문제를 준비하고 있어요" : "위에서 학년을 " + (fromStage ? fromStage.short : "") + " 이상으로 고르면 시작해요") + "</div>" +
        "</div>" +
        "</div>";
    }

    // 창의력 행 (4032.png 최하단 행)
    var cDiffs = [
      { id: "easy", label: CREATIVE_DIFF_LABELS.easy },
      { id: "normal", label: CREATIVE_DIFF_LABELS.normal },
      { id: "hard", label: CREATIVE_DIFF_LABELS.hard },
      { id: "top", label: CREATIVE_DIFF_LABELS.top }
    ];
    var cBtnsHtml = "";
    for (var cd = 0; cd < cDiffs.length; cd++) {
      var dItem = cDiffs[cd];
      cBtnsHtml +=
        '<button type="button" class="creative-level-btn' + (state.creativeDiff === dItem.id ? " active" : "") + '" data-cdiff="' + dItem.id + '">' +
        dItem.label +
        "</button>";
    }

    rHtml +=
      '<div class="subj-unit-row">' +
      '<div class="subj-badge-pill creative">💡 창의력</div>' +
      '<select class="level-dropdown unit-select creative-select" aria-label="창의력 수준">' +
      cDiffs.map(function (d) { return '<option value="' + d.id + '"' + (state.creativeDiff === d.id ? " selected" : "") + ">" + d.label + "</option>"; }).join("") +
      "</select>" +
      '<div class="unit-info-box">' +
      '<div class="unit-info-title">수수께끼·규칙 찾기</div>' +
      '<div class="unit-info-desc">단원이 없어서 수준만 골라요 · 학년을 고르면 함께 맞춰져요</div>' +
      "</div>" +
      cBtnsHtml +
      "</div>";

    rowsWrap.innerHTML = rHtml;
    // 바인딩: 과목별 학년 고르기 (그 과목만 고른 학기의 첫 단원으로 옮긴다)
    var stageSels = rowsWrap.querySelectorAll(".subj-stage-select");
    for (var ss = 0; ss < stageSels.length; ss++) {
      stageSels[ss].addEventListener("change", function () {
        var sk3 = this.getAttribute("data-subj");
        if (window.stageUnits(sk3, this.value).length === 0) return;
        state.subjectStage[sk3] = this.value;
        state.subjectUnitIdx[sk3] = 0;
        state.presetId = "custom";
        syncTiersFromUnits();
        saveState();
        window.SoundFX.click();
        renderLevelScreen();
      });
    }

    // 바인딩: ◀ ▶ 단원 이동
    var arrowBtns = rowsWrap.querySelectorAll(".unit-arrow-btn");
    for (var ab = 0; ab < arrowBtns.length; ab++) {
      arrowBtns[ab].addEventListener("click", function () {
        var sk = this.getAttribute("data-subj");
        var dir = Number(this.getAttribute("data-dir"));
        var uList2 = (window.SUBJECT_UNITS && window.SUBJECT_UNITS[sk]) || [];
        var nextIdx = Math.max(0, Math.min(uList2.length - 1, (state.subjectUnitIdx[sk] || 0) + dir));
        state.subjectUnitIdx[sk] = nextIdx;
        state.presetId = "custom";
        syncTiersFromUnits();
        saveState();
        window.SoundFX.click();
        renderLevelScreen();
      });
    }

    // 바인딩: 세로 화면용 단원 펼침 목록 (◀ ▶ 와 같은 동작)
    var unitSels = rowsWrap.querySelectorAll(".unit-select[data-subj]");
    for (var us = 0; us < unitSels.length; us++) {
      unitSels[us].addEventListener("change", function () {
        var sk2 = this.getAttribute("data-subj");
        var uList3 = (window.SUBJECT_UNITS && window.SUBJECT_UNITS[sk2]) || [];
        state.subjectUnitIdx[sk2] = Math.max(0, Math.min(uList3.length - 1, Number(this.value) || 0));
        state.presetId = "custom";
        syncTiersFromUnits();
        saveState();
        window.SoundFX.click();
        renderLevelScreen();
      });
    }
    var creSel = rowsWrap.querySelector(".creative-select");
    if (creSel) {
      creSel.addEventListener("change", function () {
        var btn = rowsWrap.querySelector('.creative-level-btn[data-cdiff="' + this.value + '"]');
        if (btn) btn.click();
      });
    }

    // 바인딩: 아는 글자 모달 오픈
    var knownHanjaBtn = document.getElementById("btn-open-known-hanja");
    if (knownHanjaBtn) {
      knownHanjaBtn.addEventListener("click", openKnownHanjaModal);
    }

    // 바인딩: 과목별 🔍 확인 문제
    var checkBtns = rowsWrap.querySelectorAll(".btn-subj-check");
    for (var cb = 0; cb < checkBtns.length; cb++) {
      checkBtns[cb].addEventListener("click", function () {
        var sk = this.getAttribute("data-subj");
        openSubjectCheckModal(sk);
      });
    }

    // 바인딩: 창의력 쉬움/보통/어려움
    var creBtns = rowsWrap.querySelectorAll(".creative-level-btn");
    for (var cr = 0; cr < creBtns.length; cr++) {
      creBtns[cr].addEventListener("click", function () {
        var chosenDiff = this.getAttribute("data-cdiff");
        if (CREATIVE_DIFF_TIERS[chosenDiff]) {
          state.creativeDiff = chosenDiff;
          state.presetId = "custom";
          syncTiersFromUnits();
          saveState();
          window.SoundFX.click();
          renderLevelScreen();
        }
      });
    }

    // 3) 보조 보호자 바 상태 갱신
    var dueCnt = getActiveReviewEntries(true).length;
    var totalPending = getActiveReviewEntries(false).length;
    var gradCnt = getGraduatedReviewCount();
    document.getElementById("review-status-summary").textContent =
      "📚 복습 대기 " + totalPending + "문항 (오늘 도래 " + dueCnt + " · 졸업 " + gradCnt + " · 총 기록 " + state.attempts.length + "회)";

    var btnSpawnRev = document.getElementById("btn-spawn-review-now");
    btnSpawnRev.textContent = totalPending > 0 ? ("🌈 지금 복습 볼 열기 (" + totalPending + ")") : "🌈 복습할 오답 없음";
    btnSpawnRev.disabled = totalPending === 0;

    var hanjaBtn = document.getElementById("btn-toggle-hanja");
    hanjaBtn.textContent = state.hanjaEnabled ? "🖌️ 한자 켜짐" : "🖌️ 한자 꺼짐";
    hanjaBtn.classList.toggle("muted", !state.hanjaEnabled);

    var interBtn = document.getElementById("btn-toggle-interactive");
    if (interBtn) {
      interBtn.textContent = state.interactiveInputsOn ? "🧩 조작 입력기 켜짐" : "🧩 4지선다만 사용";
      interBtn.classList.toggle("muted", !state.interactiveInputsOn);
    }

    var fleeBtn = document.getElementById("btn-toggle-flee");
    fleeBtn.textContent = state.fleePenaltyOn ? "💨 3실패 도망 켜짐" : "🛡️ 무벌칙 해설 모드";
  }

  // 과목별 🔍 확인 문제 모달
  function openSubjectCheckModal(subj) {
    var subjTitles = { korean: "국어", math: "수학", english: "영어", hanja: "한자", social: "사회", science: "과학" };
    var uList = (window.SUBJECT_UNITS && window.SUBJECT_UNITS[subj]) || [];
    var pickedItems = [];

    for (var i = 0; i < uList.length && pickedItems.length < 4; i++) {
      var u = uList[i];
      var match = ALL_STATIC_QUESTIONS.filter(function (q) {
        return (q.subject || q.category) === subj && q.unit === u.id;
      });
      if (match.length > 0) {
        var sample = match[Math.floor(Math.random() * match.length)];
        pickedItems.push({ unitId: u.id, unitIdx: i, q: sample });
      }
    }

    if (pickedItems.length === 0) return;
    checkQuizState.active = true;
    checkQuizState.subject = subj;
    checkQuizState.items = pickedItems;
    checkQuizState.index = 0;
    checkQuizState.passedUnits = [];

    window.SoundFX.click();
    document.getElementById("check-modal-title").textContent = "🔍 " + (subjTitles[subj] || "") + " 출발 단원 확인";
    renderSubjectCheckStep();
    document.getElementById("unit-check-modal").classList.remove("hidden");
  }

  function renderSubjectCheckStep() {
    var step = checkQuizState.items[checkQuizState.index];
    if (!step) return;
    var q = step.q;
    document.getElementById("check-modal-progress").textContent =
      "🔍 수준 확인 문제 (" + (checkQuizState.index + 1) + " / " + checkQuizState.items.length + ")";
    document.getElementById("check-modal-question").textContent = q.question;

    var svgBox = document.getElementById("check-modal-svg");
    if (q.svg) {
      svgBox.innerHTML = q.svg;
      svgBox.classList.remove("hidden");
    } else {
      svgBox.innerHTML = "";
      svgBox.classList.add("hidden");
    }

    var wrap = document.getElementById("check-modal-choices");
    var shuffled = shuffle(q.choices);
    var html = "";
    for (var i = 0; i < shuffled.length; i++) {
      html += '<button type="button" class="choice-btn diag-choice-btn"><span class="choice-label"></span></button>';
    }
    wrap.innerHTML = html;
    var btns = wrap.querySelectorAll(".diag-choice-btn");
    for (var b = 0; b < btns.length; b++) {
      btns[b].querySelector(".choice-label").textContent = shuffled[b];
      (function (chosenVal) {
        btns[b].addEventListener("click", function () {
          var ok = String(chosenVal) === String(q.answer);
          if (ok) {
            window.SoundFX.correct();
            checkQuizState.passedUnits.push(step);
            checkQuizState.index += 1;
            if (checkQuizState.index >= checkQuizState.items.length) {
              finishSubjectCheck();
            } else {
              renderSubjectCheckStep();
            }
          } else {
            // 틀린 첫 단원을 바로 출발 단원으로 지정!
            window.SoundFX.wrong();
            finishSubjectCheck(step.unitIdx);
          }
        });
      })(shuffled[b]);
    }
  }

  function finishSubjectCheck(stoppedAtUnitIdx) {
    var sk = checkQuizState.subject;
    var uList = (window.SUBJECT_UNITS && window.SUBJECT_UNITS[sk]) || [];
    for (var i = 0; i < checkQuizState.passedUnits.length; i++) {
      var pu = checkQuizState.passedUnits[i];
      state.unitStatus[pu.unitId] = "checked";
    }
    var targetIdx = (typeof stoppedAtUnitIdx === "number")
      ? stoppedAtUnitIdx
      : Math.min(uList.length - 1, checkQuizState.passedUnits.length);
    state.subjectUnitIdx[sk] = targetIdx;
    state.presetId = "custom";
    syncTiersFromUnits();
    saveState();
    checkQuizState.active = false;
    document.getElementById("unit-check-modal").classList.add("hidden");
    if (state.screen === "level") renderLevelScreen();
  }

  function openKnownHanjaModal() {
    window.SoundFX.click();
    renderKnownHanjaGrid();
    document.getElementById("hanja-known-modal").classList.remove("hidden");
  }

  function renderKnownHanjaGrid() {
    var allList = window.HANJA_150_LIST || window.HANJA_50_LIST || [];
    var list = G.activeHanjaGradeTab === "all"
      ? allList
      : allList.filter(function (it) { return it.grade === G.activeHanjaGradeTab; });

    var headline = document.getElementById("hanja-modal-headline");
    if (headline) {
      headline.textContent = "漢 이미 아는 한자 고르기 (" + state.knownHanja.length + " / " + allList.length + "자 선택됨)";
    }

    var tabBtns = document.querySelectorAll(".hanja-grade-tab");
    for (var t = 0; t < tabBtns.length; t++) {
      tabBtns[t].classList.toggle("active", tabBtns[t].getAttribute("data-hgrade") === G.activeHanjaGradeTab);
    }

    var grid = document.getElementById("hanja-known-grid");
    var html = "";
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      var isKnown = state.knownHanja.indexOf(item.ch) !== -1;
      html +=
        '<button type="button" class="hanja-chip-btn' + (isKnown ? " known" : "") + '" data-ch="' + item.ch + '">' +
        (item.grade ? ('<span class="hanja-chip-grade">' + item.grade + "</span>") : "") +
        '<span class="hanja-chip-big">' + item.ch + "</span>" +
        '<span class="hanja-chip-hun">' + item.hun + "</span>" +
        "</button>";
    }
    grid.innerHTML = html;
    var btns = grid.querySelectorAll(".hanja-chip-btn");
    for (var b = 0; b < btns.length; b++) {
      btns[b].addEventListener("click", function () {
        var ch = this.getAttribute("data-ch");
        var pos = state.knownHanja.indexOf(ch);
        if (pos === -1) state.knownHanja.push(ch);
        else state.knownHanja.splice(pos, 1);
        saveState();
        window.SoundFX.click();
        renderKnownHanjaGrid();
        if (state.screen === "level") renderLevelScreen();
      });
    }
  }
  // 다른 파일에서 쓰는 이름
  G.renderKnownHanjaGrid = renderKnownHanjaGrid;
  G.renderLevelScreen = renderLevelScreen;
})();
