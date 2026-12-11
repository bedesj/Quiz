// 포켓몬 퀴즈 대모험 - 배틀 파트너, 메가진화 같은 특수 폼
(function () {
  var G = window.PokeQuizInternal;
  // 다른 파일에서 만든 값
  var POKEMON_BY_ID = G.POKEMON_BY_ID;
  var battle = G.battle;
  var modalState = G.modalState;
  var state = G.state;
  // 다른 파일의 함수 부르기
  function applyPokemonImage() { return G.applyPokemonImage.apply(this, arguments); }
  function canUseSpriteCacheStorage() { return G.canUseSpriteCacheStorage.apply(this, arguments); }
  function getOwnedCount() { return G.getOwnedCount.apply(this, arguments); }
  function getShinyOwnedCount() { return G.getShinyOwnedCount.apply(this, arguments); }
  function getSpriteUrlBases() { return G.getSpriteUrlBases.apply(this, arguments); }
  function lookupCachedPokemonBlobUrl() { return G.lookupCachedPokemonBlobUrl.apply(this, arguments); }
  function padDexNum() { return G.padDexNum.apply(this, arguments); }
  function renderPokedexScreen() { return G.renderPokedexScreen.apply(this, arguments); }
  function renderTypeBadgesHtml() { return G.renderTypeBadgesHtml.apply(this, arguments); }
  function saveState() { return G.saveState.apply(this, arguments); }
  function updateDexModalContent() { return G.updateDexModalContent.apply(this, arguments); }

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
  // 다른 파일에서 쓰는 이름
  G.activateSpecialForm = activateSpecialForm;
  G.applySpecialFormImage = applySpecialFormImage;
  G.deactivateSpecialForm = deactivateSpecialForm;
  G.ensureSpecialFormsState = ensureSpecialFormsState;
  G.formatRemainingTimeShort = formatRemainingTimeShort;
  G.getActiveSpecialFormForBase = getActiveSpecialFormForBase;
  G.getPartnerPokemon = getPartnerPokemon;
  G.getSpecialFormDisplayMeta = getSpecialFormDisplayMeta;
  G.getSpecialFormRemainingMs = getSpecialFormRemainingMs;
  G.isPartnerSelectable = isPartnerSelectable;
  G.openPartnerSelectModal = openPartnerSelectModal;
  G.pruneExpiredSpecialForms = pruneExpiredSpecialForms;
  G.renderPartnerInBattle = renderPartnerInBattle;
  G.setPartnerPokemon = setPartnerPokemon;
  G.startSpecialFormCountdownLoop = startSpecialFormCountdownLoop;
  G.updatePartnerButtonsUI = updatePartnerButtonsUI;
})();
