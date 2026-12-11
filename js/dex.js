// 포켓몬 퀴즈 대모험 - 진화 계통, 전국도감 화면·모달, 3D 보기
(function () {
  var G = window.PokeQuizInternal;
  // 다른 파일에서 만든 값
  var DEX_PAGE_CHUNK = G.DEX_PAGE_CHUNK;
  var POKEMON_BY_ID = G.POKEMON_BY_ID;
  var QUESTION_BY_ID = G.QUESTION_BY_ID;
  var battle = G.battle;
  var dexRenderState = G.dexRenderState;
  var modalState = G.modalState;
  var state = G.state;
  // 다른 파일의 함수 부르기
  function activateSpecialForm() { return G.activateSpecialForm.apply(this, arguments); }
  function applyPokemonImage() { return G.applyPokemonImage.apply(this, arguments); }
  function applySavedPayload() { return G.applySavedPayload.apply(this, arguments); }
  function applySpecialFormImage() { return G.applySpecialFormImage.apply(this, arguments); }
  function buildSerializableState() { return G.buildSerializableState.apply(this, arguments); }
  function deactivateSpecialForm() { return G.deactivateSpecialForm.apply(this, arguments); }
  function ensureSpecialFormsState() { return G.ensureSpecialFormsState.apply(this, arguments); }
  function ensureTodayRoutine() { return G.ensureTodayRoutine.apply(this, arguments); }
  function formatRemainingTimeShort() { return G.formatRemainingTimeShort.apply(this, arguments); }
  function getActiveSpecialFormForBase() { return G.getActiveSpecialFormForBase.apply(this, arguments); }
  function getSpecialFormDisplayMeta() { return G.getSpecialFormDisplayMeta.apply(this, arguments); }
  function getSpecialFormRemainingMs() { return G.getSpecialFormRemainingMs.apply(this, arguments); }
  function getTodayLocalStr() { return G.getTodayLocalStr.apply(this, arguments); }
  function isPartnerSelectable() { return G.isPartnerSelectable.apply(this, arguments); }
  function josa() { return G.josa.apply(this, arguments); }
  function normalizeDexEntry() { return G.normalizeDexEntry.apply(this, arguments); }
  function padDexNum() { return G.padDexNum.apply(this, arguments); }
  function pushUnique() { return G.pushUnique.apply(this, arguments); }
  function renderKnownHanjaGrid() { return G.renderKnownHanjaGrid.apply(this, arguments); }
  function renderLevelScreen() { return G.renderLevelScreen.apply(this, arguments); }
  function renderPartnerInBattle() { return G.renderPartnerInBattle.apply(this, arguments); }
  function renderProgressScreen() { return G.renderProgressScreen.apply(this, arguments); }
  function renderRegionScreen() { return G.renderRegionScreen.apply(this, arguments); }
  function renderTitleScreen() { return G.renderTitleScreen.apply(this, arguments); }
  function resetSaveData() { return G.resetSaveData.apply(this, arguments); }
  function saveState() { return G.saveState.apply(this, arguments); }
  function showScreen() { return G.showScreen.apply(this, arguments); }
  function shuffle() { return G.shuffle.apply(this, arguments); }
  function syncTiersFromUnits() { return G.syncTiersFromUnits.apply(this, arguments); }
  function updatePartnerButtonsUI() { return G.updatePartnerButtonsUI.apply(this, arguments); }
  function updateTopBar() { return G.updateTopBar.apply(this, arguments); }

  // ---------------- 포켓몬 진화 계통 헬퍼 ----------------
  function getNextEvolutions(pokeId) {
    var map = window.POKEMON_EVOLUTIONS || {};
    return map[String(pokeId)] || [];
  }

  function getOwnedCount(pokeId) {
    var rec = state.caught[String(pokeId)];
    if (!rec) return 0;
    if (typeof rec.owned === "number" && !isNaN(rec.owned)) return Math.max(0, Math.floor(rec.owned));
    return Math.max(0, Number(rec.count) || 0);
  }

  function getShinyOwnedCount(pokeId) {
    var rec = state.caught[String(pokeId)];
    if (!rec) return 0;
    var tot = getOwnedCount(pokeId);
    if (typeof rec.shinyOwned === "number" && !isNaN(rec.shinyOwned)) {
      return Math.max(0, Math.min(tot, Math.floor(rec.shinyOwned)));
    }
    return rec.shiny ? Math.min(tot, 1) : 0;
  }

  function isOwned(pokeId) {
    return getOwnedCount(pokeId) >= 1;
  }

  function getOwnedSpeciesCount() {
    var keys = Object.keys(state.caught);
    var cnt = 0;
    for (var i = 0; i < keys.length; i++) {
      if (getOwnedCount(keys[i]) >= 1) cnt += 1;
    }
    return cnt;
  }

  function getTotalOwnedIndividualsCount() {
    var keys = Object.keys(state.caught);
    var sum = 0;
    for (var i = 0; i < keys.length; i++) {
      sum += getOwnedCount(keys[i]);
    }
    return sum;
  }

  function canPokemonEvolveNow(pokeId) {
    // ★ 핵심 규칙: 도감에만 등록되어 있고 보유 개체가 0마리(이미 진화함)면 진화 불가! 반드시 실제 보유 개체(>=1마리)가 있어야 함!
    if (getOwnedCount(pokeId) < 1) return false;
    var nextList = getNextEvolutions(pokeId);
    if (nextList.length === 0) return false;
    for (var j = 0; j < nextList.length; j++) {
      var ev2 = nextList[j];
      var ok2 = ev2.stone > 0
        ? (state.evoStones >= ev2.stone || state.evoCandy >= ev2.candy + 1)
        : (state.evoCandy >= ev2.candy);
      if (ok2) return true;
    }
    return false;
  }

  function getEvolvableCaughtCount() {
    var keys = Object.keys(state.caught);
    var cnt = 0;
    for (var i = 0; i < keys.length; i++) {
      if (canPokemonEvolveNow(Number(keys[i]))) cnt += 1;
    }
    return cnt;
  }

  function collectEvolutionFamilyIds(pokeId) {
    var rootId = (typeof window.getEvolutionRootId === "function") ? window.getEvolutionRootId(pokeId) : Number(pokeId);
    var visited = [];
    function dfs(curr) {
      if (visited.indexOf(curr) !== -1) return;
      visited.push(curr);
      var nexts = getNextEvolutions(curr);
      for (var i = 0; i < nexts.length; i++) dfs(nexts[i].to);
    }
    dfs(rootId);
    return visited;
  }

  function getActiveReviewEntries(onlyDueToday) {
    var today = getTodayLocalStr();
    var keys = Object.keys(state.reviewQueue || {});
    var out = [];
    for (var i = 0; i < keys.length; i++) {
      var item = state.reviewQueue[keys[i]];
      if (!item || item.graduated) continue;
      if (onlyDueToday) {
        if (item.dueDate && item.dueDate <= today) out.push(item);
      } else {
        out.push(item);
      }
    }
    out.sort(function (a, b) {
      return String(a.dueDate || "").localeCompare(String(b.dueDate || ""));
    });
    return out;
  }

  function getGraduatedReviewCount() {
    var keys = Object.keys(state.reviewQueue || {});
    var cnt = 0;
    for (var i = 0; i < keys.length; i++) {
      if (state.reviewQueue[keys[i]] && state.reviewQueue[keys[i]].graduated) cnt += 1;
    }
    return cnt;
  }

  function reconstructReviewQuestion(entry) {
    if (!entry) return null;
    if (entry.seed) {
      var dynQ = null;
      if (entry.templateId && entry.subject === "creative" && typeof window.generateDynamicVisualCreative === "function") {
        dynQ = window.generateDynamicVisualCreative(entry.tier || 4, entry.seed, entry.templateId);
      } else if (entry.templateId && typeof window.generateDynamicVisualMath === "function") {
        dynQ = window.generateDynamicVisualMath(entry.tier || 4, entry.seed, entry.templateId);
      } else if (typeof window.generateDynamicMathQuestion === "function") {
        dynQ = window.generateDynamicMathQuestion(entry.tier || 4, entry.seed);
      }
      if (dynQ) {
        dynQ.reviewKey = entry.key;
        dynQ.reviewStage = entry.stage || 1;
        return dynQ;
      }
    }
    var base = QUESTION_BY_ID[entry.qid] || entry.snapshot;
    if (!base) return null;
    return {
      id: base.id,
      reviewKey: entry.key,
      reviewStage: entry.stage || 1,
      seed: null,
      subject: base.subject || base.category,
      category: base.category || base.subject,
      unit: base.unit || "",
      tier: base.tier || 2,
      domain: base.domain || "",
      pokeType: base.pokeType || "",
      format: base.format || "choice",
      svg: base.svg || "",
      question: base.question,
      choices: shuffle(base.choices),
      answer: base.answer,
      hint: base.hint || "",
      ttsKo: base.ttsKo || base.question,
      ttsEn: base.ttsEn || ""
    };
  }

  function checkAttendanceToday() {
    var today = getTodayLocalStr();
    if (state.stamps.indexOf(today) === -1) {
      state.stamps.push(today);
      state.justStampedToday = true;
      saveState();
    }
  }

  function getCaughtCount() {
    return Object.keys(state.caught).length;
  }

  function getShinyCaughtCount() {
    var keys = Object.keys(state.caught);
    var cnt = 0;
    for (var i = 0; i < keys.length; i++) {
      if (state.caught[keys[i]] && state.caught[keys[i]].shiny) cnt += 1;
    }
    return cnt;
  }

  function isCaught(id) {
    return !!state.caught[String(id)];
  }

  function isShinyCaught(id) {
    var rec = state.caught[String(id)];
    return !!(rec && rec.shiny);
  }

  function rollIsShiny(isGold, isReview) {
    if (state.forceShinyNext) {
      state.forceShinyNext = false;
      return true;
    }
    var mode = (window.SHINY_MODES && window.SHINY_MODES[state.shinyMode]) || window.SHINY_MODES.go;
    var rate = isGold ? mode.goldRate : mode.normalRate;
    if (isReview) rate = Math.max(rate * 2, 0.12);
    if (state.shinyBoostBattles > 0) {
      state.shinyBoostBattles -= 1;
      rate = Math.min(0.65, Math.max(rate * 3, 0.25));
      saveState();
    }
    return Math.random() < rate;
  }

  // ---------------- 도감 상세 3D 뷰어 ----------------
  function hasWebGlSupport() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    } catch (e) {
      return false;
    }
  }

  function ensureModelViewerLoaded(cb) {
    if (window.customElements && window.customElements.get("model-viewer")) {
      modalState.viewerLoadState = "ready";
      cb(true);
      return;
    }
    if (!hasWebGlSupport() || (typeof navigator !== "undefined" && navigator.onLine === false)) {
      modalState.viewerLoadState = "failed";
      cb(false);
      return;
    }
    G.modelViewerCallbacks.push(cb);
    if (modalState.viewerLoadState === "loading") return;
    modalState.viewerLoadState = "loading";

    var settled = false;
    function finish(ok) {
      if (settled) return;
      settled = true;
      modalState.viewerLoadState = ok ? "ready" : "failed";
      var list = G.modelViewerCallbacks.slice();
      G.modelViewerCallbacks = [];
      for (var i = 0; i < list.length; i++) list[i](ok);
    }

    var guardTimer = setTimeout(function () {
      finish(!!(window.customElements && window.customElements.get("model-viewer")));
    }, 3200);

    var s = document.createElement("script");
    s.type = "module";
    s.src = "https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js";
    s.onload = function () {
      var pollCount = 0;
      var poll = setInterval(function () {
        pollCount += 1;
        if (window.customElements && window.customElements.get("model-viewer")) {
          clearInterval(poll);
          clearTimeout(guardTimer);
          finish(true);
        } else if (pollCount > 20) {
          clearInterval(poll);
          clearTimeout(guardTimer);
          finish(false);
        }
      }, 80);
    };
    s.onerror = function () {
      var s2 = document.createElement("script");
      s2.type = "module";
      s2.src = "https://cdn.jsdelivr.net/npm/@google/model-viewer@3.5.0/dist/model-viewer.min.js";
      s2.onload = s.onload;
      s2.onerror = function () {
        clearTimeout(guardTimer);
        finish(false);
      };
      document.head.appendChild(s2);
    };
    document.head.appendChild(s);
  }

  function renderInteractiveHoloCard(hostEl, statusEl, poke, showShiny, noteText) {
    hostEl.innerHTML = "";
    var card = document.createElement("div");
    card.className = "holo-3d-card";
    var img = document.createElement("img");
    img.referrerPolicy = "no-referrer";
    img.alt = poke.name + " 3D 입체 카드";
    applyPokemonImage(img, poke, showShiny);
    card.appendChild(img);
    hostEl.appendChild(card);

    function handleMove(clientX, clientY) {
      var rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var nx = ((clientX - rect.left) / rect.width - 0.5) * 2;
      var ny = ((clientY - rect.top) / rect.height - 0.5) * 2;
      card.style.animation = "none";
      card.style.transform = "rotateY(" + (nx * 28).toFixed(1) + "deg) rotateX(" + (-ny * 24).toFixed(1) + "deg)";
    }

    card.addEventListener("pointermove", function (e) { handleMove(e.clientX, e.clientY); });
    card.addEventListener("touchmove", function (e) {
      if (e.touches && e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    card.addEventListener("pointerleave", function () {
      card.style.animation = "";
      card.style.transform = "";
    });
    statusEl.textContent = noteText || "👆 손가락·마우스로 움직여 HOME 입체 카드를 돌려 보세요!";
  }

  function mount3dPokemonViewer(poke, showShiny) {
    var hostEl = document.getElementById("modal-3d-host");
    var statusEl = document.getElementById("modal-3d-status");
    if (!hostEl || !statusEl || !poke) return;
    hostEl.innerHTML = "";
    statusEl.textContent = "🧊 3D 모델을 불러오고 있어요...";

    ensureModelViewerLoaded(function (ready) {
      if (!modalState.showing3d || !modalState.pokemon || modalState.pokemon.id !== poke.id) return;
      if (!ready) {
        renderInteractiveHoloCard(hostEl, statusEl, poke, showShiny, "👆 현재 환경에서는 HOME 3D 입체 홀로그램 카드로 돌려 볼 수 있어요!");
        return;
      }

      var candidates = [];
      if (showShiny) {
        pushUnique(candidates, poke.shinyModel3d);
        pushUnique(candidates, poke.rawShinyModel3d);
      }
      pushUnique(candidates, poke.model3d);
      pushUnique(candidates, poke.rawModel3d);

      var cIdx = 0;
      var mv = document.createElement("model-viewer");
      mv.setAttribute("camera-controls", "");
      mv.setAttribute("auto-rotate", "");
      mv.setAttribute("shadow-intensity", "1");
      mv.setAttribute("interaction-prompt", "none");
      mv.setAttribute("alt", poke.name + " 3D 모델");

      var loadWatchdog = null;
      function clearMvWatchdog() {
        if (loadWatchdog !== null) {
          clearTimeout(loadWatchdog);
          loadWatchdog = null;
        }
      }

      function tryNextGlb() {
        clearMvWatchdog();
        if (!modalState.showing3d || !modalState.pokemon || modalState.pokemon.id !== poke.id) return;
        if (cIdx >= candidates.length) {
          renderInteractiveHoloCard(hostEl, statusEl, poke, showShiny, "👆 이 포켓몬은 HOME 3D 입체 홀로그램 카드로 360도 감상할 수 있어요!");
          return;
        }
        var url = candidates[cIdx++];
        loadWatchdog = setTimeout(tryNextGlb, 3500);
        mv.setAttribute("src", url);
      }

      mv.addEventListener("load", function () {
        clearMvWatchdog();
        statusEl.textContent = "🧊 360도 실시간 3D 모델! 손가락·마우스로 돌려 보세요!";
      });
      mv.addEventListener("error", tryNextGlb);

      hostEl.innerHTML = "";
      hostEl.appendChild(mv);
      tryNextGlb();
    });
  }

  function unmount3dViewer() {
    var hostEl = document.getElementById("modal-3d-host");
    if (hostEl) hostEl.innerHTML = "";
  }

  function renderTypeBadgesHtml(types) {
    return types
      .map(function (t) {
        var bg = (window.TYPE_COLORS && window.TYPE_COLORS[t]) || "#78909c";
        return '<span class="type-pill" style="background:' + bg + '">' + t + "</span>";
      })
      .join("");
  }

  // ---------------- 7. 전국도감 & 모달 ----------------
  function populateGenerationSelect() {
    var sel = document.getElementById("pokedex-gen-select");
    if (!sel || !window.GENERATION_RANGES) return;
    var html = "";
    for (var i = 0; i < window.GENERATION_RANGES.length; i++) {
      var g = window.GENERATION_RANGES[i];
      html += '<option value="' + g.gen + '">' + g.label + "</option>";
    }
    sel.innerHTML = html;
    sel.value = String(state.pokedexGen);
  }

  function renderPokedexScreen() {
    var allCnt = window.POKEMON_DATA.length;
    var caughtCnt = getCaughtCount();
    var ownedSpeciesCnt = getOwnedSpeciesCount();
    var totalOwnedCnt = getTotalOwnedIndividualsCount();
    var shinyCnt = getShinyCaughtCount();
    var evoCnt = getEvolvableCaughtCount();

    var btnAll = document.getElementById("filter-btn-all");
    var btnCaught = document.getElementById("filter-btn-caught");
    var btnOwned = document.getElementById("filter-btn-owned");
    var btnEvo = document.getElementById("filter-btn-evolvable");
    var btnShiny = document.getElementById("filter-btn-shiny");
    btnAll.textContent = "전체 (" + allCnt + ")";
    btnCaught.textContent = (caughtCnt === 0 ? "잡은 포켓몬 (0)" : ("📖 도감 등록 (" + caughtCnt + ")"));
    if (btnOwned) btnOwned.textContent = "🎒 보유 포켓몬 (" + ownedSpeciesCnt + "종·" + totalOwnedCnt + "마리)";
    if (btnEvo) btnEvo.textContent = "🧬 진화 가능 (" + evoCnt + ")";
    btnShiny.textContent = "✨ 색이 다른 (" + shinyCnt + ")";

    btnAll.classList.toggle("active", state.pokedexFilter === "all");
    btnCaught.classList.toggle("active", state.pokedexFilter === "caught");
    if (btnOwned) btnOwned.classList.toggle("active", state.pokedexFilter === "owned");
    if (btnEvo) btnEvo.classList.toggle("active", state.pokedexFilter === "evolvable");
    btnShiny.classList.toggle("active", state.pokedexFilter === "shiny");

    var itemsPill = document.getElementById("pokedex-items-pill");
    if (itemsPill) {
      itemsPill.textContent = "🍬 사탕 " + state.evoCandy + " · 💎 진화의돌 " + state.evoStones;
    }

    document.getElementById("pokedex-progress-text").textContent =
      "📖 도감 " + caughtCnt + "/" + allCnt + " · 🎒 보유 " + totalOwnedCnt + "마리" + (shinyCnt > 0 ? (" · ✨" + shinyCnt) : "");

    var list = window.POKEMON_DATA.filter(function (p) {
      if (state.pokedexGen > 0 && p.gen !== state.pokedexGen) return false;
      if (state.pokedexFilter === "caught") return isCaught(p.id);
      if (state.pokedexFilter === "owned") return isOwned(p.id);
      if (state.pokedexFilter === "evolvable") return canPokemonEvolveNow(p.id);
      if (state.pokedexFilter === "shiny") return isShinyCaught(p.id);
      return true;
    });

    var grid = document.getElementById("pokedex-grid");
    var emptyEl = document.getElementById("pokedex-empty");
    document.getElementById("pokedex-scroll").scrollTop = 0;

    dexRenderState.filteredList = list;
    dexRenderState.renderedCount = 0;
    grid.innerHTML = "";

    if (list.length === 0) {
      emptyEl.classList.remove("hidden");
      return;
    }
    emptyEl.classList.add("hidden");
    appendNextPokedexChunk();
  }

  function appendNextPokedexChunk() {
    var list = dexRenderState.filteredList;
    if (dexRenderState.renderedCount >= list.length) return;
    var start = dexRenderState.renderedCount;
    var end = Math.min(list.length, start + DEX_PAGE_CHUNK);
    var grid = document.getElementById("pokedex-grid");
    var frag = document.createDocumentFragment();

    for (var i = start; i < end; i++) {
      var p = list[i];
      var caught = isCaught(p.id);
      var ownedCnt = getOwnedCount(p.id);
      var shiny = isShinyCaught(p.id);
      var card = document.createElement("div");
      card.className = "dex-card " + (caught ? "caught" : "uncaught") +
        (caught && ownedCnt === 0 ? " registered-zero-owned" : "") +
        (shiny ? " shiny-caught" : "");
      card.setAttribute("data-pid", String(p.id));

      var inner = "";
      if (caught && canPokemonEvolveNow(p.id)) inner += '<span class="dex-evo-mark" title="보유 개체 진화 가능!">🧬</span>';
      if (p.rare && caught) inner += '<span class="dex-rare-star">👑</span>';
      inner += '<span class="dex-num">' + padDexNum(p.id) + "</span>";
      if (shiny) inner += '<span class="dex-shiny-tag">✨ 색이 다른</span>';
      inner += '<img class="dex-img" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="' + (caught ? p.name : "미발견") + '"/>';
      inner += '<span class="dex-name">' + (caught ? p.name : "???") + "</span>";
      if (caught) {
        inner += ownedCnt > 0
          ? ('<span class="dex-owned-badge">🎒 보유 ' + ownedCnt + "마리</span>")
          : '<span class="dex-owned-badge empty">📖 도감등록 (0마리)</span>';
        inner += '<div class="region-type-row">' + renderTypeBadgesHtml(p.types) + "</div>";
      }
      card.innerHTML = inner;

      applyPokemonImage(card.querySelector("img"), p, shiny);
      if (caught) {
        (function (pokeObj) {
          card.addEventListener("click", function () { openDexModal(pokeObj, false); });
        })(p);
      }
      frag.appendChild(card);
    }
    grid.appendChild(frag);
    dexRenderState.renderedCount = end;
  }

  function openDexModal(poke, startIn3d) {
    if (!poke) return;
    window.SoundFX.click();
    var hasShiny = isShinyCaught(poke.id);
    modalState.pokemon = poke;
    modalState.showingShiny = hasShiny;
    modalState.showing3d = !!startIn3d;
    updateDexModalContent();
    document.getElementById("dex-modal").classList.remove("hidden");
  }

  function updateDexModalContent() {
    var poke = modalState.pokemon;
    if (!poke) return;
    var hasShiny = isShinyCaught(poke.id);
    var showShiny = hasShiny && modalState.showingShiny;

    var img = document.getElementById("modal-poke-img");
    var wrap3d = document.getElementById("modal-3d-wrap");
    var btn3d = document.getElementById("btn-modal-toggle-3d");

    var activeSp = getActiveSpecialFormForBase(poke.id);
    var activeSpMeta = activeSp ? getSpecialFormDisplayMeta(activeSp) : null;

    if (modalState.showing3d) {
      img.classList.add("hidden");
      wrap3d.classList.remove("hidden");
      btn3d.textContent = "🖼️ 기본 그림 보기";
      mount3dPokemonViewer(poke, showShiny);
    } else {
      unmount3dViewer();
      wrap3d.classList.add("hidden");
      img.classList.remove("hidden");
      btn3d.textContent = "🧊 3D로 돌려보기";
      if (activeSp) {
        applySpecialFormImage(img, poke, activeSp, showShiny, false);
      } else {
        img.classList.remove("special-form-aura-mega", "special-form-aura-primal", "special-form-aura-fusion", "special-form-aura-crowned", "special-form-aura-form_change");
        applyPokemonImage(img, poke, showShiny);
      }
    }

    document.getElementById("modal-poke-title").textContent =
      (showShiny ? "✨ " : "") + padDexNum(poke.id) + " " + (activeSpMeta ? activeSpMeta.name : poke.name) + (poke.rare ? " 👑" : "");
    document.getElementById("modal-poke-types").innerHTML = renderTypeBadgesHtml(activeSpMeta ? activeSpMeta.types : poke.types);

    var reg = window.POKEMON_REGIONS[poke.region];
    var dMap = window.SUBJECT_DOMAIN_TYPE_MAP || {};
    var tInfo = dMap[poke.types[0]];
    document.getElementById("modal-poke-region").textContent =
      poke.gen + "세대 · 서식지: " + (reg ? reg.emoji + " " + reg.name : poke.region) +
      (tInfo ? (" · 짝꿍 영역: " + tInfo.emoji + tInfo.domain) : "");

    // 한글 도감 설명 렌더링
    var flavorEl = document.getElementById("modal-poke-flavor");
    if (flavorEl && typeof window.getPokemonKoreanFlavor === "function") {
      flavorEl.textContent = window.getPokemonKoreanFlavor(poke);
    }

    // 진화 계통 트리 & 진화시키기 버튼 렌더링
    var curOwned = getOwnedCount(poke.id);
    var curShinyOwned = getShinyOwnedCount(poke.id);
    var evoBagEl = document.getElementById("modal-evo-bag");
    if (evoBagEl) {
      evoBagEl.textContent =
        "🎒 현재 보유 " + curOwned + "마리" + (curShinyOwned > 0 ? ("(✨" + curShinyOwned + ")") : "") +
        " · 🍬사탕 " + state.evoCandy + " · 💎돌 " + state.evoStones;
    }
    var chainWrap = document.getElementById("modal-evo-chain");
    var actionsWrap = document.getElementById("modal-evo-actions");
    var feedbackWrap = document.getElementById("modal-evo-feedback");
    if (feedbackWrap && !modalState.justEvolvedMsg) feedbackWrap.textContent = "";
    if (modalState.justEvolvedMsg && feedbackWrap) {
      feedbackWrap.textContent = modalState.justEvolvedMsg;
      modalState.justEvolvedMsg = "";
    }

    if (chainWrap && actionsWrap) {
      var famIds = collectEvolutionFamilyIds(poke.id);
      if (famIds.length <= 1) {
        chainWrap.innerHTML = '<span class="game-subtitle">진화하지 않는 단일 포켓몬이에요</span>';
        actionsWrap.innerHTML = "";
      } else {
        var cHtml = "";
        for (var fi = 0; fi < famIds.length; fi++) {
          var fPoke = POKEMON_BY_ID[famIds[fi]];
          if (!fPoke) continue;
          var fCaught = isCaught(fPoke.id);
          var isCur = fPoke.id === poke.id;
          if (fi > 0) cHtml += '<span class="evo-chain-arrow">▶</span>';
          cHtml +=
            '<button type="button" class="evo-chain-node' +
            (isCur ? " current" : "") +
            (!fCaught ? " uncaught" : "") +
            '" data-fid="' + fPoke.id + '"' +
            (!fCaught ? " disabled" : "") + ">" +
            (fCaught ? fPoke.name : "???") +
            "</button>";
        }
        chainWrap.innerHTML = cHtml;

        var cNodes = chainWrap.querySelectorAll(".evo-chain-node");
        for (var cn = 0; cn < cNodes.length; cn++) {
          cNodes[cn].addEventListener("click", function () {
            var targetId = Number(this.getAttribute("data-fid"));
            var targetPoke = POKEMON_BY_ID[targetId];
            if (targetPoke && isCaught(targetId)) {
              window.SoundFX.click();
              modalState.pokemon = targetPoke;
              modalState.showingShiny = isShinyCaught(targetId);
              updateDexModalContent();
            }
          });
        }

        var nextEvos = getNextEvolutions(poke.id);
        var aHtml = "";
        if (nextEvos.length > 0 && curOwned < 1) {
          aHtml =
            '<div class="evo-zero-owned-notice">' +
            '🎒 현재 보유 중인 <strong>' + poke.name + '</strong>' + josa(poke.name, '이/가') + ' <strong>0마리</strong>예요 (도감에는 영구 등록됨).<br/>' +
            '필드에서 <strong>' + poke.name + '</strong>' + josa(poke.name, '을/를') + ' 새로 잡으면 또 진화시킬 수 있어요!' +
            "</div>";
        } else {
          for (var ei = 0; ei < nextEvos.length; ei++) {
            var ev = nextEvos[ei];
            var toPoke = POKEMON_BY_ID[ev.to];
            if (!toPoke) continue;
            var alreadyReg = isCaught(toPoke.id);
            var toOwnedCnt = getOwnedCount(toPoke.id);
            var useStone = ev.stone > 0 && state.evoStones >= ev.stone;
            var altCandy = ev.candy + (ev.stone > 0 ? 1 : 0);
            var canDo = curOwned >= 1 && (useStone || state.evoCandy >= altCandy);
            var cleanNote = String(ev.label || "").replace(/^사탕\s*\d+개\s*/, "").replace(/^\(|\)$/g, "");
            var costTxt = ev.stone > 0
              ? (state.evoStones >= ev.stone ? ("💎진화의돌 1개 · " + ev.label) : ("🍬사탕 " + altCandy + "개 또는 💎1개"))
              : ("🍬사탕 " + ev.candy + "개" + (cleanNote ? (" · " + cleanNote) : ""));
            var statusNote = !alreadyReg ? " (도감 미등록!)" : (" (보유 " + toOwnedCnt + "마리)");
            aHtml +=
              '<button type="button" class="evo-trigger-btn" data-eidx="' + ei + '"' + (!canDo ? " disabled" : "") + ">" +
              "✨ " + poke.name + " 1마리 ➡ " + toPoke.name + " 진화! · " + costTxt + statusNote +
              "</button>";
          }
        }
        actionsWrap.innerHTML = aHtml;

        var eBtns = actionsWrap.querySelectorAll(".evo-trigger-btn");
        for (var eb = 0; eb < eBtns.length; eb++) {
          eBtns[eb].addEventListener("click", function () {
            var idx = Number(this.getAttribute("data-eidx"));
            var chosenEvo = nextEvos[idx];
            if (chosenEvo) triggerPokemonEvolution(poke, chosenEvo);
          });
        }
      }
    }

    var setPartnerBtn = document.getElementById("btn-modal-set-partner");
    if (setPartnerBtn) {
      var canPartner = isPartnerSelectable(poke.id);
      var wantShiny = !!(showShiny && getShinyOwnedCount(poke.id) >= 1);
      var isAlreadyPartner = (Number(state.partnerId) === poke.id && (!!state.partnerShiny === wantShiny));
      setPartnerBtn.disabled = !canPartner;
      setPartnerBtn.classList.toggle("is-active-partner", isAlreadyPartner);
      if (isAlreadyPartner) {
        setPartnerBtn.textContent = "⭐ 현재 내 파트너!";
      } else if (canPartner) {
        setPartnerBtn.textContent = wantShiny ? "🤝 ✨이로치 파트너 설정" : "🤝 파트너로 설정";
      } else {
        setPartnerBtn.textContent = "🎒 보유 시 파트너 가능";
      }
    }

    // 메가진화 · 원시회귀 · 합체진화 (PokéAPI 폼) 패널 렌더링
    var spSec = document.getElementById("modal-special-evo-section");
    var spActions = document.getElementById("modal-special-evo-actions");
    var spBadge = document.getElementById("modal-special-evo-badge");
    var spFeedback = document.getElementById("modal-special-evo-feedback");
    if (spSec && spActions) {
      var spForms = typeof window.getSpecialFormsForBaseId === "function" ? window.getSpecialFormsForBaseId(poke.id) : [];
      if (!spForms.length) {
        spSec.classList.add("hidden");
      } else {
        spSec.classList.remove("hidden");
        if (spFeedback && !modalState.justSpecialMsg) spFeedback.textContent = "";
        if (spFeedback && modalState.justSpecialMsg) {
          spFeedback.textContent = modalState.justSpecialMsg;
          modalState.justSpecialMsg = "";
        }
        var activeRemMs = activeSp ? getSpecialFormRemainingMs(poke.id) : null;
        var hasTimedForm = spForms.some(function (f) { return f.kind === "mega" || f.kind === "primal"; });
        if (spBadge) {
          if (activeSpMeta) {
            spBadge.textContent = (activeRemMs !== null ? ("⏳ " + formatRemainingTimeShort(activeRemMs) + " · ") : "") +
              "PokéAPI #" + activeSpMeta.pokeapiId +
              (activeSpMeta.baseStatTotal ? (" · 종족값 " + activeSpMeta.baseStatTotal) : "");
          } else {
            spBadge.textContent = (hasTimedForm ? "⏳ 3분 시간제한 · " : "") + "PokéAPI 특수 폼 " + spForms.length + "종";
          }
        }
        var spHtml = "";
        for (var si = 0; si < spForms.length; si++) {
          var sf = spForms[si];
          var isAct = activeSp && activeSp.key === sf.key;
          var icon = sf.kind === "primal" ? "🌋" : sf.kind === "fusion" ? "🧬" : sf.kind === "ultra_burst" ? "✨" : sf.kind === "crowned" ? (sf.key === "zacian-crowned" ? "⚔️" : "🛡️") : sf.kind === "form_change" ? "🔄" : "🌈";
          var isTimedSf = (sf.kind === "mega" || sf.kind === "primal");
          var partnerNote = "";
          if (sf.partnerId && POKEMON_BY_ID[sf.partnerId]) {
            var pObj = POKEMON_BY_ID[sf.partnerId];
            var hasPartner = getOwnedCount(sf.partnerId) >= 1;
            partnerNote = " + " + pObj.name + (hasPartner ? " (보유 ✓)" : " (미보유·체험 가능)");
          }
          var timerNote = isAct
            ? (activeRemMs !== null ? ('<span class="sp-rem-time"> · ⏳ ' + formatRemainingTimeShort(activeRemMs) + "</span>") : " ✓ 활성")
            : (isTimedSf ? " · ⏳ 3분" : "");
          spHtml +=
            '<button type="button" class="special-evo-btn kind-' + sf.kind + (isAct ? " is-active" : "") + '" data-spkey="' + sf.key + '">' +
            icon + " " + sf.name + " · " + sf.item + " (" + sf.ability + ")" + partnerNote + timerNote +
            "</button>";
        }
        if (activeSp) {
          spHtml += '<button type="button" class="special-evo-btn kind-revert" data-spkey="__REVERT__">↩️ 원래 모습(' + poke.name + ')으로 돌아가기</button>';
        }
        spActions.innerHTML = spHtml;

        var spBtns = spActions.querySelectorAll(".special-evo-btn");
        for (var sb = 0; sb < spBtns.length; sb++) {
          spBtns[sb].addEventListener("click", function () {
            var skey = this.getAttribute("data-spkey");
            ensureSpecialFormsState();
            if (skey === "__REVERT__") {
              deactivateSpecialForm(poke.id);
              modalState.justSpecialMsg = "↩️ 원래 모습(" + poke.name + ")으로 되돌아왔어요!";
              if (window.SoundFX && window.SoundFX.click) window.SoundFX.click();
            } else {
              var targetForm = window.getSpecialFormByKey(skey);
              if (!targetForm) return;
              activateSpecialForm(poke.id, targetForm);
              var tDurMs = typeof window.getSpecialFormDurationMs === "function" ? window.getSpecialFormDurationMs(targetForm) : null;
              modalState.justSpecialMsg = tDurMs
                ? ("✨ '" + targetForm.name + "'(#" + targetForm.pokeapiId + ")으로 각성했어요! (⏳ 3분 후 원래 모습으로 복귀)")
                : ("✨ PokéAPI 폼 '" + targetForm.name + "'(#" + targetForm.pokeapiId + ")으로 각성했어요!");
              if (window.SoundFX && window.SoundFX.evolveFanfare) window.SoundFX.evolveFanfare();
              if (typeof window.fetchSpecialFormFromPokeApi === "function") {
                window.fetchSpecialFormFromPokeApi(targetForm.key, function () {
                  if (modalState.pokemon && modalState.pokemon.id === poke.id) {
                    updateDexModalContent();
                  }
                });
              }
            }
            saveState();
            updatePartnerButtonsUI();
            if (state.screen === "battle" && battle.active) renderPartnerInBattle();
            updateDexModalContent();
          });
        }
      }
    }

    var toggleBtn = document.getElementById("btn-modal-toggle-shiny");
    if (hasShiny) {
      toggleBtn.classList.remove("hidden");
      toggleBtn.textContent = showShiny ? "🎨 기본 색 모습 보기" : "✨ 색이 다른 모습 보기";
    } else {
      toggleBtn.classList.add("hidden");
    }
  }

  function triggerPokemonEvolution(fromPoke, evoSpec) {
    var toPoke = POKEMON_BY_ID[evoSpec.to];
    if (!fromPoke || !toPoke) return;

    var fromKey = String(fromPoke.id);
    var fromRec = state.caught[fromKey] ? normalizeDexEntry(state.caught[fromKey]) : null;
    if (!fromRec || fromRec.owned < 1) {
      modalState.justEvolvedMsg = "🎒 현재 보유 중인 " + fromPoke.name + "이(가) 0마리예요! 야생에서 새로 잡아야 진화할 수 있어요.";
      updateDexModalContent();
      return;
    }

    if (evoSpec.stone > 0 && state.evoStones >= evoSpec.stone) {
      state.evoStones -= evoSpec.stone;
    } else {
      var needCandy = evoSpec.candy + (evoSpec.stone > 0 ? 1 : 0);
      if (state.evoCandy < needCandy) return;
      state.evoCandy -= needCandy;
    }

    // ★ 진화 개체 소모: 보유 포켓몬 1마리를 실제로 차감하고(도감 등록 registered=true는 영구 유지!), 진화체 보유 +1!
    var normalOwned = Math.max(0, fromRec.owned - fromRec.shinyOwned);
    var evolvingShiny = false;
    if (modalState.showingShiny && fromRec.shinyOwned >= 1) {
      evolvingShiny = true;
    } else if (normalOwned >= 1) {
      evolvingShiny = false;
    } else if (fromRec.shinyOwned >= 1) {
      evolvingShiny = true;
    }

    fromRec.owned = Math.max(0, fromRec.owned - 1);
    if (evolvingShiny) {
      fromRec.shinyOwned = Math.max(0, fromRec.shinyOwned - 1);
    }
    fromRec.registered = true;
    state.caught[fromKey] = fromRec;

    var pid = String(toPoke.id);
    var prev = state.caught[pid] ? normalizeDexEntry(state.caught[pid]) : null;
    if (!prev) {
      state.caught[pid] = {
        registered: true,
        count: 1,
        owned: 1,
        shiny: evolvingShiny,
        shinyCount: evolvingShiny ? 1 : 0,
        shinyOwned: evolvingShiny ? 1 : 0,
        perfectCount: 1,
        evolvedFrom: fromPoke.id,
        firstDate: getTodayLocalStr()
      };
    } else {
      prev.registered = true;
      prev.count += 1;
      prev.owned += 1;
      if (evolvingShiny) {
        prev.shiny = true;
        prev.shinyCount += 1;
        prev.shinyOwned += 1;
      }
      state.caught[pid] = prev;
    }
    // 파트너 포켓몬 자동 진화 승계: 내 현재 파트너 개체가 진화해 0마리가 되면 진화체로 파트너 승계!
    if (Number(state.partnerId) === fromPoke.id && fromRec.owned === 0) {
      state.partnerId = toPoke.id;
      state.partnerShiny = !!(evolvingShiny && getShinyOwnedCount(toPoke.id) >= 1);
    }
    updatePartnerButtonsUI();
    saveState();

    window.SoundFX.evolveFanfare();
    var stageEl = document.getElementById("modal-visual-stage");
    if (stageEl) {
      stageEl.classList.remove("evolving-flash");
      void stageEl.offsetWidth;
      stageEl.classList.add("evolving-flash");
    }

    modalState.pokemon = toPoke;
    modalState.showingShiny = isShinyCaught(toPoke.id);
    modalState.justEvolvedMsg = "🎉 오오! " + fromPoke.name + " 1마리가 " + toPoke.name + "(으)로 진화했어요! (남은 " + fromPoke.name + " " + getOwnedCount(fromPoke.id) + "마리)";
    updateDexModalContent();
    updateTopBar();
    if (state.screen === "pokedex") renderPokedexScreen();
    if (state.screen === "title") renderTitleScreen();
  }

  function closeDexModal() {
    modalState.showing3d = false;
    unmount3dViewer();
    document.getElementById("dex-modal").classList.add("hidden");
  }

  function openShinySettingsModal() {
    window.SoundFX.click();
    var boostBox = document.getElementById("shiny-boost-banner");
    boostBox.classList.remove("hidden");
    boostBox.textContent = state.shinyBoostBattles > 0
      ? ("🍀 복습 완주 보너스 발동 중! 남은 " + state.shinyBoostBattles + "번 배틀 이로치 확률 3배!")
      : "💡 팁: 필드에서 🌈무지개 복습 볼을 클리어하면 다음 3번 배틀 이로치 확률이 3배로 올라가요!";

    var wrap = document.getElementById("shiny-rate-options");
    var keys = ["kid", "go", "classic"];
    var html = "";
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var m = window.SHINY_MODES[k];
      var sel = state.shinyMode === k;
      html +=
        '<button type="button" class="rate-option-btn' + (sel ? " selected" : "") + '" data-mode="' + k + '">' +
        (sel ? "✅ " : "⚪ ") + m.label + "</button>";
    }
    wrap.innerHTML = html;
    var btns = wrap.querySelectorAll(".rate-option-btn");
    for (var b = 0; b < btns.length; b++) {
      btns[b].addEventListener("click", function () {
        var chosen = this.getAttribute("data-mode");
        if (window.SHINY_MODES[chosen]) {
          state.shinyMode = chosen;
          saveState();
          if (state.screen === "title") renderTitleScreen();
          updateTopBar();
          window.SoundFX.shinySparkle();
          openShinySettingsModal();
        }
      });
    }
    document.getElementById("shiny-modal").classList.remove("hidden");
  }

  function closeShinySettingsModal() {
    document.getElementById("shiny-modal").classList.add("hidden");
  }

  var resetConfirmState = { progressArmed: false, allArmed: false };

  function resetLearningProgressOnly() {
    state.presetId = "starter";
    state.subjectUnitIdx = { korean: 0, math: 0, english: 0, hanja: 0 };
    state.creativeDiff = "easy";
    state.subjectTiers = { korean: 2, math: 2, english: 2, creative: 2, hanja: 2 };
    state.unitStatus = {};
    state.knownHanja = [];
    state.attempts = [];
    state.reviewQueue = {};
    state.typeMastery = {};
    state.routineActive = false;
    state.dailyRoutine = {
      date: "",
      altSubject: "english",
      solved: { korean: 0, math: 0, english: 0, hanja: 0, creative: 0 },
      rewarded: false
    };
    ensureTodayRoutine();
    syncTiersFromUnits();
    saveState();
  }

  function showSaveActionFeedback(msg) {
    var box = document.getElementById("save-action-feedback");
    if (!box) return;
    box.textContent = msg;
    box.classList.remove("hidden");
  }

  function syncSaveManageModalUI() {
    var banner = document.getElementById("save-summary-banner");
    if (banner) {
      var doneUnits = Object.keys(state.unitStatus || {}).length;
      banner.innerHTML =
        "📖 도감 등록: <strong>" + getCaughtCount() + " / 1,025종</strong> · " +
        "🎒 현재 보유: <strong>" + getTotalOwnedIndividualsCount() + "마리</strong> · " +
        "🗓️ 출석 도장: <strong>" + state.stamps.length + "개</strong><br/>" +
        "✅ 통과 단원: <strong>" + doneUnits + "개</strong> · " +
        "📝 누적 풀이: <strong>" + state.attempts.length + "문항</strong> · " +
        "🕒 마지막 저장: <strong>" + (state.lastSavedAt || "자동 저장됨") + "</strong>";
    }
    var btnProg = document.getElementById("btn-reset-progress-only");
    if (btnProg) {
      btnProg.classList.toggle("confirm-armed", resetConfirmState.progressArmed);
      btnProg.textContent = resetConfirmState.progressArmed ? "⚠️ 한 번 더 누르면 삭제!" : "🧹 성취도만 삭제";
    }
    var btnAll = document.getElementById("btn-reset-all-everything");
    if (btnAll) {
      btnAll.classList.toggle("confirm-armed", resetConfirmState.allArmed);
      btnAll.textContent = resetConfirmState.allArmed ? "⚠️ 정말 전체 삭제 확인!" : "🗑️ 전체 삭제";
    }
  }

  function openSaveManageModal() {
    window.SoundFX.click();
    resetConfirmState.progressArmed = false;
    resetConfirmState.allArmed = false;
    var fb = document.getElementById("save-action-feedback");
    if (fb) fb.classList.add("hidden");
    syncSaveManageModalUI();
    var m = document.getElementById("save-manage-modal");
    if (m) m.classList.remove("hidden");
  }

  function closeSaveManageModal() {
    resetConfirmState.progressArmed = false;
    resetConfirmState.allArmed = false;
    var m = document.getElementById("save-manage-modal");
    if (m) m.classList.add("hidden");
  }

  function refreshCurrentScreenViews() {
    updateTopBar();
    if (state.screen === "title") renderTitleScreen();
    else if (state.screen === "level") renderLevelScreen();
    else if (state.screen === "progress") renderProgressScreen();
    else if (state.screen === "pokedex") renderPokedexScreen();
    else if (state.screen === "region") renderRegionScreen();
  }

  function initSaveManageEvents() {
    var btnFromLevel = document.getElementById("btn-level-save-manage");
    if (btnFromLevel) btnFromLevel.addEventListener("click", openSaveManageModal);
    var btnFromProg = document.getElementById("btn-progress-save-manage");
    if (btnFromProg) btnFromProg.addEventListener("click", openSaveManageModal);

    var btnClose = document.getElementById("btn-close-save-modal");
    if (btnClose) btnClose.addEventListener("click", closeSaveManageModal);

    var modalEl = document.getElementById("save-manage-modal");
    if (modalEl) {
      modalEl.addEventListener("click", function (e) {
        if (e.target.id === "save-manage-modal") closeSaveManageModal();
      });
    }

    var btnSaveNow = document.getElementById("btn-save-now-device");
    if (btnSaveNow) {
      btnSaveNow.addEventListener("click", function () {
        saveState();
        window.SoundFX.correct();
        syncSaveManageModalUI();
        showSaveActionFeedback("✅ 기기 저장소와 내장 DB 두 곳에 모두 안전하게 저장되었어요! (" + state.lastSavedAt + ")");
      });
    }

    var btnExport = document.getElementById("btn-save-export-file");
    if (btnExport) {
      btnExport.addEventListener("click", function () {
        saveState();
        exportSaveDataAsJson();
        showSaveActionFeedback("📤 백업 파일(.json)을 내려받았어요! 잘 보관해 두세요.");
      });
    }

    var btnImport = document.getElementById("btn-save-import-file");
    var fileInput = document.getElementById("input-import-save-file");
    if (btnImport && fileInput) {
      btnImport.addEventListener("click", function () {
        fileInput.value = "";
        fileInput.click();
      });
      fileInput.addEventListener("change", function () {
        var f = fileInput.files && fileInput.files[0];
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var parsed = JSON.parse(String(reader.result || ""));
            if (!parsed || typeof parsed !== "object") throw new Error("bad json");
            applySavedPayload(parsed);
            saveState();
            window.SoundFX.evolveFanfare();
            syncSaveManageModalUI();
            refreshCurrentScreenViews();
            showSaveActionFeedback("🎉 백업 파일 복원이 완료되었어요! (도감 " + getCaughtCount() + "종 복원)");
          } catch (err) {
            showSaveActionFeedback("⚠️ 올바른 세이브 백업 파일(.json)이 아니에요.");
          }
        };
        reader.readAsText(f, "utf-8");
      });
    }

    var btnResetProg = document.getElementById("btn-reset-progress-only");
    if (btnResetProg) {
      btnResetProg.addEventListener("click", function () {
        resetConfirmState.allArmed = false;
        if (!resetConfirmState.progressArmed) {
          resetConfirmState.progressArmed = true;
          syncSaveManageModalUI();
          showSaveActionFeedback("⚠️ 포켓몬은 남기고 학습 성취도·오답 기록만 초기화할까요? 버튼을 한 번 더 누르면 실행됩니다.");
          return;
        }
        resetConfirmState.progressArmed = false;
        resetLearningProgressOnly();
        window.SoundFX.click();
        syncSaveManageModalUI();
        refreshCurrentScreenViews();
        showSaveActionFeedback("🧹 학습 성취도와 오답 노트가 깔끔하게 초기화되었어요! (잡은 포켓몬은 그대로 보존됨)");
      });
    }

    var btnResetAll = document.getElementById("btn-reset-all-everything");
    if (btnResetAll) {
      btnResetAll.addEventListener("click", function () {
        resetConfirmState.progressArmed = false;
        if (!resetConfirmState.allArmed) {
          resetConfirmState.allArmed = true;
          syncSaveManageModalUI();
          showSaveActionFeedback("⚠️ 도감·보유 포켓몬·성취도를 정말 모두 삭제할까요? 버튼을 한 번 더 누르면 완전히 초기화됩니다.");
          return;
        }
        resetConfirmState.allArmed = false;
        resetSaveData();
        checkAttendanceToday();
        saveState();
        window.SoundFX.click();
        syncSaveManageModalUI();
        refreshCurrentScreenViews();
        showSaveActionFeedback("🗑️ 모든 진행 기록과 도감이 처음 상태로 완전히 초기화되었어요.");
      });
    }

    // Bind new #filter-btn-owned tab in Pokedex!
    var btnOwnedFilter = document.getElementById("filter-btn-owned");
    if (btnOwnedFilter) {
      btnOwnedFilter.addEventListener("click", function () {
        window.SoundFX.click();
        state.pokedexFilter = "owned";
        renderPokedexScreen();
      });
    }

    // Bind 150-Hanja grade tabs & bulk toggle!
    var hTabs = document.querySelectorAll(".hanja-grade-tab");
    for (var ht = 0; ht < hTabs.length; ht++) {
      hTabs[ht].addEventListener("click", function () {
        G.activeHanjaGradeTab = this.getAttribute("data-hgrade") || "all";
        window.SoundFX.click();
        renderKnownHanjaGrid();
      });
    }
    var btnHanjaBulk = document.getElementById("btn-hanja-bulk-toggle");
    if (btnHanjaBulk) {
      btnHanjaBulk.addEventListener("click", function () {
        var allList = window.HANJA_150_LIST || window.HANJA_50_LIST || [];
        var sub = G.activeHanjaGradeTab === "all"
          ? allList
          : allList.filter(function (it) { return it.grade === G.activeHanjaGradeTab; });
        var allSelected = sub.length > 0 && sub.every(function (it) { return state.knownHanja.indexOf(it.ch) !== -1; });
        for (var k = 0; k < sub.length; k++) {
          var ch = sub[k].ch;
          var pos = state.knownHanja.indexOf(ch);
          if (allSelected) {
            if (pos !== -1) state.knownHanja.splice(pos, 1);
          } else {
            if (pos === -1) state.knownHanja.push(ch);
          }
        }
        saveState();
        window.SoundFX.click();
        renderKnownHanjaGrid();
        if (state.screen === "level") renderLevelScreen();
      });
    }
  }

  function exportSaveDataAsJson() {
    try {
      var dataStr = JSON.stringify(buildSerializableState(), null, 2);
      var blob = new Blob([dataStr], { type: "application/json;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "pokemon_quiz_learning_backup_" + getTodayLocalStr() + ".json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    } catch (e) {}
  }

  function promotePendingReviewsToTodayAndOpenField() {
    var today = getTodayLocalStr();
    var keys = Object.keys(state.reviewQueue || {});
    var promoted = 0;
    for (var i = 0; i < keys.length; i++) {
      var entry = state.reviewQueue[keys[i]];
      if (entry && !entry.graduated) {
        entry.dueDate = today;
        promoted += 1;
      }
    }
    if (promoted > 0) {
      saveState();
      showScreen("field");
    }
  }
  // 다른 파일에서 쓰는 이름
  G.appendNextPokedexChunk = appendNextPokedexChunk;
  G.canPokemonEvolveNow = canPokemonEvolveNow;
  G.checkAttendanceToday = checkAttendanceToday;
  G.closeDexModal = closeDexModal;
  G.closeShinySettingsModal = closeShinySettingsModal;
  G.getActiveReviewEntries = getActiveReviewEntries;
  G.getCaughtCount = getCaughtCount;
  G.getGraduatedReviewCount = getGraduatedReviewCount;
  G.getOwnedCount = getOwnedCount;
  G.getShinyCaughtCount = getShinyCaughtCount;
  G.getShinyOwnedCount = getShinyOwnedCount;
  G.initSaveManageEvents = initSaveManageEvents;
  G.isCaught = isCaught;
  G.isShinyCaught = isShinyCaught;
  G.openDexModal = openDexModal;
  G.openSaveManageModal = openSaveManageModal;
  G.openShinySettingsModal = openShinySettingsModal;
  G.populateGenerationSelect = populateGenerationSelect;
  G.promotePendingReviewsToTodayAndOpenField = promotePendingReviewsToTodayAndOpenField;
  G.reconstructReviewQuestion = reconstructReviewQuestion;
  G.refreshCurrentScreenViews = refreshCurrentScreenViews;
  G.renderPokedexScreen = renderPokedexScreen;
  G.renderTypeBadgesHtml = renderTypeBadgesHtml;
  G.resetLearningProgressOnly = resetLearningProgressOnly;
  G.rollIsShiny = rollIsShiny;
  G.updateDexModalContent = updateDexModalContent;
})();
