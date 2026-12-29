/* Festive mode — deep-pine / warm-gold studio lighting.
   State: localStorage "festive_mode" ("1" default; "0" = off).
   Decorations are generated locally; nothing external is loaded. */
(function () {
  'use strict';

  var STORAGE_KEY = 'festive_mode';
  var SNOW_COUNT = 32;
  var TWO_PI = Math.PI * 2;

  var FLAKE_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.05" stroke-linecap="round" aria-hidden="true" focusable="false">' +
      '<path d="M12 1.5v21M2.9 6.75l18.2 10.5M2.9 17.25l18.2-10.5"/>' +
      '<path d="M12 5.1 9.6 3M12 5.1l2.4-2.1M12 18.9l-2.4 2.1M12 18.9l2.4 2.1M5.8 8.4 5.2 5.4M5.8 8.4 3.1 7.9M18.2 15.6l.6 3M18.2 15.6l2.7.5M5.8 15.6l-2.7.5M5.8 15.6l-.6 3M18.2 8.4l.6-3M18.2 8.4l2.7-.5"/>' +
    '</svg>';

  var BOKEH = [
    { size: 90, x: 34, y: 10, dur: 15.5, delay: -3.2 },
    { size: 72, x: 66, y: 32, dur: 13.0, delay: -7.4 },
    { size: 54, x: 22, y: 56, dur: 17.0, delay: -1.8 },
    { size: 36, x: 60, y: 76, dur: 12.5, delay: -9.1 },
    { size: 24, x: 30, y: 88, dur: 18.0, delay: -5.6 }
  ];

  function f(value) {
    return Number(value).toFixed(2);
  }

  function seededRandom(seed) {
    var state = seed >>> 0;
    return function () {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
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

  /* ---------- A. warm-gold "Rosa" garland ---------- */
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

  /* ---------- B1. soft fir silhouettes in the side fields ---------- */
  function buildFirSvg(w, h) {
    var branches = [
      { x: -0.12, y: 0.00, angle: 0.27, len: Math.min(w * 2.70, h * 0.47), bend: 0.14, color: '#0B2219', width: 1.00 },
      { x: -0.10, y: 0.07, angle: 0.50, len: Math.min(w * 2.25, h * 0.39), bend: 0.12, color: '#123527', width: 0.90 },
      { x: -0.08, y: 0.14, angle: 0.74, len: Math.min(w * 1.80, h * 0.31), bend: 0.10, color: '#0B2219', width: 0.85 },
      { x: -0.06, y: 0.21, angle: 0.99, len: Math.min(w * 1.40, h * 0.24), bend: 0.08, color: '#123527', width: 0.75 },
      { x: -0.14, y: 0.96, angle: -0.35, len: Math.min(w * 2.10, h * 0.33), bend: -0.12, color: '#0B2219', width: 0.90 },
      { x: -0.12, y: 1.02, angle: -0.67, len: Math.min(w * 1.65, h * 0.26), bend: -0.10, color: '#123527', width: 0.80 }
    ];
    var paths = '';

    for (var i = 0; i < branches.length; i++) {
      var b = branches[i];
      var x0 = b.x * w;
      var y0 = b.y * h;
      var x1 = x0 + Math.cos(b.angle) * b.len;
      var y1 = y0 + Math.sin(b.angle) * b.len;
      var nx = -Math.sin(b.angle);
      var ny = Math.cos(b.angle);
      var cx = (x0 + x1) / 2 + nx * b.bend * b.len;
      var cy = (y0 + y1) / 2 + ny * b.bend * b.len;
      var stem = 'M' + f(x0) + ' ' + f(y0) + ' Q' + f(cx) + ' ' + f(cy) + ' ' + f(x1) + ' ' + f(y1);
      var steps = Math.max(14, Math.min(42, Math.floor(b.len / 7)));
      var needleBase = Math.min(36, Math.max(14, w * 0.27));
      var rand = seededRandom(0xF1E5 + i * 131);
      var needles = '';

      for (var s = 1; s <= steps; s++) {
        var t = s / (steps + 1);
        var px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
        var py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
        var tx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx);
        var ty = 2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy);
        var tangent = Math.atan2(ty, tx);
        var needleLength = needleBase * (1 - 0.55 * t) * (0.72 + rand() * 0.55);

        for (var side = -1; side <= 1; side += 2) {
          var needleAngle = tangent + side * (0.48 + rand() * 0.30);
          needles += 'M' + f(px) + ' ' + f(py) + ' L' +
            f(px + Math.cos(needleAngle) * needleLength) + ' ' +
            f(py + Math.sin(needleAngle) * needleLength);
        }
      }

      var stemWidth = Math.max(2, Math.min(4, w * 0.025)) * b.width;
      var needleWidth = Math.max(1, Math.min(1.6, w * 0.013));
      paths += '<path d="' + stem + '" fill="none" stroke="' + b.color + '" stroke-width="' + f(stemWidth) + '" stroke-linecap="round"/>';
      paths += '<path d="' + needles + '" fill="none" stroke="' + b.color + '" stroke-width="' + f(needleWidth) + '" stroke-linecap="round"/>';
    }

    return '<svg class="festive-fir" viewBox="0 0 ' + f(w) + ' ' + f(h) + '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + paths + '</svg>';
  }

  /* ---------- B2. falling spiral gold "Rosa" strands ---------- */
  function buildSpiralSvg(w, h) {
    var strands = [
      { cls: 'near', base: 0.24, amp: 0.14, phase: 0.20, wavelength: 250, dotStep: 24 },
      { cls: 'mid',  base: 0.50, amp: 0.18, phase: 1.70, wavelength: 300, dotStep: 28 },
      { cls: 'far',  base: 0.78, amp: 0.12, phase: 3.10, wavelength: 220, dotStep: 22 }
    ];
    var groups = '';

    for (var i = 0; i < strands.length; i++) {
      var s = strands[i];
      var points = [];
      for (var y = -30; y <= h + 30; y += 18) {
        points.push([spiralX(w, y, s), y]);
      }
      var wire = smoothPath(points);
      var rand = seededRandom(0x5A11 + i * 977);
      var dots = '';

      for (var dy = 0; dy <= h; dy += s.dotStep) {
        var dx = spiralX(w, dy, s);
        var halo = 2.2 + rand() * 1.2;
        var core = 0.72 + rand() * 0.55;
        if (Math.floor(dy / s.dotStep) % 7 === 3) core *= 1.35;
        var dur = 3.2 + rand() * 2.3;
        var delay = -rand() * dur;
        dots += '<g class="festive-spiral__dot" style="--dur:' + f(dur) + 's;--delay:' + f(delay) + 's">' +
          '<circle cx="' + f(dx) + '" cy="' + f(dy) + '" r="' + f(halo) + '" fill="#F59E0B" opacity="0.18"/>' +
          '<circle cx="' + f(dx) + '" cy="' + f(dy) + '" r="' + f(core) + '" fill="#FFE082"/>' +
        '</g>';
      }

      groups += '<g class="festive-spiral__strand festive-spiral__strand--' + s.cls + '">' +
        '<path d="' + wire + '" fill="none" stroke="#F59E0B" stroke-opacity="0.22" stroke-width="1"/>' +
        dots +
      '</g>';
    }

    return '<svg class="festive-spiral" viewBox="0 0 ' + f(w) + ' ' + f(h) + '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + groups + '</svg>';
  }

  function spiralX(w, y, s) {
    return w * s.base +
      w * s.amp * Math.sin((y / s.wavelength) * TWO_PI + s.phase) +
      w * s.amp * 0.22 * Math.sin((y / (s.wavelength * 0.47)) + s.phase * 1.7);
  }

  /* ---------- B3. large warm bokeh ---------- */
  function buildSideMarkup(w, h) {
    var width = Math.max(1, Number(w) || 1);
    var height = Math.max(200, Number(h) || 700);
    var bokeh = '';

    for (var i = 0; i < BOKEH.length; i++) {
      var b = BOKEH[i];
      bokeh += '<span class="festive-bokeh__dot" style="--x:' + b.x + '%;--y:' + b.y + '%;--size:' + b.size + 'px;--dur:' + b.dur + 's;--delay:' + b.delay + 's"></span>';
    }

    return '<div class="festive-side__veil"></div>' +
      '<div class="festive-bokeh">' + bokeh + '</div>' +
      buildFirSvg(width, height) +
      buildSpiralSvg(width, height);
  }

  /* ---------- C. light snow ---------- */
  function buildSnowMarkup(mobile) {
    var rand = seededRandom(0x5F10);
    var flakes = '';

    for (var i = 0; i < SNOW_COUNT; i++) {
      var size = (mobile ? 1.8 : 2.2) + rand() * (mobile ? 3.0 : 3.8);
      var blur = rand() * (mobile ? 1.8 : 2.6);
      var opacity = (mobile ? 0.18 : 0.22) + rand() * (mobile ? 0.34 : 0.38);
      var dur = 10 + rand() * 12;
      var delay = -rand() * dur;
      var sway1 = rand() * (mobile ? 48 : 72) - (mobile ? 24 : 36);
      var sway2 = rand() * (mobile ? 76 : 110) - (mobile ? 38 : 55);
      var x = rand() * 100;

      flakes += '<span class="festive-snow__flake" style="--x:' + f(x) + '%;--size:' + f(size) + 'px;--blur:' + f(blur) + 'px;--opacity:' + f(opacity) + ';--dur:' + f(dur) + 's;--delay:' + f(delay) + 's;--sway1:' + f(sway1) + 'px;--sway2:' + f(sway2) + 'px">' + FLAKE_SVG + '</span>';
    }

    return flakes;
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
      if (width >= 1360) {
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

    var snow = document.getElementById('festiveSnow');
    if (snow && !snow.firstChild) {
      snow.innerHTML = buildSnowMarkup(width < 768);
    }
  }

  function syncToggle(isOn) {
    var buttons = document.querySelectorAll('[data-festive-toggle]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute('aria-pressed', isOn ? 'true' : 'false');
    }
  }

  var state = true;

  function toggleState() {
    state = !state;
    applyRootState(state);
    try {
      window.localStorage.setItem(STORAGE_KEY, state ? '1' : '0');
    } catch (ignore) {}
    syncToggle(state);
  }

  function bindEvents() {
    var buttons = document.querySelectorAll('[data-festive-toggle]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener('click', toggleState);
    }

    window.addEventListener('storage', function (event) {
      if (event.key !== STORAGE_KEY) return;
      state = parseStoredState(event.newValue);
      applyRootState(state);
      syncToggle(state);
    });

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(renderDecor, 180);
    });
  }

  function boot() {
    state = readState();
    applyRootState(state);
    buildLayer();
    renderDecor();
    syncToggle(state);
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
      SNOW_COUNT: SNOW_COUNT,
      parseStoredState: parseStoredState,
      buildGarlandSvg: buildGarlandSvg,
      buildFirSvg: buildFirSvg,
      buildSpiralSvg: buildSpiralSvg,
      buildSideMarkup: buildSideMarkup,
      buildSnowMarkup: buildSnowMarkup
    };
  }
})();
