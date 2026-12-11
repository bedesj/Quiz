// 포켓몬 퀴즈 대모험 - 앱 설치, 오프라인 그림 팩
(function () {
  var G = window.PokeQuizInternal;
  // 다른 파일에서 만든 값
  var POKE_SPRITE_CACHE_NAME = G.POKE_SPRITE_CACHE_NAME;
  var netState = G.netState;
  var offlinePackState = G.offlinePackState;
  // 다른 파일의 함수 부르기
  function canUseSpriteCacheStorage() { return G.canUseSpriteCacheStorage.apply(this, arguments); }
  function getSpriteUrlBases() { return G.getSpriteUrlBases.apply(this, arguments); }
  function openRoutineModal() { return G.openRoutineModal.apply(this, arguments); }
  function showScreen() { return G.showScreen.apply(this, arguments); }
  function upgradeFallbackImagesInDom() { return G.upgradeFallbackImagesInDom.apply(this, arguments); }

  function isRunningStandalonePwa() {
    try {
      return !!(
        (window.matchMedia && (window.matchMedia("(display-mode: standalone)").matches || window.matchMedia("(display-mode: fullscreen)").matches)) ||
        window.navigator.standalone === true
      );
    } catch (e) {
      return false;
    }
  }

  function syncPwaInstallButtonUI() {
    var btn = document.getElementById("btn-install-pwa");
    var nativeBtn = document.getElementById("btn-trigger-native-install");
    if (btn) {
      if (isRunningStandalonePwa()) {
        btn.classList.add("hidden");
      } else {
        btn.classList.remove("hidden");
        btn.textContent = G.deferredInstallPrompt ? "📲 앱 바로 설치" : "📲 앱 설치";
      }
    }
    if (nativeBtn) {
      nativeBtn.classList.toggle("hidden", !G.deferredInstallPrompt);
    }
  }

  function openPwaInstallModal() {
    syncPwaInstallButtonUI();
    var m = document.getElementById("pwa-install-modal");
    if (m) m.classList.remove("hidden");
  }

  function closePwaInstallModal() {
    var m = document.getElementById("pwa-install-modal");
    if (m) m.classList.add("hidden");
  }

  function triggerNativePwaInstall() {
    if (!G.deferredInstallPrompt) {
      openPwaInstallModal();
      return;
    }
    var promptEvent = G.deferredInstallPrompt;
    G.deferredInstallPrompt = null;
    try {
      promptEvent.prompt();
      if (promptEvent.userChoice && typeof promptEvent.userChoice.then === "function") {
        promptEvent.userChoice.then(function () {
          syncPwaInstallButtonUI();
          closePwaInstallModal();
        });
      }
    } catch (e) {
      syncPwaInstallButtonUI();
    }
  }

  function recalcOfflinePackCounts() {
    offlinePackState.fastCount = Object.keys(offlinePackState.fastSet).length;
    offlinePackState.hdCount = Object.keys(offlinePackState.hdSet).length;
    offlinePackState.shinyCount = Object.keys(offlinePackState.shinySet).length;
  }

  function markSpriteCachedInMemory(pokeId, tier) {
    var idNum = Number(pokeId);
    if (!(idNum >= 1 && idNum <= 1025)) return;
    if (tier === "hd") {
      offlinePackState.hdSet[idNum] = true;
      offlinePackState.fastSet[idNum] = true;
    } else if (tier === "shiny") {
      offlinePackState.shinySet[idNum] = true;
    } else {
      offlinePackState.fastSet[idNum] = true;
    }
    recalcOfflinePackCounts();
    syncOfflinePackUI();
  }

  function auditOfflineSpriteCache(doneCb) {
    offlinePackState.supported = canUseSpriteCacheStorage();
    if (!offlinePackState.supported) {
      syncOfflinePackUI();
      if (doneCb) doneCb(offlinePackState);
      return;
    }
    window.caches.open(POKE_SPRITE_CACHE_NAME).then(function (cache) {
      return cache.keys();
    }).then(function (requests) {
      var fastMap = {};
      var hdMap = {};
      var shinyMap = {};
      for (var i = 0; i < requests.length; i++) {
        var u = requests[i].url || "";
        var mShinyHome = u.match(/\/other\/home\/shiny\/(\d+)\.png/);
        var mShinyComp = u.match(/\/sprites\/pokemon\/shiny\/(\d+)\.png/);
        var mHome = u.match(/\/other\/(?:home|official-artwork)\/(\d+)\.png/);
        var mComp = u.match(/\/sprites\/pokemon\/(\d+)\.png/);
        var mMockShiny = u.match(/\/mock-sprites\/shiny\/(\d+)\.png/);
        var mMockHome = u.match(/\/mock-sprites\/home\/(\d+)\.png/);
        var mMockFast = u.match(/\/mock-sprites\/fast\/(\d+)\.png/);

        if (mShinyHome || mShinyComp || mMockShiny) {
          var sid = Number((mShinyHome || mShinyComp || mMockShiny)[1]);
          if (sid >= 1 && sid <= 1025) shinyMap[sid] = true;
        } else if (mHome || mMockHome) {
          var hid = Number((mHome || mMockHome)[1]);
          if (hid >= 1 && hid <= 1025) {
            hdMap[hid] = true;
            fastMap[hid] = true;
          }
        } else if (mComp || mMockFast) {
          var cid = Number((mComp || mMockFast)[1]);
          if (cid >= 1 && cid <= 1025) fastMap[cid] = true;
        }
      }
      offlinePackState.fastSet = fastMap;
      offlinePackState.hdSet = hdMap;
      offlinePackState.shinySet = shinyMap;
      offlinePackState.audited = true;
      recalcOfflinePackCounts();
      syncOfflinePackUI();
      if (doneCb) doneCb(offlinePackState);
    }).catch(function () {
      syncOfflinePackUI();
      if (doneCb) doneCb(offlinePackState);
    });
  }

  function syncOfflinePackUI() {
    var total = window.POKEMON_DATA ? window.POKEMON_DATA.length : 1025;
    var isOnline = !(typeof navigator !== "undefined" && navigator.onLine === false) || !!offlinePackState.downloadingTier || netState.jsdelivr === "ok" || netState.rawGitHub === "ok";
    var fCnt = offlinePackState.fastCount;
    var hCnt = offlinePackState.hdCount;
    var sCnt = offlinePackState.shinyCount;

    var pill = document.getElementById("btn-offline-pack");
    if (pill) {
      if (!offlinePackState.supported) {
        pill.textContent = "📦 오프라인 안내";
        pill.classList.remove("done");
      } else if (offlinePackState.downloadingTier) {
        var curCnt = offlinePackState.downloadingTier === "hd" ? hCnt : (offlinePackState.downloadingTier === "shiny" ? sCnt : fCnt);
        var pct = Math.min(100, Math.floor((curCnt / total) * 100));
        pill.textContent = "📥 도감 저장 " + pct + "%";
        pill.classList.remove("done");
      } else if (hCnt >= total) {
        pill.textContent = "📦 3D도감 완료 ✅";
        pill.classList.add("done");
      } else if (fCnt >= total) {
        pill.textContent = "📦 기본도감 완료 ✅";
        pill.classList.add("done");
      } else if (fCnt > 0) {
        pill.textContent = "📦 오프라인 " + Math.floor((fCnt / total) * 100) + "%";
        pill.classList.remove("done");
      } else {
        pill.textContent = "📦 오프라인 도감";
        pill.classList.remove("done");
      }
    }

    var netBadge = document.getElementById("offline-net-badge");
    if (netBadge) {
      netBadge.textContent = isOnline ? "🌐 온라인 연결됨" : "✈️ 오프라인(비행기 모드)";
      netBadge.classList.toggle("online", isOnline);
      netBadge.classList.toggle("offline", !isOnline);
    }

    var fastBar = document.getElementById("offline-fast-bar");
    var hdBar = document.getElementById("offline-hd-bar");
    var shinyBar = document.getElementById("offline-shiny-bar");
    if (fastBar) fastBar.style.width = Math.min(100, (fCnt / total) * 100).toFixed(1) + "%";
    if (hdBar) hdBar.style.width = Math.min(100, (hCnt / total) * 100).toFixed(1) + "%";
    if (shinyBar) shinyBar.style.width = Math.min(100, (sCnt / total) * 100).toFixed(1) + "%";

    var fastSt = document.getElementById("offline-fast-status");
    var hdSt = document.getElementById("offline-hd-status");
    var shinySt = document.getElementById("offline-shiny-status");
    if (fastSt) {
      fastSt.textContent = !offlinePackState.supported
        ? "웹 주소(HTTPS · GitHub Pages)에서 열면 기기에 영구 저장할 수 있어요."
        : (fCnt >= total
          ? "✅ 전국도감 1,025마리 기본 실물 이미지 저장 완료! (비행기 모드 즉시 사용 가능)"
          : (offlinePackState.downloadingTier === "fast"
            ? "⚡ 기본 실물 도감 자동 내려받는 중... (" + fCnt + " / " + total + "마리)"
            : "저장됨: " + fCnt + " / " + total + "마리"));
    }
    if (hdSt) {
      hdSt.textContent = hCnt >= total
        ? "✅ 전국도감 1,025마리 고화질 HOME 3D 일러스트 저장 완료!"
        : (offlinePackState.downloadingTier === "hd"
          ? "📥 고화질 HOME 3D 일러스트 내려받는 중... (" + hCnt + " / " + total + "마리)"
          : "저장됨: " + hCnt + " / " + total + "마리 (남은 " + (total - hCnt) + "마리)");
    }
    if (shinySt) {
      shinySt.textContent = sCnt >= total
        ? "✅ 색이 다른(이로치) 1,025마리 고화질 일러스트 저장 완료!"
        : (offlinePackState.downloadingTier === "shiny"
          ? "✨ 이로치 고화질 일러스트 내려받는 중... (" + sCnt + " / " + total + "마리)"
          : "저장됨: " + sCnt + " / " + total + "마리");
    }

    var btnFast = document.getElementById("btn-download-fast-pack");
    var btnHd = document.getElementById("btn-download-hd-pack");
    var btnShiny = document.getElementById("btn-download-shiny-pack");
    var btnPause = document.getElementById("btn-pause-offline-dl");
    var busy = !!offlinePackState.downloadingTier;

    if (btnFast) {
      btnFast.disabled = !offlinePackState.supported || busy || fCnt >= total;
      btnFast.textContent = fCnt >= total ? "✅ 완료" : (offlinePackState.downloadingTier === "fast" ? "저장 중..." : "⚡ 지금 저장");
    }
    if (btnHd) {
      btnHd.disabled = !offlinePackState.supported || busy || hCnt >= total;
      btnHd.textContent = hCnt >= total ? "✅ 완료" : (offlinePackState.downloadingTier === "hd" ? "저장 중..." : "📥 고화질 전체 저장");
    }
    if (btnShiny) {
      btnShiny.disabled = !offlinePackState.supported || busy || sCnt >= total;
      btnShiny.textContent = sCnt >= total ? "✅ 완료" : (offlinePackState.downloadingTier === "shiny" ? "저장 중..." : "✨ 이로치 저장");
    }
    if (btnPause) {
      btnPause.classList.toggle("hidden", !busy);
    }
  }

  function requestPersistentStorageQuietly() {
    try {
      if (navigator.storage && typeof navigator.storage.persist === "function") {
        navigator.storage.persist().catch(function () {});
      }
    } catch (e) {}
  }

  function downloadOfflineSpritePack(tier) {
    var targetTier = tier || "fast";
    if (!canUseSpriteCacheStorage()) return Promise.resolve(offlinePackState);

    if (offlinePackState.downloadingTier) {
      return Promise.resolve(offlinePackState);
    }

    requestPersistentStorageQuietly();
    offlinePackState.downloadingTier = targetTier;
    offlinePackState.cancelRequested = false;
    syncOfflinePackUI();

    var b = getSpriteUrlBases();
    var allList = window.POKEMON_DATA || [];
    var missingIds = [];
    for (var i = 0; i < allList.length; i++) {
      var pid = allList[i].id;
      if (targetTier === "hd" && !offlinePackState.hdSet[pid]) missingIds.push(pid);
      else if (targetTier === "shiny" && !offlinePackState.shinySet[pid]) missingIds.push(pid);
      else if (targetTier === "fast" && !offlinePackState.fastSet[pid]) missingIds.push(pid);
    }

    if (missingIds.length === 0) {
      offlinePackState.downloadingTier = "";
      syncOfflinePackUI();
      return Promise.resolve(offlinePackState);
    }

    var concurrency = targetTier === "fast" ? 12 : 14;
    var cursor = 0;
    var consecutiveErrors = 0;

    return window.caches.open(POKE_SPRITE_CACHE_NAME).then(function (cache) {
      function fetchOneSprite(pokeId) {
        var primaryUrl = targetTier === "hd"
          ? (b.home + pokeId + ".png")
          : (targetTier === "shiny" ? (b.home + "shiny/" + pokeId + ".png") : (b.compact + pokeId + ".png"));
        var backupUrl = targetTier === "hd"
          ? (b.rawHome + pokeId + ".png")
          : (targetTier === "shiny" ? (b.rawHome + "shiny/" + pokeId + ".png") : (b.home + pokeId + ".png"));

        var req1 = new Request(primaryUrl, { mode: "cors", credentials: "omit" });
        return window.fetch(req1).then(function (res) {
          if (!res || res.status !== 200) throw new Error("primary miss");
          consecutiveErrors = 0;
          return cache.put(primaryUrl, res).then(function () {
            if (targetTier === "hd") {
              offlinePackState.hdSet[pokeId] = true;
              offlinePackState.fastSet[pokeId] = true;
            } else if (targetTier === "shiny") {
              offlinePackState.shinySet[pokeId] = true;
            } else {
              offlinePackState.fastSet[pokeId] = true;
            }
          });
        }).catch(function () {
          var req2 = new Request(backupUrl, { mode: "cors", credentials: "omit" });
          return window.fetch(req2).then(function (res2) {
            if (res2 && res2.status === 200) {
              consecutiveErrors = 0;
              return cache.put(backupUrl, res2).then(function () {
                if (targetTier === "hd") {
                  offlinePackState.hdSet[pokeId] = true;
                  offlinePackState.fastSet[pokeId] = true;
                } else if (targetTier === "shiny") {
                  offlinePackState.shinySet[pokeId] = true;
                } else {
                  offlinePackState.fastSet[pokeId] = true;
                }
              });
            }
            consecutiveErrors += 1;
          }).catch(function () { consecutiveErrors += 1; });
        });
      }

      function workerLoop() {
        if (offlinePackState.cancelRequested) return Promise.resolve();
        if (consecutiveErrors >= 24) return Promise.resolve();
        if (cursor >= missingIds.length) return Promise.resolve();
        var nextId = missingIds[cursor++];
        return fetchOneSprite(nextId).then(function () {
          if (cursor % 10 === 0 || cursor === missingIds.length) {
            recalcOfflinePackCounts();
            syncOfflinePackUI();
            upgradeFallbackImagesInDom();
          }
          return workerLoop();
        });
      }

      var workers = [];
      var wCount = Math.min(concurrency, missingIds.length);
      for (var w = 0; w < wCount; w++) {
        workers.push(workerLoop());
      }
      return Promise.all(workers);
    }).then(function () {
      offlinePackState.downloadingTier = "";
      recalcOfflinePackCounts();
      syncOfflinePackUI();
      upgradeFallbackImagesInDom();
      return offlinePackState;
    }).catch(function () {
      offlinePackState.downloadingTier = "";
      recalcOfflinePackCounts();
      syncOfflinePackUI();
      return offlinePackState;
    });
  }

  function openOfflinePackModal() {
    auditOfflineSpriteCache(function () {
      syncOfflinePackUI();
    });
    var m = document.getElementById("offline-pack-modal");
    if (m) m.classList.remove("hidden");
  }

  function closeOfflinePackModal() {
    var m = document.getElementById("offline-pack-modal");
    if (m) m.classList.add("hidden");
  }

  function initOfflineSpriteSystem() {
    offlinePackState.supported = canUseSpriteCacheStorage();
    syncOfflinePackUI();

    var btnOpen = document.getElementById("btn-offline-pack");
    if (btnOpen) btnOpen.addEventListener("click", openOfflinePackModal);

    var btnFromPwa = document.getElementById("btn-open-offline-from-pwa");
    if (btnFromPwa) {
      btnFromPwa.addEventListener("click", function () {
        closePwaInstallModal();
        openOfflinePackModal();
      });
    }

    var btnClose = document.getElementById("btn-close-offline-modal");
    if (btnClose) btnClose.addEventListener("click", closeOfflinePackModal);

    var btnFast = document.getElementById("btn-download-fast-pack");
    if (btnFast) {
      btnFast.addEventListener("click", function () {
        downloadOfflineSpritePack("fast");
      });
    }

    var btnHd = document.getElementById("btn-download-hd-pack");
    if (btnHd) {
      btnHd.addEventListener("click", function () {
        downloadOfflineSpritePack("hd");
      });
    }

    var btnShiny = document.getElementById("btn-download-shiny-pack");
    if (btnShiny) {
      btnShiny.addEventListener("click", function () {
        downloadOfflineSpritePack("shiny");
      });
    }

    var btnPause = document.getElementById("btn-pause-offline-dl");
    if (btnPause) {
      btnPause.addEventListener("click", function () {
        offlinePackState.cancelRequested = true;
      });
    }

    window.addEventListener("online", function () {
      netState.jsdelivr = "unknown";
      netState.rawGitHub = "unknown";
      netState.pokeApi = "unknown";
      netState.consecutiveTotalFailures = 0;
      G.fetchBridgeFailures = 0;
      syncOfflinePackUI();
      upgradeFallbackImagesInDom();
      if (offlinePackState.supported && offlinePackState.fastCount < 1025 && !offlinePackState.downloadingTier) {
        downloadOfflineSpritePack("fast");
      }
    });

    window.addEventListener("offline", function () {
      syncOfflinePackUI();
    });

    // 앱 시작 1.2초 후 캐시 현황 점검 → 온라인(Wi-Fi)이고 기본 1,025마리가 아직 다 없으면 자동으로 백그라운드 저장 시작!
    if (offlinePackState.supported && window.POKE_DISABLE_AUTO_PRELOAD !== true) {
      setTimeout(function () {
        auditOfflineSpriteCache(function (st) {
          if (st.fastCount < 1025 && !st.downloadingTier) {
            downloadOfflineSpritePack("fast");
          }
        });
      }, 350);
    }
  }

  function initPwaSupport() {
    syncPwaInstallButtonUI();

    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      G.deferredInstallPrompt = e;
      syncPwaInstallButtonUI();
    });

    window.addEventListener("appinstalled", function () {
      G.deferredInstallPrompt = null;
      syncPwaInstallButtonUI();
      closePwaInstallModal();
    });

    // HTTPS 또는 localhost(127.0.0.1)에서 열렸을 때만 sw.js 오프라인 서비스 워커 자동 등록
    // (로컬 더블클릭 file:// 이나 Canvas srcdoc/blob 미리보기에서는 에러 없이 안전 우회)
    try {
      var proto = window.location.protocol;
      var host = window.location.hostname;
      var hasManifestLink = !!document.querySelector('link[rel="manifest"]');
      var canRegisterSw = (
        "serviceWorker" in navigator &&
        hasManifestLink &&
        (proto === "https:" || host === "localhost" || /^127(?:\.\d+){3}$/.test(host))
      );
      if (canRegisterSw) {
        G.swRegistrationState = "registering";
        navigator.serviceWorker.register("./sw.js").then(function () {
          G.swRegistrationState = "registered";
        }).catch(function () {
          G.swRegistrationState = "skipped";
        });
      } else {
        G.swRegistrationState = "skipped";
      }
    } catch (e) {
      G.swRegistrationState = "skipped";
    }
  }

  function handleLaunchShortcutAction() {
    try {
      var params = new window.URLSearchParams(window.location.search || "");
      var act = params.get("action");
      if (act === "start") {
        showScreen("region");
        return true;
      }
      if (act === "routine") {
        showScreen("title");
        openRoutineModal();
        return true;
      }
      if (act === "pokedex") {
        showScreen("pokedex");
        return true;
      }
    } catch (e) {}
    return false;
  }

  function attachHorizontalDragSlider(el) {
    if (!el || el.dataset.sliderBound === "1") return;
    el.dataset.sliderBound = "1";
    var isDown = false;
    var startX = 0;
    var origScroll = 0;
    var dragged = false;

    el.addEventListener("mousedown", function (e) {
      isDown = true;
      dragged = false;
      startX = e.pageX - el.offsetLeft;
      origScroll = el.scrollLeft;
    });
    window.addEventListener("mouseup", function () {
      isDown = false;
    });
    el.addEventListener("mousemove", function (e) {
      if (!isDown) return;
      var x = e.pageX - el.offsetLeft;
      var walk = x - startX;
      if (Math.abs(walk) > 5) {
        dragged = true;
        e.preventDefault();
        el.scrollLeft = origScroll - walk;
      }
    });
    el.addEventListener("click", function (e) {
      if (dragged) {
        e.stopPropagation();
        e.preventDefault();
        dragged = false;
      }
    }, true);
    el.addEventListener("wheel", function (e) {
      if (el.scrollWidth > el.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        el.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    }, { passive: false });
  }
  // 다른 파일에서 쓰는 이름
  G.attachHorizontalDragSlider = attachHorizontalDragSlider;
  G.auditOfflineSpriteCache = auditOfflineSpriteCache;
  G.closeOfflinePackModal = closeOfflinePackModal;
  G.closePwaInstallModal = closePwaInstallModal;
  G.downloadOfflineSpritePack = downloadOfflineSpritePack;
  G.handleLaunchShortcutAction = handleLaunchShortcutAction;
  G.initOfflineSpriteSystem = initOfflineSpriteSystem;
  G.initPwaSupport = initPwaSupport;
  G.isRunningStandalonePwa = isRunningStandalonePwa;
  G.markSpriteCachedInMemory = markSpriteCachedInMemory;
  G.openOfflinePackModal = openOfflinePackModal;
  G.openPwaInstallModal = openPwaInstallModal;
  G.triggerNativePwaInstall = triggerNativePwaInstall;
})();
