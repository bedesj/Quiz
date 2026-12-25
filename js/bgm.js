// 배경 음악: 화면과 지역에 맞는 곡(audio/bgm/*.mp3)을 Web Audio로 반복한다.
// - 타이틀·레벨·진행·지역 선택 화면: title / 필드: field_<지역> / 배틀: battle_<지역> / 도감: 지금 곡 유지
// - 곡 끝과 처음을 XFADE초 겹쳐 이어서, 반복할 때 끊기는 소리가 나지 않게 한다.
// - 문제를 읽어 주는 음성이 나오는 동안에는 음량을 낮춘다.
// - 소리 끄기(SoundFX.setEnabled(false))와 앱이 뒤로 갔을 때는 멈춘다.
(function () {
  var VOLUME = 0.35;      // 평소 음량(효과음·음성보다 작게)
  var DUCK_VOLUME = 0.1;  // 음성이 나오는 동안 음량
  var XFADE = 1.0;        // 반복 이음새에서 겹치는 시간(초)
  var SWITCH_FADE = 0.6;  // 곡을 바꿀 때 줄이고 키우는 시간(초)
  var MAX_BUFFERS = 2;    // 풀어 둔 곡을 몇 개까지 메모리에 둘지(곡 하나가 약 25MB)
  var REGIONS = { forest: true, city: true, desert: true, sea: true };

  var buffers = {};       // 이름 -> { buffer, start, end }
  var bufferOrder = [];
  var loading = {};
  var master = null;
  var current = null;     // { name, gain, sources, timer }
  var wanted = null;      // 지금 화면에 맞는 곡 이름
  var duckTimer = null;

  function getCtx() {
    if (!window.SoundFX || !window.SoundFX.isEnabled() || !window.SoundFX.getContext) return null;
    return window.SoundFX.getContext();
  }

  function getMaster(c) {
    if (!master) {
      master = c.createGain();
      master.gain.value = VOLUME;
      master.connect(c.destination);
    }
    return master;
  }

  function trackFor(screen, region) {
    var r = REGIONS[region] ? region : "forest";
    if (screen === "field") return "field_" + r;
    if (screen === "battle") return "battle_" + r;
    if (screen === "pokedex") return wanted || "title";
    return "title";
  }

  // mp3 앞뒤의 거의 무음인 부분(인코더가 붙이는 여백 포함)을 빼고 반복 구간을 정한다.
  function findSoundRange(buffer) {
    var limit = 0.001;
    var first = buffer.length, last = 0;
    for (var ch = 0; ch < buffer.numberOfChannels; ch++) {
      var d = buffer.getChannelData(ch);
      var i = 0;
      while (i < d.length && Math.abs(d[i]) < limit) i++;
      if (i < first) first = i;
      var j = d.length - 1;
      while (j > 0 && Math.abs(d[j]) < limit) j--;
      if (j > last) last = j;
    }
    if (last <= first) return { start: 0, end: buffer.duration };
    return { start: first / buffer.sampleRate, end: (last + 1) / buffer.sampleRate };
  }

  function remember(name, entry) {
    buffers[name] = entry;
    bufferOrder.push(name);
    // 오래된 곡부터 메모리에서 뺀다. 지금 나오는 곡은 남긴다.
    for (var i = 0; i < bufferOrder.length && bufferOrder.length > MAX_BUFFERS; ) {
      var old = bufferOrder[i];
      if ((current && current.name === old) || old === name) { i++; continue; }
      bufferOrder.splice(i, 1);
      delete buffers[old];
    }
  }

  function load(c, name, done) {
    if (buffers[name]) { done(buffers[name]); return; }
    if (loading[name]) { loading[name].push(done); return; }
    loading[name] = [done];
    function finish(entry) {
      var cbs = loading[name] || [];
      delete loading[name];
      if (entry) remember(name, entry);
      for (var i = 0; i < cbs.length; i++) cbs[i](entry);
    }
    if (typeof window.fetch !== "function") { finish(null); return; }
    window.fetch("audio/bgm/" + name + ".mp3").then(function (res) {
      if (!res.ok) throw new Error("bgm " + res.status);
      return res.arrayBuffer();
    }).then(function (data) {
      c.decodeAudioData(data, function (buffer) {
        var range = findSoundRange(buffer);
        finish({ buffer: buffer, start: range.start, end: range.end });
      }, function () { finish(null); });
    }).catch(function () { finish(null); });
  }

  function stopCurrent(fade) {
    if (!current) return;
    var track = current;
    current = null;
    clearTimeout(track.timer);
    var c = getCtx();
    var now = c ? c.currentTime : 0;
    try {
      track.gain.gain.cancelScheduledValues(now);
      track.gain.gain.setValueAtTime(track.gain.gain.value, now);
      track.gain.gain.linearRampToValueAtTime(0, now + fade);
    } catch (e) {}
    setTimeout(function () {
      for (var i = 0; i < track.sources.length; i++) {
        try { track.sources[i].stop(); } catch (e) {}
      }
      try { track.gain.disconnect(); } catch (e) {}
    }, fade * 1000 + 50);
  }

  function scheduleSegment(c, track, entry, when) {
    var len = entry.end - entry.start;
    var fade = Math.min(XFADE, len / 4);
    var src = c.createBufferSource();
    src.buffer = entry.buffer;
    var g = c.createGain();
    src.connect(g);
    g.connect(track.gain);
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(1, when + fade);
    g.gain.setValueAtTime(1, when + len - fade);
    g.gain.linearRampToValueAtTime(0, when + len);
    src.start(when, entry.start, len);
    track.sources.push(src);
    if (track.sources.length > 3) track.sources.shift();
    var next = when + len - fade;
    var waitMs = Math.max(0, (next - c.currentTime - 2) * 1000);
    track.timer = setTimeout(function () {
      if (current !== track) return;
      var cc = getCtx();
      if (!cc) return;
      // 앱이 멈춰 있다가 돌아와 시간이 지나 버렸으면 지금부터 다시 잇는다
      scheduleSegment(cc, track, entry, Math.max(next, cc.currentTime + 0.05));
    }, waitMs);
  }

  function startTrack(c, name, entry) {
    stopCurrent(SWITCH_FADE);
    var track = { name: name, gain: c.createGain(), sources: [], timer: null };
    track.gain.connect(getMaster(c));
    var now = c.currentTime;
    track.gain.gain.setValueAtTime(0, now);
    track.gain.gain.linearRampToValueAtTime(1, now + SWITCH_FADE);
    current = track;
    scheduleSegment(c, track, entry, now + 0.05);
    startDuckWatch();
  }

  function startDuckWatch() {
    if (duckTimer) return;
    duckTimer = setInterval(function () {
      if (!current || !master) { clearInterval(duckTimer); duckTimer = null; return; }
      var c = getCtx();
      if (!c) return;
      var speaking = !!(window.speechSynthesis && window.speechSynthesis.speaking);
      try { master.gain.setTargetAtTime(speaking ? DUCK_VOLUME : VOLUME, c.currentTime, 0.15); } catch (e) {}
    }, 300);
  }

  function refresh() {
    var c = getCtx();
    if (!c || !wanted || document.hidden) { stopCurrent(0.2); return; }
    if (current && current.name === wanted) return;
    var name = wanted;
    load(c, name, function (entry) {
      if (!entry || wanted !== name) return;
      var cc = getCtx();
      if (!cc || document.hidden) return;
      if (current && current.name === name) return;
      startTrack(cc, name, entry);
    });
  }

  document.addEventListener("visibilitychange", refresh);

  window.PokeBGM = {
    setScene: function (screen, region) {
      wanted = trackFor(screen, region);
      refresh();
    },
    refresh: refresh,
    currentName: function () { return current ? current.name : null; }
  };
})();
