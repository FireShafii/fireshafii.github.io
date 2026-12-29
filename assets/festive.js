/* Festive mode — deep-pine / warm-gold studio lighting.
   State: localStorage "festive_mode" ("1" default; "0" = off),
          localStorage "festive_snow_level" (10..100, default 35, <=45 on phones).
   Decorations and the Web Audio melody are generated locally; nothing external is loaded. */
(function () {
  'use strict';

  var STORAGE_KEY = 'festive_mode';
  var SNOW_KEY = 'festive_snow_level';
  var SNOW_MIN = 10;
  var SNOW_MAX = 100;
  var SNOW_MOBILE_MAX = 45;
  var SNOW_DEFAULT = 35;
  var SNOW_COUNT = SNOW_DEFAULT;
  var TWO_PI = Math.PI * 2;
  var MASTER_GAIN = 0.12;
  var BEAT = 0.56;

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
      musicAriaOff: 'Включить новогоднюю мелодию',
      musicAriaOn: 'Выключить новогоднюю мелодию',
      musicTitle: 'Новогодняя мелодия'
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
      musicAriaOff: 'Play the holiday melody',
      musicAriaOn: 'Stop the holiday melody',
      musicTitle: 'Holiday melody'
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
      musicAriaOff: 'Włącz świąteczną melodię',
      musicAriaOn: 'Zatrzymaj świąteczną melodię',
      musicTitle: 'Świąteczna melodia'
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
      musicAriaOff: 'Weihnachtsmelodie abspielen',
      musicAriaOn: 'Weihnachtsmelodie stoppen',
      musicTitle: 'Weihnachtsmelodie'
    }
  };

  /* six large warm bokeh discs per side */
  var BOKEH = [
    { size: 132, x: 18, y: 7, dur: 16.5, delay: -3.2 },
    { size: 82, x: 64, y: 19, dur: 13.5, delay: -7.4 },
    { size: 158, x: 14, y: 37, dur: 18.0, delay: -1.8 },
    { size: 104, x: 58, y: 53, dur: 15.0, delay: -9.1 },
    { size: 70, x: 36, y: 69, dur: 12.5, delay: -5.6 },
    { size: 122, x: 48, y: 88, dur: 17.0, delay: -4.4 }
  ];

  /* exactly four amber/gold ornaments per side */
  var ORNAMENT_SPECS = [
    { x: 0.62, y: 0.205, r: 0.19, variant: 0 },
    { x: 0.42, y: 0.435, r: 0.185, variant: 1 },
    { x: 0.76, y: 0.64, r: 0.20, variant: 0 },
    { x: 0.52, y: 0.875, r: 0.175, variant: 1 }
  ];

  /* warm "Rosa" garland swags woven through the ornaments */
  var ROSA_SPECS = [
    { y0: 0.262, y1: 0.305, amp: 0.030, waves: 1.6, phase: 0.2 },
    { y0: 0.492, y1: 0.548, amp: 0.038, waves: 2.0, phase: 1.5 },
    { y0: 0.716, y1: 0.786, amp: 0.032, waves: 1.8, phase: 2.7 }
  ];

  var CHORDS = {
    C: [48, 52, 55],
    F: [53, 57, 60],
    G: [55, 59, 62]
  };

  var JINGLE_A = [
    [64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2],
    [64, 1], [67, 1], [60, 1], [62, 1], [64, 3]
  ];
  var JINGLE_B = [
    [65, 1], [65, 1], [65, 1], [65, 1], [65, 1],
    [64, 1], [64, 1], [64, 1], [64, 1],
    [62, 1], [62, 1], [64, 1], [62, 2], [67, 3]
  ];
  var WISH_A = [
    [67, 1], [67, 1], [72, 1], [72, 1], [74, 1], [72, 1], [71, 1], [69, 1]
  ];
  var WISH_B = [
    [69, 1], [69, 1], [74, 1], [74, 1], [76, 1], [74, 1], [72, 1], [71, 1]
  ];

  /* Jingle Bells + We Wish You a Merry Christmas, 32 beats each. */
  var TUNES = [
    {
      name: 'Jingle Bells',
      beats: 32,
      chords: ['C', 'C', 'C', 'F', 'F', 'C', 'G', 'G'],
      notes: JINGLE_A.concat(JINGLE_B)
    },
    {
      name: 'We Wish You a Merry Christmas',
      beats: 32,
      chords: ['C', 'C', 'F', 'C', 'C', 'F', 'G', 'C'],
      notes: WISH_A.concat(WISH_A, WISH_A, WISH_B)
    }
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

  function smoothPath(points) {
    if (!points || !points.length) return '';
    var d = 'M' + f(points[0][0]) + ' ' + f(points[0][1]);
    for (var i = 0; i < points.length - 1; i++) {
      var p0 = points[i - 1] || points[i];
      var p1 = points[i];
      var p2 = points[i + 1];
      var p3 = points[i + 2] || p2;
      var c1x = p1[0] + (p2[0] - p0[0]) / 6;
      var c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6;
      var c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ' C' + f(c1x) + ' ' + f(c1y) + ' ' + f(c2x) + ' ' + f(c2y) + ' ' + f(p2[0]) + ' ' + f(p2[1]);
    }
    return d;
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

  /* ---------- A. warm-gold "Rosa" garland across the top ---------- */
  function buildGarlandSvg(width) {
    var w = Math.max(280, Math.round(Number(width) || 1440));
    var mobile = w < 768;
    var step = mobile ? 14 : 19;
    var count = Math.max(mobile ? 20 : 36, Math.ceil(w / step));
    var points = [];
    var i;

    for (i = 0; i <= count; i++) {
      var x = (w * i) / count;
      var y = 9.5 +
        Math.sin(x / (mobile ? 72 : 96) + 0.5) * (mobile ? 2.4 : 3.4) +
        Math.sin(x / 34 + 1.2) * (mobile ? 0.5 : 0.8);
      points.push([x, y]);
    }

    var wire = smoothPath(points);
    var rand = seededRandom(0xF3571A);
    var palette = ['#FFE082', '#FFE082', '#FFF8E1', '#F59E0B'];
    var lights = '';

    for (i = 0; i < points.length; i++) {
      var p = points[i];
      var color = palette[Math.floor(rand() * palette.length)];
      var radius = (mobile ? 1.0 : 1.2) + rand() * (mobile ? 0.7 : 0.8);
      if (i % 9 === 3) radius += 0.65;
      var dur = 3.2 + rand() * 1.8;
      var delay = ((p[0] / (mobile ? 90 : 130)) + rand() * 0.5) % dur;
      lights +=
        '<span class="festive-light" style="left:' + f(p[0] - radius) + 'px;top:' + f(p[1] - radius) + 'px;width:' + f(radius * 2) + 'px;height:' + f(radius * 2) + 'px;--color:' + color + ';--dur:' + f(dur) + 's;--delay:-' + f(delay) + 's"></span>';
    }

    return '<svg class="festive-garland__svg" viewBox="0 0 ' + w + ' 46" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
      '<path class="festive-garland__wire-glow" d="' + wire + '"/>' +
      '<path class="festive-garland__wire" d="' + wire + '"/>' +
    '</svg>' +
    '<div class="festive-garland__lights">' + lights + '</div>';
  }

  /* ---------- B. side evergreens, ornaments, "Rosa" garland, bokeh ---------- */
  function quadPoint(x0, y0, cx, cy, x1, y1, t) {
    var u = 1 - t;
    return [
      u * u * x0 + 2 * u * t * cx + t * t * x1,
      u * u * y0 + 2 * u * t * cy + t * t * y1
    ];
  }

  function quadTangent(x0, y0, cx, cy, x1, y1, t) {
    var u = 1 - t;
    return [
      2 * u * (cx - x0) + 2 * t * (x1 - cx),
      2 * u * (cy - y0) + 2 * t * (y1 - cy)
    ];
  }

  /* One drooping bough: a soft pine silhouette, hundreds of needles,
     light frost on needle tips and small side sprays. */
  function buildBough(o) {
    var rand = seededRandom((o.seed || 1) >>> 0);
    var x0 = o.x0;
    var y0 = o.y0;
    var x1 = o.x1;
    var y1 = o.y1;
    var cx = (x0 + x1) / 2 + (o.bendX || 0);
    var cy = (y0 + y1) / 2 + (o.sag || 0);
    var width = o.width || 20;
    var needleLen = o.needleLen || 18;
    var needleSteps = o.needleSteps || 12;
    var perSide = o.needlesPerSide || 2;
    var frostChance = o.frostChance === undefined ? 0.12 : o.frostChance;
    var needleColor = o.needleColor || '#1F523A';
    var frostColor = o.frostColor || '#D6EAFB';
    var mass = '';
    var needles = '';
    var frost = '';
    var top = [];
    var bottom = [];
    var samples = 18;
    var i;

    for (i = 0; i <= samples; i++) {
      var t = i / samples;
      var p = quadPoint(x0, y0, cx, cy, x1, y1, t);
      var th = Math.max(0.8, width * Math.pow(1 - t, 0.62));
      top.push([p[0], p[1] - th * 0.42]);
      bottom.push([p[0], p[1] + th * 0.6]);
    }

    var d = 'M' + f(top[0][0]) + ' ' + f(top[0][1]);
    for (i = 1; i < top.length; i++) d += ' L' + f(top[i][0]) + ' ' + f(top[i][1]);
    for (i = bottom.length - 1; i >= 0; i--) d += ' L' + f(bottom[i][0]) + ' ' + f(bottom[i][1]);
    d += ' Z';
    mass += '<path d="' + d + '" fill="' + (o.color || '#103225') + '"/>';

    for (i = 0; i < needleSteps; i++) {
      t = (i + 0.55) / needleSteps;
      p = quadPoint(x0, y0, cx, cy, x1, y1, t);
      var tan = quadTangent(x0, y0, cx, cy, x1, y1, t);
      var baseAng = Math.atan2(tan[1], tan[0]);
      var fullness = 0.55 + 0.45 * Math.pow(Math.sin(Math.PI * clamp(t * 1.05 + 0.04, 0, 1)), 0.55);
      for (var side = -1; side <= 1; side += 2) {
        for (var n = 0; n < perSide; n++) {
          var angle = baseAng + side * (0.5 + rand() * 0.5) + (rand() - 0.5) * 0.16;
          var len = needleLen * fullness * (0.58 + rand() * 0.7);
          var ex = p[0] + Math.cos(angle) * len;
          var ey = p[1] + Math.sin(angle) * len;
          needles += 'M' + f(p[0]) + ' ' + f(p[1]) + ' L' + f(ex) + ' ' + f(ey);
          if (t > 0.52 && rand() < frostChance) {
            var fl = 1.4 + rand() * 2.8;
            frost += 'M' + f(ex) + ' ' + f(ey) + ' L' + f(ex + Math.cos(angle) * fl) + ' ' + f(ey + Math.sin(angle) * fl);
          }
        }
      }
    }

    /* rime on the very tip of the bough */
    var tip = quadPoint(x0, y0, cx, cy, x1, y1, 1);
    for (i = 0; i < 6; i++) {
      var fa = rand() * TWO_PI;
      var fr = 1 + rand() * 4.5;
      frost += 'M' + f(tip[0]) + ' ' + f(tip[1]) + ' L' + f(tip[0] + Math.cos(fa) * fr) + ' ' + f(tip[1] + Math.sin(fa) * fr);
    }

    var sprigs = o.sprigs || 0;
    for (var s = 0; s < sprigs; s++) {
      var st = 0.3 + (s / Math.max(1, sprigs)) * 0.45 + rand() * 0.06;
      var sp = quadPoint(x0, y0, cx, cy, x1, y1, st);
      var tanS = quadTangent(x0, y0, cx, cy, x1, y1, st);
      var angS = Math.atan2(tanS[1], tanS[0]) + ((s % 2 === 0) ? 1 : -1) * (0.36 + rand() * 0.26);
      var lenS = Math.max(14, needleLen * (1.8 + rand() * 1.3));
      mass += buildBough({
        x0: sp[0], y0: sp[1],
        x1: sp[0] + Math.cos(angS) * lenS,
        y1: sp[1] + Math.sin(angS) * lenS,
        sag: lenS * 0.22,
        width: Math.max(5, width * (0.24 + rand() * 0.12)),
        color: o.color,
        needleColor: needleColor,
        needleLen: needleLen * (0.7 + rand() * 0.2),
        needleSteps: Math.max(7, Math.round(needleSteps * 0.55)),
        needlesPerSide: Math.max(1, perSide - 1),
        sprigs: 0,
        needleWidth: o.needleWidth,
        frostChance: frostChance * 0.8,
        frostColor: frostColor,
        seed: (o.seed + 7919 * (s + 1)) >>> 0
      });
    }

    return mass +
      '<path d="' + needles + '" fill="none" stroke="' + needleColor + '" stroke-width="' + f(o.needleWidth || 1.05) + '" stroke-linecap="round"/>' +
      '<path d="' + frost + '" fill="none" stroke="' + frostColor + '" stroke-width="1.05" stroke-linecap="round" opacity="0.7"/>';
  }

  function buildFarSvg(w, h) {
    var parts = '';
    var i;
    var t;
    var y;
    var reach;
    var width;
    var droop;
    var colors;
    var x1;
    var cx = w * 0.10;
    var topY = -0.025 * h;
    var bottomY = 1.025 * h;
    var tiers = 12;
    var bigBase = Math.min(56, Math.max(12, w * 0.24));

    parts += '<path d="M' + f(cx) + ' ' + f(topY) + ' L' + f(cx) + ' ' + f(bottomY) + '" stroke="#0A1D14" stroke-width="' + f(Math.max(4, w * 0.035)) + '" stroke-linecap="round" opacity="0.85"/>';

    for (i = 0; i < tiers; i++) {
      t = (i + 0.42) / tiers;
      y = topY + (bottomY - topY) * t;
      reach = w * (0.055 + 1.04 * Math.pow(t, 1.06));
      width = bigBase * (0.5 + 0.6 * t);
      droop = h * 0.016 + reach * 0.06;
      colors = i % 2 === 0 ? ['#103225', '#1F523A'] : ['#0D2B1E', '#1A4732'];

      parts += buildBough({
        x0: cx, y0: y,
        x1: cx + reach, y1: y + droop,
        sag: droop * 0.5,
        width: width,
        color: colors[0],
        needleColor: colors[1],
        needleLen: clamp(8, w * 0.17, 26),
        needleSteps: 11,
        needlesPerSide: 1,
        sprigs: 1,
        needleWidth: 1.35,
        frostChance: 0.12,
        frostColor: '#CFE7FA',
        seed: 0x11A3 + i * 53
      });

      parts += buildBough({
        x0: cx, y0: y,
        x1: cx - reach * 0.86, y1: y + droop * 0.9,
        sag: droop * 0.45,
        width: width * 0.86,
        color: colors[0],
        needleColor: colors[1],
        needleLen: clamp(8, w * 0.17, 26),
        needleSteps: 10,
        needlesPerSide: 1,
        sprigs: 0,
        needleWidth: 1.3,
        frostChance: 0.1,
        frostColor: '#CFE7FA',
        seed: 0x21A3 + i * 53
      });
    }

    /* a second, slimmer fir further inside the side field */
    var cx2 = w * 0.77;
    var top2 = 0.22 * h;
    var bottom2 = 1.03 * h;
    var slimBase = Math.min(34, Math.max(8, w * 0.15));
    var tiers2 = 9;

    parts += '<path d="M' + f(cx2) + ' ' + f(top2) + ' L' + f(cx2) + ' ' + f(bottom2) + '" stroke="#0A1D14" stroke-width="' + f(Math.max(3, w * 0.024)) + '" stroke-linecap="round" opacity="0.8"/>';

    for (i = 0; i < tiers2; i++) {
      t = (i + 0.42) / tiers2;
      y = top2 + (bottom2 - top2) * t;
      reach = w * (0.025 + 0.34 * Math.pow(t, 1.08));
      width = slimBase * (0.5 + 0.6 * t);
      droop = h * 0.012 + reach * 0.06;
      colors = i % 2 === 0 ? ['#0C281C', '#1A4430'] : ['#0A2418', '#163F2B'];

      parts += buildBough({
        x0: cx2, y0: y,
        x1: cx2 + reach, y1: y + droop,
        sag: droop * 0.5,
        width: width,
        color: colors[0],
        needleColor: colors[1],
        needleLen: clamp(7, w * 0.12, 22),
        needleSteps: 9,
        needlesPerSide: 1,
        sprigs: 0,
        needleWidth: 1.25,
        frostChance: 0.1,
        frostColor: '#CAE1F5',
        seed: 0x31A3 + i * 53
      });

      parts += buildBough({
        x0: cx2, y0: y,
        x1: cx2 - reach * 0.8, y1: y + droop * 0.9,
        sag: droop * 0.45,
        width: width * 0.8,
        color: colors[0],
        needleColor: colors[1],
        needleLen: clamp(7, w * 0.12, 22),
        needleSteps: 8,
        needlesPerSide: 1,
        sprigs: 0,
        needleWidth: 1.2,
        frostChance: 0.08,
        frostColor: '#CAE1F5',
        seed: 0x41A3 + i * 53
      });
    }

    return parts;
  }

  function buildFrontSvg(w, h) {
    var specs = [
      { x0: -0.03, y0: 0.12, x1: 0.63, y1: 0.17, sag: 0.035, width: 0.82, seed: 0x411A },
      { x0: -0.04, y0: 0.335, x1: 0.82, y1: 0.405, sag: 0.05, width: 1.0, seed: 0x512B },
      { x0: -0.04, y0: 0.565, x1: 0.96, y1: 0.635, sag: 0.055, width: 1.05, seed: 0x613C },
      { x0: -0.03, y0: 0.795, x1: 0.82, y1: 0.88, sag: 0.05, width: 0.92, seed: 0x714D }
    ];
    var parts = '';
    var baseWidth = Math.min(72, Math.max(18, w * 0.5));

    for (var i = 0; i < specs.length; i++) {
      var spec = specs[i];
      parts += buildBough({
        x0: spec.x0 * w,
        y0: spec.y0 * h,
        x1: spec.x1 * w,
        y1: spec.y1 * h,
        sag: spec.sag * h,
        width: baseWidth * spec.width,
        color: i % 2 === 0 ? '#173F2D' : '#14392A',
        needleColor: i % 2 === 0 ? '#2D6C4E' : '#286346',
        needleLen: clamp(10, w * 0.21, 34),
        needleSteps: 19,
        needlesPerSide: 2,
        sprigs: 2,
        needleWidth: 1.15,
        frostChance: 0.2,
        frostColor: '#EAF6FF',
        seed: spec.seed
      });
    }

    return parts;
  }

  function buildOrnament(x, y, r, variant) {
    var base = variant ? '#C27803' : '#B45309';
    var light = variant ? '#FBBF24' : '#F59E0B';
    var dark = variant ? '#854D0E' : '#7C2D12';
    var capW = Math.max(4, r * 0.32);
    var capH = Math.max(4, r * 0.24);

    return '<g class="festive-ornament">' +
      '<line x1="' + f(x) + '" y1="' + f(y - r - 20) + '" x2="' + f(x) + '" y2="' + f(y - r - 2) + '" stroke="#D9A441" stroke-opacity="0.55" stroke-width="1"/>' +
      '<rect x="' + f(x - capW / 2) + '" y="' + f(y - r - 6) + '" width="' + f(capW) + '" height="' + f(capH) + '" rx="1.2" fill="#FFE082" opacity="0.92"/>' +
      '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + dark + '"/>' +
      '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r - 1) + '" fill="' + base + '"/>' +
      '<circle cx="' + f(x - r * 0.14) + '" cy="' + f(y - r * 0.16) + '" r="' + f(r * 0.76) + '" fill="' + light + '" opacity="0.48"/>' +
      '<ellipse cx="' + f(x + r * 0.28) + '" cy="' + f(y + r * 0.4) + '" rx="' + f(r * 0.45) + '" ry="' + f(r * 0.36) + '" fill="' + dark + '" opacity="0.42"/>' +
      '<ellipse cx="' + f(x - r * 0.34) + '" cy="' + f(y - r * 0.4) + '" rx="' + f(r * 0.38) + '" ry="' + f(r * 0.21) + '" fill="#FFE082" opacity="0.72"/>' +
      '<ellipse cx="' + f(x - r * 0.44) + '" cy="' + f(y - r * 0.48) + '" rx="' + f(r * 0.16) + '" ry="' + f(r * 0.09) + '" fill="#FFF8E1" opacity="0.95"/>' +
      '<circle cx="' + f(x + r * 0.34) + '" cy="' + f(y - r * 0.32) + '" r="' + f(Math.max(1, r * 0.1)) + '" fill="#FFF8E1" opacity="0.55"/>' +
      '<circle cx="' + f(x - r * 0.58) + '" cy="' + f(y - r * 0.62) + '" r="' + f(Math.max(1.2, r * 0.13)) + '" fill="#F5FBFF" opacity="0.68"/>' +
      '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="none" stroke="#FFD58A" stroke-opacity="0.45" stroke-width="1"/>' +
    '</g>';
  }

  function buildOrnamentsSvg(w, h) {
    var out = '';
    for (var i = 0; i < ORNAMENT_SPECS.length; i++) {
      var spec = ORNAMENT_SPECS[i];
      var r = clamp(w * spec.r, 13, 28);
      out += buildOrnament(w * spec.x, h * spec.y, r, spec.variant);
    }
    return out;
  }

  function rosaY(spec, x, w, h) {
    var u = x / w;
    return spec.y0 * h + (spec.y1 - spec.y0) * h * u + spec.amp * h * Math.sin(u * spec.waves * TWO_PI + spec.phase);
  }

  function buildRosaParts(w, h) {
    var wire = '';
    var bulbs = '';
    var glow = '';
    var step = clamp(w * 0.085, 8.5, 15);
    var wireWidth = Math.max(0.9, Math.min(1.6, w * 0.012));

    for (var si = 0; si < ROSA_SPECS.length; si++) {
      var spec = ROSA_SPECS[si];
      var points = [];
      var segments = 28;
      for (var k = 0; k <= segments; k++) {
        var px = -0.05 * w + (1.1 * w) * (k / segments);
        points.push([px, rosaY(spec, px, w, h)]);
      }
      wire += '<path d="' + smoothPath(points) + '" fill="none" stroke="#D9A441" stroke-opacity="0.34" stroke-width="' + f(wireWidth) + '" stroke-linecap="round"/>';

      var rand = seededRandom(0x5A11 + si * 977);
      for (var x = -0.02 * w; x <= 1.02 * w; x += step * (0.82 + rand() * 0.36)) {
        var y = rosaY(spec, x, w, h);
        var colorRoll = rand();
        var color = colorRoll > 0.66 ? '#FFF8E1' : (colorRoll > 0.3 ? '#FFE082' : '#FFD166');
        var r = clamp(w * 0.017, 1.25, 2.8) * (0.8 + rand() * 0.5);
        var dur = 3.2 + rand() * 2.2;
        var delay = -rand() * dur;
        var style = '--dur:' + f(dur) + 's;--delay:' + f(delay) + 's';
        bulbs += '<circle class="festive-rosa__bulb" cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + color + '" style="' + style + '"/>';
        glow += '<circle class="festive-rosa__glow" cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r * 3.4 + 2.4) + '" fill="#F59E0B" fill-opacity="0.24" style="' + style + '"/>';
      }
    }

    return { wire: wire, bulbs: bulbs, glow: glow };
  }

  function buildBokehMarkup() {
    var out = '';
    for (var i = 0; i < BOKEH.length; i++) {
      var b = BOKEH[i];
      out += '<span class="festive-bokeh__dot" style="--x:' + b.x + '%;--y:' + b.y + '%;--size:' + b.size + 'px;--dur:' + b.dur + 's;--delay:' + b.delay + 's"></span>';
    }
    return out;
  }

  function wrapSvg(className, w, h, content) {
    return '<svg class="festive-tree ' + className + '" viewBox="0 0 ' + f(w) + ' ' + f(h) + '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + content + '</svg>';
  }

  function buildSideMarkup(w, h) {
    var width = Math.max(1, Number(w) || 1);
    var height = Math.max(200, Number(h) || 700);
    var rosa = buildRosaParts(width, height);

    return '<div class="festive-side__veil"></div>' +
      wrapSvg('festive-tree--far', width, height, buildFarSvg(width, height)) +
      '<div class="festive-bokeh">' + buildBokehMarkup() + '</div>' +
      wrapSvg('festive-tree--front', width, height, buildFrontSvg(width, height)) +
      wrapSvg('festive-tree--glow', width, height, rosa.glow) +
      wrapSvg('festive-tree--accents', width, height, rosa.wire + rosa.bulbs + buildOrnamentsSvg(width, height));
  }

  /* ---------- C. light snow ---------- */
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

  /* ---------- Web Audio: music-box "Jingle Bells" + "We Wish You..." ---------- */
  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function makeImpulse(ctx) {
    var seconds = 1.9;
    var rate = ctx.sampleRate;
    var length = Math.max(1, Math.floor(rate * seconds));
    var buffer = ctx.createBuffer(2, length, rate);
    var rand = seededRandom(0xA0D10);
    for (var channel = 0; channel < 2; channel++) {
      var data = buffer.getChannelData(channel);
      for (var i = 0; i < length; i++) {
        var decay = Math.pow(1 - i / length, 2.6);
        data[i] = (rand() * 2 - 1) * decay * 0.55;
      }
    }
    return buffer;
  }

  function ensureAudioGraph(ctx) {
    var input = ctx.createGain();
    input.gain.value = 0.92;

    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 3800;
    filter.Q.value = 0.45;

    var dry = ctx.createGain();
    dry.gain.value = 0.92;

    var master = ctx.createGain();
    master.gain.value = MASTER_GAIN;

    input.connect(filter);
    filter.connect(dry);
    dry.connect(master);

    try {
      var convolver = ctx.createConvolver();
      convolver.buffer = makeImpulse(ctx);
      var wet = ctx.createGain();
      wet.gain.value = 0.16;
      filter.connect(convolver);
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

  function scheduleTone(ctx, type, freq, at, duration, peak, attack) {
    if (!AUDIO.input) return;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(gain);
    gain.connect(AUDIO.input);
    osc.start(at);
    osc.stop(at + duration + 0.06);
  }

  function scheduleBell(ctx, midi, at, beats, velocity) {
    var freq = midiToFreq(midi);
    var duration = Math.max(1.25, beats * BEAT * 1.5);
    scheduleTone(ctx, 'sine', freq, at, duration, 0.18 * velocity, 0.008);
    scheduleTone(ctx, 'triangle', freq * 2, at, duration * 0.62, 0.05 * velocity, 0.006);
  }

  function schedulePad(ctx, notes, at, duration) {
    if (!AUDIO.input) return;
    for (var i = 0; i < notes.length; i++) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var peak = i === 0 ? 0.035 : 0.024;
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(midiToFreq(notes[i]), at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.linearRampToValueAtTime(peak, at + 0.4);
      gain.gain.setValueAtTime(peak, at + duration * 0.55);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + duration + 1.6);
      osc.connect(gain);
      gain.connect(AUDIO.input);
      osc.start(at);
      osc.stop(at + duration + 1.7);
    }
  }

  function scheduleCycle(ctx, start) {
    var begin = start;
    for (var ti = 0; ti < TUNES.length; ti++) {
      var tune = TUNES[ti];
      for (var bar = 0; bar < tune.chords.length; bar++) {
        var chord = CHORDS[tune.chords[bar]];
        if (chord) schedulePad(ctx, chord, start + bar * 4 * BEAT, 4 * BEAT);
      }
      var cursor = 0;
      for (var n = 0; n < tune.notes.length; n++) {
        var note = tune.notes[n];
        var velocity = n % 4 === 0 ? 1 : 0.88 + (n % 3) * 0.03;
        scheduleBell(ctx, note[0], start + cursor * BEAT, note[1], velocity);
        cursor += note[1];
      }
      start += tune.beats * BEAT;
    }
    return start - begin;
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
    }, Math.max(600, (duration - 0.9) * 1000));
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
      '</button>';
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
      '<div class="festive-garland" id="festiveGarland"></div>' +
      '<div class="festive-pendant"><span class="festive-pendant__wire"></span><span class="festive-pendant__drop"></span></div>' +
      '<aside class="festive-side festive-side--left" id="festiveSideLeft"></aside>' +
      '<aside class="festive-side festive-side--right" id="festiveSideRight"></aside>' +
      '<div class="festive-snow" id="festiveSnow"></div>';

    document.body.appendChild(layer);
    return layer;
  }

  function renderDecor() {
    var width = window.innerWidth || document.documentElement.clientWidth || 1440;
    var garland = document.getElementById('festiveGarland');
    if (garland) {
      var gw = garland.getBoundingClientRect().width;
      garland.innerHTML = buildGarlandSvg(gw || width);
    }

    var left = document.getElementById('festiveSideLeft');
    var right = document.getElementById('festiveSideRight');
    if (left && right) {
      if (width >= 1280) {
        var rect = left.getBoundingClientRect();
        var height = window.innerHeight || document.documentElement.clientHeight || 800;
        var side = buildSideMarkup(rect.width || (width - 1220) / 2, rect.height || height);
        left.innerHTML = side;
        right.innerHTML = side;
      } else {
        left.innerHTML = '';
        right.innerHTML = '';
      }
    }
  }

  function syncToggle(isOn) {
    var buttons = document.querySelectorAll('[data-festive-toggle]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute('aria-pressed', isOn ? 'true' : 'false');
    }
  }

  function toggleState() {
    state = !state;
    applyRootState(state);
    localStorageSet(STORAGE_KEY, state ? '1' : '0');
    syncToggle(state);
    syncPanelAvailability();
    if (state) {
      setPanelOpen(true);
    } else {
      setPanelOpen(false);
      stopMusic();
    }
  }

  function handleStorage(event) {
    if (event.key === STORAGE_KEY) {
      state = parseStoredState(event.newValue);
      applyRootState(state);
      syncToggle(state);
      syncPanelAvailability();
      if (state) {
        setPanelOpen(true);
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

    document.addEventListener('pointerdown', handleOutsidePointer);
    document.addEventListener('keydown', handleKeydown);
    window.addEventListener('storage', handleStorage);

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        renderDecor();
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
    renderDecor();
    updateSnowForViewport();
    syncToggle(state);
    syncMusicButton();
    syncPanelAvailability();
    setPanelOpen(state);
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
      BEAT: BEAT,
      I18N: I18N,
      CHORDS: CHORDS,
      TUNES: TUNES,
      parseStoredState: parseStoredState,
      snowLimitForWidth: snowLimitForWidth,
      buildGarlandSvg: buildGarlandSvg,
      buildBough: buildBough,
      buildSideMarkup: buildSideMarkup,
      buildSnowMarkup: buildSnowMarkup
    };
  }
})();
