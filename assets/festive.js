/* Festive mode — evening Christmas market, matte glass and a music-box waltz.
   State: localStorage "festive_mode" ("1" default; "0" = off),
          localStorage "festive_snow_level" (10..100, default 35, <=45 on phones).
   The background, pine and ornaments are local files in assets/festive/.
   The Web Audio melody is synthesized locally and starts only on a click. */
(function () {
  'use strict';

  var STORAGE_KEY = 'festive_mode';
  var SNOW_KEY = 'festive_snow_level';
  var SNOW_MIN = 10;
  var SNOW_MAX = 100;
  var SNOW_MOBILE_MAX = 45;
  var SNOW_DEFAULT = 35;
  var SNOW_COUNT = SNOW_DEFAULT;
  var MASTER_GAIN = 0.13;
  var NOTE_ATTACK = 0.03;
  var NOTE_DECAY = 1.4;
  var PHOTO_PAGE = 'https://commons.wikimedia.org/wiki/File:2025_Krak%C3%B3w_jarmark_bo%C5%BConarodzeniowy_13.jpg';

  var FLAKE_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.05" stroke-linecap="round" aria-hidden="true" focusable="false">' +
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
      musicMeta: 'Spirit of the Season · Alan Silvestri',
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
      musicMeta: 'Spirit of the Season · Alan Silvestri',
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
      musicMeta: 'Spirit of the Season · Alan Silvestri',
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
      musicMeta: 'Spirit of the Season · Alan Silvestri',
      photoCredit: 'Foto: Zala · CC BY-SA 4.0',
      turnOff: 'Festlichen Modus ausschalten'
    }
  };

  /* ---------- the waltz: Ab major, 3/4, 108 BPM ----------
     The tune is a gentle music-box reading of the main "Spirit of the
     Season" phrase (C–Db–Eb–Ab / Db–Ab–Bb / Ab–C), followed by the
     eighth-note play-on motif from the score.  Every bar is three beats. */
  var THEME = {
    name: 'Spirit of the Season',
    composer: 'Alan Silvestri',
    source: 'The Polar Express',
    meter: '3/4',
    bpm: 108
  };
  var BPM = THEME.bpm;
  var BEAT = 60 / BPM;
  var BEATS_PER_BAR = 3;
  var BARS_IN_LOOP = 18;

  var CHORDS = {
    Ab: { bass: 44, tones: [51, 56, 60], sparkle: [84, 87, 80] },
    Db: { bass: 49, tones: [56, 61, 65], sparkle: [80, 85, 77] },
    Bbm7: { bass: 46, tones: [53, 58, 61, 68], sparkle: [82, 85, 80] },
    Eb: { bass: 51, tones: [58, 63, 67], sparkle: [79, 82, 87] }
  };

  /* [MIDI note, beats, optional velocity].  Each bar sums to 3 beats. */
  var BARS = [
    { chord: 'Ab', notes: [[75, 0.5, 0.80], [80, 0.5, 0.80], [84, 0.5, 0.85], [87, 0.5, 0.85], [84, 0.5, 0.80], [80, 0.5, 0.78]] },
    { chord: 'Db', notes: [[73, 0.5, 0.80], [77, 0.5, 0.80], [80, 0.5, 0.85], [85, 0.5, 0.85], [80, 0.5, 0.80], [77, 0.5, 0.78]] },
    { chord: 'Ab', notes: [[72, 0.5], [73, 0.5], [75, 1], [80, 1]] },
    { chord: 'Bbm7', notes: [[73, 1], [80, 1], [70, 1]] },
    { chord: 'Ab', notes: [[80, 1], [72, 2]] },
    { chord: 'Ab', notes: [[72, 0.5], [73, 0.5], [75, 1], [80, 1]] },
    { chord: 'Bbm7', notes: [[73, 1], [80, 1], [70, 1]] },
    { chord: 'Ab', notes: [[80, 1], [72, 1.5], [75, 0.5]] },
    { chord: 'Bbm7', kind: 'b', notes: [[75, 0.5], [75, 0.5], [73, 0.5], [72, 0.5], [70, 0.5], [68, 0.5]] },
    { chord: 'Eb', kind: 'b', notes: [[70, 0.5], [72, 0.5], [75, 0.5], [75, 0.5], [73, 0.5], [72, 0.5]] },
    { chord: 'Ab', kind: 'b', notes: [[70, 0.5], [68, 0.5], [70, 0.5], [75, 0.5], [75, 0.5], [73, 0.5]] },
    { chord: 'Db', kind: 'b', notes: [[85, 0.5], [84, 0.5], [82, 0.5], [80, 0.5], [82, 0.5], [84, 0.5]] },
    { chord: 'Ab', notes: [[72, 0.5], [73, 0.5], [75, 1], [80, 1]] },
    { chord: 'Bbm7', notes: [[73, 1], [80, 1], [70, 1]] },
    { chord: 'Ab', notes: [[80, 1], [72, 2]] },
    { chord: 'Ab', notes: [[72, 0.5], [73, 0.5], [75, 1], [80, 1]] },
    { chord: 'Bbm7', notes: [[73, 1], [80, 1], [70, 1]] },
    { chord: 'Ab', notes: [[80, 1], [72, 2]] }
  ];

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
    ctx: null,
    input: null,
    master: null,
    timer: null,
    closeTimer: null,
    nextStart: 0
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

  function buildSideMarkup() {
    return (
      '<div class="festive-side__veil"></div>' +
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

  /* ---------- B. light snow ---------- */
  function snowLimitForWidth(width) {
    return (Number(width) || 0) < 768 ? SNOW_MOBILE_MAX : SNOW_MAX;
  }

  function buildSnowMarkup(mobile, count) {
    var total = clamp(count === undefined || count === null ? SNOW_DEFAULT : Number(count), SNOW_MIN, mobile ? SNOW_MOBILE_MAX : SNOW_MAX);
    if (!isFinite(total)) total = SNOW_DEFAULT;
    var rand = seededRandom(0x5F10);
    var flakes = '';

    for (var i = 0; i < total; i++) {
      var size = (mobile ? 1.8 : 2.2) + rand() * (mobile ? 3.0 : 3.8);
      var blur = rand() * (mobile ? 1.8 : 2.6);
      var opacity = clamp((mobile ? 0.18 : 0.22) + rand() * (mobile ? 0.34 : 0.38), 0.1, 0.8);
      var dur = 10 + rand() * 12;
      var delay = -rand() * dur;
      var sway1 = rand() * (mobile ? 48 : 72) - (mobile ? 24 : 36);
      var sway2 = rand() * (mobile ? 76 : 110) - (mobile ? 38 : 55);
      var x = rand() * 100;

      flakes += '<span class="festive-snow__flake" style="--x:' + f(x) + '%;--size:' + f(size) + 'px;--blur:' + f(blur) + 'px;--opacity:' + f(opacity) + ';--dur:' + f(dur) + 's;--delay:' + f(delay) + 's;--sway1:' + f(sway1) + 'px;--sway2:' + f(sway2) + 'px">' + FLAKE_SVG + '</span>';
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
    if (raw === null || raw === undefined || raw === '') {
      localStorageSet(SNOW_KEY, SNOW_DEFAULT);
      return SNOW_DEFAULT;
    }
    var value = parseInt(raw, 10);
    if (!isFinite(value)) return SNOW_DEFAULT;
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

  /* ---------- C. Web Audio: "Spirit of the Season", 3/4, 108 BPM ---------- */
  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function makeImpulse(ctx) {
    var seconds = 2.4;
    var rate = ctx.sampleRate;
    var length = Math.max(1, Math.floor(rate * seconds));
    var buffer = ctx.createBuffer(2, length, rate);
    var rand = seededRandom(0xA0D10);
    for (var channel = 0; channel < 2; channel++) {
      var data = buffer.getChannelData(channel);
      for (var i = 0; i < length; i++) {
        var decay = Math.pow(1 - i / length, 2.8);
        data[i] = (rand() * 2 - 1) * decay * 0.52;
      }
    }
    return buffer;
  }

  function ensureAudioGraph(ctx) {
    var input = ctx.createGain();
    input.gain.value = 0.94;

    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 4600;
    filter.Q.value = 0.42;

    var compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 24;
    compressor.ratio.value = 2.2;
    compressor.attack.value = 0.01;
    compressor.release.value = 0.36;

    var dry = ctx.createGain();
    dry.gain.value = 0.90;

    var master = ctx.createGain();
    master.gain.value = MASTER_GAIN;

    input.connect(filter);
    filter.connect(compressor);
    compressor.connect(dry);
    dry.connect(master);

    try {
      var convolver = ctx.createConvolver();
      convolver.buffer = makeImpulse(ctx);
      var wet = ctx.createGain();
      wet.gain.value = 0.22;
      compressor.connect(convolver);
      convolver.connect(wet);
      wet.connect(master);
    } catch (ignore) {}

    master.connect(ctx.destination);
    AUDIO.input = input;
    AUDIO.master = master;
  }

  function createAudioContext() {
    var Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    try {
      var ctx = new Ctor();
      ensureAudioGraph(ctx);
      return ctx;
    } catch (error) {
      return null;
    }
  }

  function scheduleTone(ctx, type, freq, at, peak, attack, decay) {
    if (!AUDIO.input) return;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    osc.connect(gain);
    gain.connect(AUDIO.input);
    osc.start(at);
    osc.stop(at + attack + decay + 0.08);
  }

  /* Celesta + music box: a sine fundamental with a quiet triangle an octave up. */
  function scheduleBell(ctx, midi, at, beats, velocity) {
    var freq = midiToFreq(midi);
    var v = velocity === undefined ? 1 : velocity;
    var peak = 0.42 * v;
    scheduleTone(ctx, 'sine', freq, at, peak, NOTE_ATTACK, NOTE_DECAY);
    scheduleTone(ctx, 'triangle', freq * 2, at, peak * 0.22, NOTE_ATTACK, NOTE_DECAY);
  }

  /* Low, warm waltz support on the first beat: bass + a close chord. */
  function scheduleBass(ctx, midi, at, velocity) {
    var v = velocity === undefined ? 1 : velocity;
    scheduleTone(ctx, 'sine', midiToFreq(midi), at, 0.15 * v, 0.06, 1.9);
    scheduleTone(ctx, 'triangle', midiToFreq(midi - 12), at, 0.055 * v, 0.07, 1.9);
  }

  function scheduleChord(ctx, chord, at, gain, attack, decay) {
    for (var i = 0; i < chord.tones.length; i++) {
      var freq = midiToFreq(chord.tones[i]);
      scheduleTone(ctx, 'sine', freq, at, gain * (i === 0 ? 1.0 : 0.82), attack, decay);
      scheduleTone(ctx, 'triangle', freq, at, gain * 0.22, attack, decay);
    }
  }

  function scheduleBar(ctx, bar, barStart, barIndex) {
    var chord = CHORDS[bar.chord];
    if (!chord) return;

    // The warm lower-note accompaniment lands on beat one.
    scheduleBass(ctx, chord.bass, barStart, 0.95);
    scheduleChord(ctx, chord, barStart, 0.052, 0.07, 1.9);

    // A light "pah-pah" on beats two and three; the B section is carried by
    // the running eighth notes instead, so it stays transparent.
    if (bar.kind !== 'b') {
      scheduleChord(ctx, chord, barStart + BEAT, 0.022, 0.05, 1.0);
      scheduleChord(ctx, chord, barStart + BEAT * 2, 0.020, 0.05, 1.0);
      var sparkleNote = chord.sparkle[barIndex % chord.sparkle.length];
      scheduleBell(ctx, sparkleNote, barStart + BEAT * 2, 0.5, 0.30);
    }

    var cursor = barStart;
    for (var n = 0; n < bar.notes.length; n++) {
      var note = bar.notes[n];
      var velocity = note[2] === undefined ? 1 : note[2];
      scheduleBell(ctx, note[0], cursor, note[1], velocity);
      cursor += note[1] * BEAT;
    }
  }

  function scheduleCycle(ctx, start) {
    var cursor = start;
    for (var i = 0; i < BARS.length; i++) {
      scheduleBar(ctx, BARS[i], cursor, i);
      cursor += BEATS_PER_BAR * BEAT;
    }
    return cursor - start;
  }

  function scheduleLoop() {
    if (!musicPlaying || !AUDIO.ctx) return;
    var ctx = AUDIO.ctx;
    var start = AUDIO.nextStart || (ctx.currentTime + 0.12);
    if (start < ctx.currentTime + 0.06) start = ctx.currentTime + 0.06;
    var duration = scheduleCycle(ctx, start);
    AUDIO.nextStart = start + duration;
    AUDIO.timer = window.setTimeout(function () {
      AUDIO.timer = null;
      scheduleLoop();
    }, Math.max(600, (duration - 1.0) * 1000));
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
    if (AUDIO.closeTimer) {
      window.clearTimeout(AUDIO.closeTimer);
      AUDIO.closeTimer = null;
    }
    if (AUDIO.ctx) {
      try { AUDIO.ctx.close(); } catch (ignore) {}
      AUDIO.ctx = null;
      AUDIO.input = null;
      AUDIO.master = null;
    }
    var ctx = createAudioContext();
    if (!ctx) return;
    AUDIO.ctx = ctx;
    musicPlaying = true;
    if (ctx.resume) {
      try {
        var resumed = ctx.resume();
        if (resumed && resumed.catch) resumed.catch(function () {});
      } catch (ignore) {}
    }
    var now = ctx.currentTime;
    if (AUDIO.master) {
      try {
        AUDIO.master.gain.cancelScheduledValues(now);
        AUDIO.master.gain.setValueAtTime(0.0001, now);
        AUDIO.master.gain.exponentialRampToValueAtTime(MASTER_GAIN, now + 0.7);
      } catch (ignore) {
        AUDIO.master.gain.value = MASTER_GAIN;
      }
    }
    AUDIO.nextStart = now + 0.18;
    scheduleLoop();
    syncMusicButton();
  }

  function stopMusic() {
    musicPlaying = false;
    if (AUDIO.timer) {
      window.clearTimeout(AUDIO.timer);
      AUDIO.timer = null;
    }
    AUDIO.nextStart = 0;
    syncMusicButton();

    var ctx = AUDIO.ctx;
    if (!ctx) return;
    if (AUDIO.closeTimer) {
      window.clearTimeout(AUDIO.closeTimer);
      AUDIO.closeTimer = null;
    }
    var now = ctx.currentTime;
    if (AUDIO.master) {
      try {
        var gain = AUDIO.master.gain;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(Math.max(0.0001, gain.value), now);
        gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
      } catch (ignore) {}
    }
    AUDIO.closeTimer = window.setTimeout(function () {
      AUDIO.closeTimer = null;
      if (musicPlaying) return;
      if (AUDIO.ctx === ctx) {
        try { ctx.close(); } catch (ignore) {}
        AUDIO.ctx = null;
        AUDIO.input = null;
        AUDIO.master = null;
      }
    }, 850);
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

  function validateBars() {
    for (var i = 0; i < BARS.length; i++) {
      var bar = BARS[i];
      var total = 0;
      for (var n = 0; n < bar.notes.length; n++) total += bar.notes[n][1];
      if (Math.abs(total - BEATS_PER_BAR) > 0.001) {
        throw new Error('Festive waltz bar ' + i + ' has ' + total + ' beats instead of ' + BEATS_PER_BAR);
      }
      if (!CHORDS[bar.chord]) throw new Error('Festive waltz bar ' + i + ' uses an unknown chord');
    }
    if (BARS.length !== BARS_IN_LOOP) {
      throw new Error('Festive waltz has ' + BARS.length + ' bars instead of ' + BARS_IN_LOOP);
    }
    return true;
  }

  function boot() {
    state = readState();
    snowLevel = readSnowLevel();
    validateBars();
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
      SNOW_COUNT: SNOW_COUNT,
      SNOW_DEFAULT: SNOW_DEFAULT,
      SNOW_MIN: SNOW_MIN,
      SNOW_MAX: SNOW_MAX,
      SNOW_MOBILE_MAX: SNOW_MOBILE_MAX,
      MASTER_GAIN: MASTER_GAIN,
      NOTE_ATTACK: NOTE_ATTACK,
      NOTE_DECAY: NOTE_DECAY,
      BEAT: BEAT,
      BEATS_PER_BAR: BEATS_PER_BAR,
      BARS_IN_LOOP: BARS_IN_LOOP,
      THEME: THEME,
      CHORDS: CHORDS,
      BARS: BARS,
      I18N: I18N,
      parseStoredState: parseStoredState,
      snowLimitForWidth: snowLimitForWidth,
      buildSnowMarkup: buildSnowMarkup,
      buildTwinkleMarkup: buildTwinkleMarkup,
      buildSideMarkup: buildSideMarkup,
      validateBars: validateBars
    };
  }
})();
