// 포켓몬 퀴즈 대모험 - 포켓몬 그림 찾기·캐시·대체 그림
(function () {
  var G = window.PokeQuizInternal;
  // 다른 파일에서 만든 값
  var DATA_URI_CACHE = G.DATA_URI_CACHE;
  var POKEAPI_SPRITE_CACHE = G.POKEAPI_SPRITE_CACHE;
  var POKEMON_BY_ID = G.POKEMON_BY_ID;
  var POKESPRITE_SLUGS = G.POKESPRITE_SLUGS;
  var POKE_SPRITE_CACHE_NAME = G.POKE_SPRITE_CACHE_NAME;
  var netState = G.netState;
  // 다른 파일의 함수 부르기
  function markSpriteCachedInMemory() { return G.markSpriteCachedInMemory.apply(this, arguments); }
  function pushUnique() { return G.pushUnique.apply(this, arguments); }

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
  var BLOB_URL_CACHE = {};
  var BLOB_TINT_CACHE = {};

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
  // 다른 파일에서 쓰는 이름
  G.applyPokemonImage = applyPokemonImage;
  G.canUseSpriteCacheStorage = canUseSpriteCacheStorage;
  G.getSpriteUrlBases = getSpriteUrlBases;
  G.initImageProviders = initImageProviders;
  G.lookupCachedPokemonBlobUrl = lookupCachedPokemonBlobUrl;
  G.upgradeFallbackImagesInDom = upgradeFallbackImagesInDom;
})();
