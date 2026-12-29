/* Festive mode — evening Christmas market, matte glass and the real recording.
   State: localStorage "festive_mode" ("1" default; "0" = off),
          localStorage "festive_snow_level" (10..100, default 60, <=45 on phones).
   The background, pine and ornaments are local files in assets/festive/.
   "Spirit of the Season" plays from the local MP3 and starts only on a click. */
(function () {
  'use strict';

  var STORAGE_KEY = 'festive_mode';
  var SNOW_KEY = 'festive_snow_level';
  var SNOW_VERSION_KEY = 'festive_snow_version';
  var SNOW_VERSION = '2';
  var SNOW_MIN = 10;
  var SNOW_MAX = 100;
  var SNOW_MOBILE_MAX = 45;
  var SNOW_DEFAULT = 60;
  var SNOW_COUNT = SNOW_DEFAULT;
  var MUSIC_FILE = 'spirit-of-the-season.mp3';
  var MUSIC_VOLUME = 0.55;
  var PHOTO_PAGE = 'https://commons.wikimedia.org/wiki/File:2025_Krak%C3%B3w_jarmark_bo%C5%BConarodzeniowy_13.jpg';

  var FLAKE_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false">' +
      '<path d="M12 1.5v21M2.9 6.75l18.2 10.5M2.9 17.25l18.2-10.5"/>' +
      '<path d="M12 5.1 9.6 3M12 5.1l2.4-2.1M12 18.9l-2.4 2.1M12 18.9l2.4 2.1M5.8 8.4 5.2 5.4M5.8 8.4 3.1 7.9M18.2 15.6l.6 3M18.2 15.6l2.7.5M5.8 15.6l-2.7.5M5.8 15.6l-.6 3M18.2 8.4l.6-3M18.2 8.4l2.7-.5"/>' +
    '</svg>';

  var I18N = {
    ru: {
      panelTitle: 'Новогоднее настроение',
      panelLabel: 'Настройки новогоднего режима',
      collapse: 'Свернуть',
      openSettings: 'Настройки снега и мелодии',
      snowLabel: '❄️ Снег',
      snowAria: 'Количество снежинок',
      musicOff: '🔇 Мелодия',
      musicOn: '🎵 Играет',
      musicAriaOff: 'Включить мелодию «Spirit of the Season»',
      musicAriaOn: 'Выключить мелодию «Spirit of the Season»',
      musicTitle: 'Spirit of the Season',
      musicMeta: 'Spirit of the Season · Alan Silvestri · The Polar Express',
      photoCredit: 'Фото: Zala · CC BY-SA 4.0',
      turnOff: 'Выключить новогодний режим'
    },
    en: {
      panelTitle: 'Holiday mood',
      panelLabel: 'Holiday mode settings',
      collapse: 'Collapse',
      openSettings: 'Snow and melody settings',
      snowLabel: '❄️ Snow',
      snowAria: 'Number of snowflakes',
      musicOff: '🔇 Music',
      musicOn: '🎵 Playing',
      musicAriaOff: 'Play “Spirit of the Season”',
      musicAriaOn: 'Stop “Spirit of the Season”',
      musicTitle: 'Spirit of the Season',
      musicMeta: 'Spirit of the Season · Alan Silvestri · The Polar Express',
      photoCredit: 'Photo: Zala · CC BY-SA 4.0',
      turnOff: 'Turn off holiday mode'
    },
    pl: {
      panelTitle: 'Świąteczny nastrój',
      panelLabel: 'Ustawienia trybu świątecznego',
      collapse: 'Zwiń',
      openSettings: 'Ustawienia śniegu i muzyki',
      snowLabel: '❄️ Śnieg',
      snowAria: 'Liczba płatków śniegu',
      musicOff: '🔇 Muzyka',
      musicOn: '🎵 Gra',
      musicAriaOff: 'Włącz „Spirit of the Season”',
      musicAriaOn: 'Zatrzymaj „Spirit of the Season”',
      musicTitle: 'Spirit of the Season',
      musicMeta: 'Spirit of the Season · Alan Silvestri · The Polar Express',
      photoCredit: 'Zdjęcie: Zala · CC BY-SA 4.0',
      turnOff: 'Wyłącz tryb świąteczny'
    },
    de: {
      panelTitle: 'Festliche Stimmung',
      panelLabel: 'Einstellungen für den festlichen Modus',
      collapse: 'Einklappen',
      openSettings: 'Einstellungen für Schnee und Musik',
      snowLabel: '❄️ Schnee',
      snowAria: 'Anzahl der Schneeflocken',
      musicOff: '🔇 Musik',
      musicOn: '🎵 Läuft',
      musicAriaOff: '„Spirit of the Season“ abspielen',
      musicAriaOn: '„Spirit of the Season“ stoppen',
      musicTitle: 'Spirit of the Season',
      musicMeta: 'Spirit of the Season · Alan Silvestri · The Polar Express',
      photoCredit: 'Foto: Zala · CC BY-SA 4.0',
      turnOff: 'Festlichen Modus ausschalten'
    }
  };

  /* Fourteen soft warm glows; they sit over the photograph and under the glass. */
  var GLOWS = [
    { x: 8, y: 63, size: 160, dur: 9.4, delay: -2.1, opacity: 0.46 },
    { x: 18, y: 51, size: 108, dur: 8.2, delay: -5.0, opacity: 0.38 },
    { x: 29, y: 75, size: 148, dur: 11.2, delay: -7.3, opacity: 0.42 },
    { x: 39, y: 61, size: 94, dur: 7.6, delay: -1.5, opacity: 0.36 },
    { x: 50, y: 79, size: 168, dur: 12.4, delay: -4.2, opacity: 0.42 },
    { x: 61, y: 57, size: 102, dur: 8.8, delay: -6.0, opacity: 0.34 },
    { x: 72, y: 69, size: 176, dur: 11.8, delay: -3.3, opacity: 0.44 },
    { x: 84, y: 59, size: 132, dur: 9.0, delay: -0.8, opacity: 0.40 },
    { x: 93, y: 72, size: 150, dur: 10.4, delay: -5.5, opacity: 0.42 },
    { x: 13, y: 86, size: 126, dur: 9.8, delay: -6.4, opacity: 0.36 },
    { x: 31, y: 91, size: 152, dur: 12.0, delay: -2.7, opacity: 0.34 },
    { x: 69, y: 90, size: 162, dur: 10.8, delay: -8.1, opacity: 0.38 },
    { x: 87, y: 84, size: 120, dur: 8.6, delay: -3.9, opacity: 0.36 },
    { x: 5, y: 35, size: 88, dur: 7.9, delay: -4.7, opacity: 0.30 }
  ];

  var AUDIO = {
    el: null
  };

  var state = true;
  var panelOpen = false;
  var musicPlaying = false;
  var snowLevel = SNOW_DEFAULT;
  var snowRenderedCount = 0;
  var snowRenderedMobile = null;

  function f(value) {
    return Number(value).toFixed(2);
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function seededRandom(seed) {
    var current = seed >>> 0;
    return function () {
      current = (current * 1664525 + 1013904223) >>> 0;
      return current / 4294967296;
    };
  }

  function parseStoredState(raw) {
    if (raw === null || raw === undefined) return true;
    var value = String(raw).toLowerCase();
    return !(value === '0' || value === 'false' || value === 'off');
  }

  function readState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === null || raw === undefined) {
        try { window.localStorage.setItem(STORAGE_KEY, '1'); } catch (ignore) {}
        return true;
      }
      return parseStoredState(raw);
    } catch (error) {
      return true;
    }
  }

  function applyRootState(isOn) {
    var root = document.documentElement;
    if (isOn) {
      root.classList.add('festive-on');
      root.classList.remove('festive-off');
    } else {
      root.classList.remove('festive-on');
      root.classList.add('festive-off');
    }
  }

  function getLocale() {
    var lang = (document.documentElement.lang || 'ru').toLowerCase().slice(0, 2);
    return I18N[lang] ? lang : 'ru';
  }

  function getTranslations() {
    return I18N[getLocale()];
  }

  /* ---------- A. the living backdrop and the side compositions ---------- */
  function buildTwinkleMarkup() {
    var out = '';
    for (var i = 0; i < GLOWS.length; i++) {
      var glow = GLOWS[i];
      out +=
        '<span class="festive-bg__glow-item" style="--x:' + f(glow.x) + '%;--y:' + f(glow.y) + '%;--size:' + f(glow.size) +
        'px;--dur:' + f(glow.dur) + 's;--delay:' + f(glow.delay) + 's;--opacity:' + f(glow.opacity) + '"></span>';
    }
    return out;
  }

  /* Snow-covered Christmas trees for the side fields: layered real pine
     boughs, a dark needle core, snow clumps, warm lights, baubles and a star. */
  function buildSpruceMarkup() {
    var rand = seededRandom(0x5C0F);
    var tiers = [
      { top: 3, w: 16, rot: -1.4 },
      { top: 10, w: 23, rot: 1.1 },
      { top: 18, w: 30, rot: -1.0 },
      { top: 27, w: 38, rot: 1.3 },
      { top: 37, w: 47, rot: -1.1 },
      { top: 48, w: 57, rot: 1.0 },
      { top: 60, w: 67, rot: -0.9 },
      { top: 73, w: 78, rot: 0.8 },
      { top: 84, w: 88, rot: -0.7 }
    ];
    var out =
      '<div class="festive-spruce">' +
        '<div class="festive-spruce__glow"></div>' +
        '<div class="festive-spruce__core"></div>' +
        '<div class="festive-spruce__trunk"></div>';
    for (var i = 0; i < tiers.length; i++) {
      var tier = tiers[i];
      out +=
        '<div class="festive-spruce__tier" style="--top:' + f(tier.top) + '%;--w:' + f(tier.w) + '%;--rot:' + f(tier.rot) + 'deg">' +
          '<span class="festive-spruce__bough festive-spruce__bough--left"></span>' +
          '<span class="festive-spruce__bough festive-spruce__bough--right"></span>' +
        '</div>';
    }

    var snow = [];
    for (var s = 0; s < tiers.length; s++) {
      var cap = tiers[s].w * 0.56;
      var capY = tiers[s].top + 2.2 + rand() * 1.8;
      var capA = 0.78 + rand() * 0.16;
      snow.push(
        'radial-gradient(ellipse ' + f(cap) + '% ' + f(1.8 + rand() * 0.8) + '% at 50% ' + f(capY) + '%,' +
        'rgba(255,255,255,' + f(capA) + ') 0%,' +
        'rgba(230,243,255,' + f(capA * 0.62) + ') 40%,' +
        'rgba(230,243,255,0) 74%)'
      );
      for (var k = 0; k < 5; k++) {
        var sx = k === 0 ? 42 + rand() * 16 : 8 + rand() * 84;
        var sy = tiers[s].top + 1 + rand() * 6.5;
        var rx = 2.0 + rand() * 6.5;
        var ry = 0.8 + rand() * 1.6;
        var sa = 0.72 + rand() * 0.26;
        snow.push(
          'radial-gradient(ellipse ' + f(rx) + '% ' + f(ry) + '% at ' + f(sx) + '% ' + f(sy) + '%,' +
          'rgba(255,255,255,' + f(sa) + ') 0%,' +
          'rgba(230,243,255,' + f(sa * 0.68) + ') 42%,' +
          'rgba(230,243,255,0) 72%)'
        );
      }
    }
    for (var d = 0; d < 22; d++) {
      var dx = rand() * 100;
      var dy = rand() * 100;
      var dr = 0.55 + rand() * 0.9;
      var da = 0.55 + rand() * 0.35;
      snow.push(
        'radial-gradient(ellipse ' + f(dr) + '% ' + f(dr) + '% at ' + f(dx) + '% ' + f(dy) + '%,' +
        'rgba(255,255,255,' + f(da) + ') 0%,rgba(255,255,255,0) 100%)'
      );
    }
    out += '<div class="festive-spruce__snow" style="background-image:' + snow.join(',') + '"></div>';

    var palette = ['#FFF6DE', '#FFE4A8', '#FFD27A', '#FF8A70', '#E6F3FF'];
    var lights = '';
    for (var l = 0; l < tiers.length; l++) {
      for (var m = 0; m < 2; m++) {
        var lx = 14 + rand() * 72;
        var ly = tiers[l].top + 2 + rand() * 9;
        var ls = 3.2 + rand() * 2.8;
        var lc = palette[Math.floor(rand() * palette.length)];
        var ld = 2.8 + rand() * 2.6;
        var ldelay = -rand() * ld;
        lights +=
          '<span class="festive-spruce__light" style="--x:' + f(lx) + '%;--y:' + f(ly) + '%;--s:' + f(ls) + 'px;--c:' + lc +
          ';--dur:' + f(ld) + 's;--delay:' + f(ldelay) + 's"></span>';
      }
    }
    for (var q = 0; q < 8; q++) {
      var qx = 12 + rand() * 76;
      var qy = 6 + rand() * 78;
      var qs = 3.2 + rand() * 2.8;
      var qc = palette[Math.floor(rand() * palette.length)];
      var qd = 2.8 + rand() * 2.6;
      var qdelay = -rand() * qd;
      lights +=
        '<span class="festive-spruce__light" style="--x:' + f(qx) + '%;--y:' + f(qy) + '%;--s:' + f(qs) + 'px;--c:' + qc +
        ';--dur:' + f(qd) + 's;--delay:' + f(qdelay) + 's"></span>';
    }
    out += lights;

    var baubles = [
      { x: 36, y: 27, s: 6.0, kind: 'gold', dur: 7.6, delay: -1.2 },
      { x: 58, y: 33, s: 5.4, kind: 'ruby', dur: 8.8, delay: -3.4 },
      { x: 44, y: 45, s: 6.4, kind: 'gold', dur: 8.2, delay: -0.8 },
      { x: 65, y: 54, s: 5.8, kind: 'ruby', dur: 9.4, delay: -4.0 },
      { x: 39, y: 63, s: 6.8, kind: 'gold', dur: 9.0, delay: -2.2 },
      { x: 60, y: 74, s: 6.2, kind: 'ruby', dur: 8.4, delay: -5.1 }
    ];
    for (var b = 0; b < baubles.length; b++) {
      var bauble = baubles[b];
      out +=
        '<span class="festive-spruce__bauble' + (bauble.kind === 'ruby' ? ' festive-spruce__bauble--ruby' : '') +
        '" style="--x:' + f(bauble.x) + '%;--y:' + f(bauble.y) + '%;--s:' + f(bauble.s) + '%;--dur:' + f(bauble.dur) +
        's;--delay:' + f(bauble.delay) + 's"></span>';
    }

    out +=
      '<div class="festive-spruce__drift"></div>' +
      '<div class="festive-spruce__star"></div>' +
      '</div>';
    return out;
  }

  function buildSideMarkup() {
    return (
      '<div class="festive-side__veil"></div>' +
      buildSpruceMarkup() +
      '<div class="festive-branch"></div>' +
      '<div class="festive-sprig festive-sprig--one"></div>' +
      '<div class="festive-sprig festive-sprig--two"></div>' +
      '<div class="festive-swag"></div>' +
      '<div class="festive-ornament festive-ornament--gold"></div>' +
      '<div class="festive-ornament festive-ornament--ruby"></div>' +
      '<div class="festive-ornament festive-ornament--gold festive-ornament--small"></div>' +
      '<div class="festive-side__shade"></div>'
    );
  }

  /* ---------- B. three-layer snow ---------- */
  function snowLimitForWidth(width) {
    return (Number(width) || 0) < 768 ? SNOW_MOBILE_MAX : SNOW_MAX;
  }

  function buildSnowMarkup(mobile, count) {
    var total = clamp(count === undefined || count === null ? SNOW_DEFAULT : Number(count), SNOW_MIN, mobile ? SNOW_MOBILE_MAX : SNOW_MAX);
    if (!isFinite(total)) total = SNOW_DEFAULT;
    var rand = seededRandom(0x5F10);
    var flakes = '';

    for (var i = 0; i < total; i++) {
      var mod = i % 5;
      var near = mod === 4;
      var mid = mod === 2 || mod === 3;
      var size;
      var opacity;
      var blur;
      var dur;
      var sway;
      var z;
      var kind;
      if (near) {
        size = 6 + rand() * 2;
        opacity = 0.78 + rand() * 0.14;
        blur = 0.35 + rand() * 0.45;
        dur = 9 + rand() * 5;
        sway = 36 + rand() * 32;
        z = 3;
        kind = ' festive-snow__flake--near';
      } else if (mid) {
        size = 4 + rand() * 1.5;
        opacity = 0.68 + rand() * 0.18;
        blur = 0.18 + rand() * 0.34;
        dur = 13 + rand() * 7;
        sway = 24 + rand() * 24;
        z = 2;
        kind = ' festive-snow__flake--mid';
      } else {
        size = 2 + rand();
        opacity = 0.55 + rand() * 0.2;
        blur = 0.08 + rand() * 0.24;
        dur = 20 + rand() * 10;
        sway = 14 + rand() * 16;
        z = 1;
        kind = ' festive-snow__flake--far';
      }
      if (mobile) sway *= 0.72;
      var delay = -rand() * dur;
      var x = rand() * 100;
      var svg = near ? '' : FLAKE_SVG;

      flakes +=
        '<span class="festive-snow__flake' + kind + '" style="--x:' + f(x) + '%;--size:' + f(size) + 'px;--blur:' + f(blur) +
        'px;--opacity:' + f(opacity) + ';--dur:' + f(dur) + 's;--delay:' + f(delay) + 's;--sway:' + f(sway) + 'px;--z:' + z +
        '">' + svg + '</span>';
    }

    return flakes;
  }

  function localStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function localStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch (ignore) {}
  }

  function readSnowLevel() {
    var raw = localStorageGet(SNOW_KEY);
    var version = localStorageGet(SNOW_VERSION_KEY);
    if (raw === null || raw === undefined || raw === '') {
      localStorageSet(SNOW_KEY, SNOW_DEFAULT);
      localStorageSet(SNOW_VERSION_KEY, SNOW_VERSION);
      return SNOW_DEFAULT;
    }
    var value = parseInt(raw, 10);
    if (!isFinite(value)) return SNOW_DEFAULT;
    if (version !== SNOW_VERSION) {
      localStorageSet(SNOW_VERSION_KEY, SNOW_VERSION);
      if (value === 35) {
        localStorageSet(SNOW_KEY, SNOW_DEFAULT);
        return SNOW_DEFAULT;
      }
    }
    return clamp(value, SNOW_MIN, SNOW_MAX);
  }

  function currentSnowMax() {
    return snowLimitForWidth(window.innerWidth || document.documentElement.clientWidth || 1440);
  }

  function effectiveSnowLevel() {
    return Math.min(snowLevel, currentSnowMax());
  }

  function syncSnowControls() {
    var range = document.getElementById('festiveSnowRange');
    var output = document.getElementById('festiveSnowValue');
    if (!range) return;
    var max = currentSnowMax();
    var value = Math.min(snowLevel, max);
    range.min = String(SNOW_MIN);
    range.max = String(max);
    range.value = String(value);
    range.setAttribute('aria-valuetext', String(value) + ' / ' + String(max));
    if (output) {
      output.value = String(value);
      output.textContent = String(value);
    }
  }

  function renderSnow(force) {
    var snow = document.getElementById('festiveSnow');
    if (!snow) return;
    var width = window.innerWidth || document.documentElement.clientWidth || 1440;
    var mobile = width < 768;
    var count = effectiveSnowLevel();
    if (!force && snowRenderedCount === count && snowRenderedMobile === mobile) return;
    var current = snow.childNodes.length;
    if (!force && snowRenderedMobile === mobile && snowRenderedCount > 0 && current === snowRenderedCount) {
      if (count > current) {
        var holder = document.createElement('div');
        holder.innerHTML = buildSnowMarkup(mobile, count);
        var nodes = Array.prototype.slice.call(holder.childNodes);
        for (var i = current; i < count && i < nodes.length; i++) snow.appendChild(nodes[i]);
      } else if (count < current) {
        while (snow.childNodes.length > count) snow.removeChild(snow.lastChild);
      }
    } else {
      snow.innerHTML = buildSnowMarkup(mobile, count);
    }
    snowRenderedCount = count;
    snowRenderedMobile = mobile;
  }

  function updateSnowForViewport() {
    syncSnowControls();
    renderSnow(false);
  }

  /* ---------- C. Music: the real "Spirit of the Season" recording ---------- */
  function resolveMusicUrl() {
    if (typeof document === 'undefined') return '';
    var script = document.currentScript;
    if (!script) {
      var scripts = document.getElementsByTagName('script');
      for (var i = scripts.length - 1; i >= 0; i--) {
        if (scripts[i].src && scripts[i].src.indexOf('festive.js') !== -1) {
          script = scripts[i];
          break;
        }
      }
    }
    if (script && script.src) {
      return script.src.replace(/[^/]*$/, '') + 'festive/' + MUSIC_FILE;
    }
    return '/assets/festive/' + MUSIC_FILE;
  }

  function ensureMusicAudio() {
    if (AUDIO.el) return AUDIO.el;
    if (typeof document === 'undefined' || !document.createElement) return null;
    var audio = document.createElement('audio');
    audio.preload = 'none';
    audio.loop = true;
    audio.volume = MUSIC_VOLUME;
    audio.setAttribute('data-festive-audio', '');
    audio.setAttribute('aria-hidden', 'true');
    audio.style.display = 'none';
    audio.src = resolveMusicUrl();
    audio.addEventListener('error', function () {
      musicPlaying = false;
      syncMusicButton();
    });
    document.body.appendChild(audio);
    AUDIO.el = audio;
    return audio;
  }

  function syncMusicButton() {
    var button = document.getElementById('festiveMusicToggle');
    if (!button) return;
    var t = getTranslations();
    var label = button.querySelector('.festive-panel__music-label');
    if (label) label.textContent = musicPlaying ? t.musicOn : t.musicOff;
    button.setAttribute('aria-pressed', musicPlaying ? 'true' : 'false');
    button.setAttribute('aria-label', musicPlaying ? t.musicAriaOn : t.musicAriaOff);
    button.title = musicPlaying ? t.musicAriaOn : t.musicAriaOff;
  }

  function startMusic() {
    if (!state || musicPlaying) return;
    var audio = ensureMusicAudio();
    if (!audio) return;
    try {
      audio.volume = MUSIC_VOLUME;
      if (audio.ended) audio.currentTime = 0;
      var playResult = audio.play();
      musicPlaying = true;
      syncMusicButton();
      if (playResult && playResult.catch) {
        playResult.catch(function () {
          musicPlaying = false;
          syncMusicButton();
        });
      }
    } catch (error) {
      musicPlaying = false;
      syncMusicButton();
    }
  }

  function stopMusic() {
    musicPlaying = false;
    if (AUDIO.el) {
      try { AUDIO.el.pause(); } catch (ignore) {}
    }
    syncMusicButton();
  }

  function toggleMusic() {
    if (!state) return;
    if (musicPlaying) stopMusic(); else startMusic();
  }

  function handleSnowInput(event) {
    var value = clamp(parseInt(event.target.value, 10) || SNOW_DEFAULT, SNOW_MIN, currentSnowMax());
    snowLevel = value;
    localStorageSet(SNOW_KEY, value);
    syncSnowControls();
    renderSnow(false);
  }

  /* ---------- mini-panel under the header trigger ---------- */
  function closeLangMenu() {
    var wrap = document.querySelector('.lang-switch');
    if (!wrap) return;
    wrap.classList.remove('open');
    var trigger = wrap.querySelector('.lang-trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
  }

  function positionPanel() {
    var panel = document.getElementById('festivePanel');
    var gear = document.getElementById('festivePanelToggle');
    var toggle = document.querySelector('[data-festive-toggle]');
    var header = document.querySelector('header');
    if (!panel) return;
    var anchor = gear && !gear.hidden ? gear : toggle;
    if (!anchor) return;
    var rect = anchor.getBoundingClientRect();
    var headerRect = header ? header.getBoundingClientRect() : null;
    var top = Math.max(rect.bottom + 10, (headerRect ? headerRect.bottom : rect.bottom) + 8);
    var panelWidth = panel.offsetWidth || 292;
    var right = Math.max(12, window.innerWidth - rect.right);
    if (right + panelWidth > window.innerWidth - 12) {
      right = Math.max(12, window.innerWidth - panelWidth - 12);
    }
    panel.style.top = Math.round(top) + 'px';
    panel.style.right = Math.round(right) + 'px';
  }

  function setPanelOpen(open) {
    var panel = document.getElementById('festivePanel');
    var gear = document.getElementById('festivePanelToggle');
    panelOpen = Boolean(open) && state;
    if (panel) {
      panel.hidden = !panelOpen;
      if (panelOpen) {
        closeLangMenu();
        positionPanel();
      }
    }
    if (gear) gear.setAttribute('aria-expanded', panelOpen ? 'true' : 'false');
    var toggles = document.querySelectorAll('[data-festive-toggle]');
    for (var i = 0; i < toggles.length; i++) {
      toggles[i].setAttribute('aria-expanded', panelOpen ? 'true' : 'false');
    }
  }

  function syncPanelAvailability() {
    var gear = document.getElementById('festivePanelToggle');
    if (gear) gear.hidden = !state;
    if (!state) setPanelOpen(false);
  }

  function buildPanel() {
    if (document.getElementById('festivePanel')) return;
    var toggle = document.querySelector('[data-festive-toggle]');
    if (!toggle) return;
    var t = getTranslations();

    if (!document.getElementById('festivePanelToggle')) {
      var gear = document.createElement('button');
      gear.type = 'button';
      gear.className = 'festive-panel-toggle';
      gear.id = 'festivePanelToggle';
      gear.setAttribute('data-festive-panel-toggle', '');
      gear.setAttribute('aria-controls', 'festivePanel');
      gear.setAttribute('aria-expanded', 'false');
      gear.setAttribute('aria-label', t.openSettings);
      gear.title = t.openSettings;
      gear.hidden = true;
      gear.innerHTML =
        '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false">' +
          '<path d="M4 7h7M15 7h5M4 17h5M13 17h7"/>' +
          '<circle cx="13" cy="7" r="2"/>' +
          '<circle cx="11" cy="17" r="2"/>' +
        '</svg>';
      toggle.parentNode.insertBefore(gear, toggle.nextSibling);
    }

    var panel = document.createElement('section');
    panel.className = 'festive-panel';
    panel.id = 'festivePanel';
    panel.hidden = true;
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', t.panelLabel);
    panel.innerHTML =
      '<div class="festive-panel__head">' +
        '<span class="festive-panel__title">' + t.panelTitle + '</span>' +
        '<button type="button" class="festive-panel__close" data-festive-panel-close aria-label="' + t.collapse + '" title="' + t.collapse + '">&times;</button>' +
      '</div>' +
      '<label class="festive-panel__row" for="festiveSnowRange">' +
        '<span class="festive-panel__label">' + t.snowLabel + '</span>' +
        '<output class="festive-panel__value" id="festiveSnowValue" for="festiveSnowRange">' + SNOW_DEFAULT + '</output>' +
      '</label>' +
      '<input class="festive-panel__range" id="festiveSnowRange" data-festive-snow type="range" min="' + SNOW_MIN + '" max="' + SNOW_MAX + '" step="1" value="' + SNOW_DEFAULT + '" aria-label="' + t.snowAria + '">' +
      '<button type="button" class="festive-panel__music" id="festiveMusicToggle" data-festive-music aria-pressed="false">' +
        '<span class="festive-panel__music-label">' + t.musicOff + '</span>' +
      '</button>' +
      '<span class="festive-panel__track">' + t.musicMeta + '</span>' +
      '<a class="festive-panel__credit" href="' + PHOTO_PAGE + '" target="_blank" rel="noopener noreferrer">' + t.photoCredit + '</a>' +
      '<button type="button" class="festive-panel__off" data-festive-off>' + t.turnOff + '</button>';
    document.body.appendChild(panel);
  }

  function isNodeInside(node, parent) {
    return Boolean(node && parent && (node === parent || parent.contains(node)));
  }

  function handleOutsidePointer(event) {
    if (!panelOpen) return;
    var panel = document.getElementById('festivePanel');
    var gear = document.getElementById('festivePanelToggle');
    if (isNodeInside(event.target, panel) || isNodeInside(event.target, gear)) return;
    var toggle = event.target && event.target.closest ? event.target.closest('[data-festive-toggle]') : null;
    if (toggle) return;
    setPanelOpen(false);
  }

  function handleKeydown(event) {
    if (event.key === 'Escape' && panelOpen) {
      setPanelOpen(false);
      var gear = document.getElementById('festivePanelToggle');
      if (gear) gear.focus();
    }
  }

  /* ---------- DOM wiring ---------- */
  function buildLayer() {
    var existing = document.getElementById('festiveLayer');
    if (existing) return existing;

    var layer = document.createElement('div');
    layer.className = 'festive-layer';
    layer.id = 'festiveLayer';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML =
      '<div class="festive-bg" id="festiveBg">' +
        '<div class="festive-bg__photo"></div>' +
        '<div class="festive-bg__glow">' + buildTwinkleMarkup() + '</div>' +
        '<div class="festive-bg__vignette"></div>' +
      '</div>' +
      '<div class="festive-garland" id="festiveGarland"></div>' +
      '<aside class="festive-side festive-side--left" id="festiveSideLeft">' + buildSideMarkup() + '</aside>' +
      '<aside class="festive-side festive-side--right" id="festiveSideRight">' + buildSideMarkup() + '</aside>' +
      '<div class="festive-snow" id="festiveSnow"></div>';

    document.body.appendChild(layer);
    return layer;
  }

  function syncToggle(isOn) {
    var buttons = document.querySelectorAll('[data-festive-toggle]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute('aria-pressed', isOn ? 'true' : 'false');
    }
  }

  function toggleState() {
    if (!state) {
      state = true;
      applyRootState(true);
      localStorageSet(STORAGE_KEY, '1');
      syncToggle(true);
      syncPanelAvailability();
      setPanelOpen(true);
      return;
    }
    setPanelOpen(!panelOpen);
  }

  function turnOffFestive() {
    state = false;
    applyRootState(false);
    localStorageSet(STORAGE_KEY, '0');
    syncToggle(false);
    setPanelOpen(false);
    syncPanelAvailability();
    stopMusic();
  }

  function handleStorage(event) {
    if (event.key === STORAGE_KEY) {
      state = parseStoredState(event.newValue);
      applyRootState(state);
      syncToggle(state);
      syncPanelAvailability();
      if (state) {
        setPanelOpen(false);
      } else {
        setPanelOpen(false);
        stopMusic();
      }
      return;
    }
    if (event.key === SNOW_KEY) {
      snowLevel = readSnowLevel();
      syncSnowControls();
      renderSnow(false);
    }
  }

  function bindEvents() {
    var buttons = document.querySelectorAll('[data-festive-toggle]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener('click', toggleState);
    }

    var gear = document.getElementById('festivePanelToggle');
    if (gear) {
      gear.addEventListener('click', function () {
        setPanelOpen(!panelOpen);
      });
    }

    var close = document.querySelector('[data-festive-panel-close]');
    if (close) {
      close.addEventListener('click', function () {
        setPanelOpen(false);
        if (gear) gear.focus();
      });
    }

    var snowRange = document.getElementById('festiveSnowRange');
    if (snowRange) snowRange.addEventListener('input', handleSnowInput);

    var musicButton = document.getElementById('festiveMusicToggle');
    if (musicButton) musicButton.addEventListener('click', toggleMusic);

    var turnOff = document.querySelector('[data-festive-off]');
    if (turnOff) turnOff.addEventListener('click', turnOffFestive);

    document.addEventListener('pointerdown', handleOutsidePointer);
    document.addEventListener('keydown', handleKeydown);
    window.addEventListener('storage', handleStorage);

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        updateSnowForViewport();
        if (panelOpen) positionPanel();
      }, 180);
    });

    window.addEventListener('load', function () {
      if (panelOpen) positionPanel();
    });
  }

  function boot() {
    state = readState();
    snowLevel = readSnowLevel();
    applyRootState(state);
    buildLayer();
    buildPanel();
    updateSnowForViewport();
    syncToggle(state);
    syncMusicButton();
    syncPanelAvailability();
    setPanelOpen(false);
    bindEvents();
  }

  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    state = readState();
    applyRootState(state);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      STORAGE_KEY: STORAGE_KEY,
      SNOW_KEY: SNOW_KEY,
      SNOW_VERSION_KEY: SNOW_VERSION_KEY,
      SNOW_COUNT: SNOW_COUNT,
      SNOW_DEFAULT: SNOW_DEFAULT,
      SNOW_MIN: SNOW_MIN,
      SNOW_MAX: SNOW_MAX,
      SNOW_MOBILE_MAX: SNOW_MOBILE_MAX,
      MUSIC_FILE: MUSIC_FILE,
      MUSIC_VOLUME: MUSIC_VOLUME,
      I18N: I18N,
      parseStoredState: parseStoredState,
      snowLimitForWidth: snowLimitForWidth,
      buildSnowMarkup: buildSnowMarkup,
      buildTwinkleMarkup: buildTwinkleMarkup,
      buildSideMarkup: buildSideMarkup,
      buildSpruceMarkup: buildSpruceMarkup,
      resolveMusicUrl: resolveMusicUrl
    };
  }
})();
