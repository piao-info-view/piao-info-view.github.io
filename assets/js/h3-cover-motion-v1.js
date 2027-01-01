/* 木智利 / LOCAL.FRAMES — independent animated cover. */
(() => {
  'use strict';
  const elements = [...document.querySelectorAll('.cover[data-cv="h3-local"]')];
  if (!elements.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const states = new Set();
  const tau = Math.PI * 2;
  const orange = alpha => `rgba(48,136,143,${alpha})`;
  const cream = alpha => `rgba(30,32,34,${alpha})`;
  let raf = 0, last = 0;

  function path(g, points, color, width = 1) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.stroke();
  }
  function dot(g, x, y, size, color) {
    g.fillStyle = color;
    g.fillRect(x - size / 2, y - size / 2, size, size);
  }
  function render(st, t) {
    const { g, w, h } = st;
    if (w < 1 || h < 1) return;
    g.clearRect(0, 0, w, h);
    const scale = Math.min(w / 720, h / 560);
    g.save();
    g.translate(w / 2, h / 2);
    g.scale(scale, scale);
    g.translate(-400, -300);

    // Frame sheets gently separate while keeping the original silhouette.
    for (let i = 2; i > 0; i--) {
      const drift = Math.sin(t * .6 + i * .6) * 3;
      path(g, [[174 + i * 8, 127 - i * 9 + drift],
        [630 - i * 9, 127 - i * 16 + drift],
        [630 + i * 2, 431 - i * 13 + drift],
        [174 + i * 11, 431 - i * 4 + drift],
        [174 + i * 8, 127 - i * 9 + drift]], cream(.14 + (2 - i) * .07));
    }
    g.fillStyle = '#f0f2f3';
    g.fillRect(170, 127, 460, 304);
    g.strokeStyle = cream(.5);
    g.lineWidth = 1;
    g.strokeRect(170, 127, 460, 304);
    g.strokeStyle = cream(.12);
    g.strokeRect(186, 152, 428, 250);
    for (let y = 156; y < 401; y += 14)
      for (let x = 190; x < 612; x += 14) dot(g, x, y, .8, cream(.08));
    for (let i = 0; i < 14; i++) {
      const brightness = .15 + .38 * Math.pow((Math.sin(t * 1.8 - i * .38) + 1) / 2, 4);
      g.fillStyle = cream(brightness);
      g.fillRect(192 + i * 32, 139, 13, 6);
      g.fillRect(192 + i * 32, 412, 13, 6);
    }

    // Project a real 3D ellipsoid: head turns, nods and follows the pointer.
    const yaw = Math.sin(t * .64) * .43 + st.mx * .16;
    const pitch = Math.sin(t * .47) * .08 + st.my * .055;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    function project(x, y, z) {
      const xx = x * cy + z * sy;
      const zz = -x * sy + z * cy;
      const yy = y * cp - zz * sp;
      const depth = y * sp + zz * cp;
      const k = 650 / (650 - depth);
      return [400 + xx * k, 265 + yy * k, depth];
    }
    function pointAt(lat, lon) {
      return project(81 * Math.sin(lat) * Math.sin(lon),
        108 * Math.cos(lat), 66 * Math.sin(lat) * Math.cos(lon));
    }
    for (let i = 1; i < 12; i++) {
      const lat = Math.PI * i / 12;
      const row = [];
      for (let j = 0; j <= 64; j++) row.push(pointAt(lat, j / 64 * tau));
      path(g, row, cream(.28));
      for (let j = 0; j < 64; j += 4) {
        const p = row[j];
        if (p[2] > 0) dot(g, p[0], p[1], 2.4, orange(.58 + p[2] / 220));
      }
    }
    for (let j = 0; j < 12; j++) {
      const row = [];
      for (let i = 0; i <= 48; i++) row.push(pointAt(Math.PI * i / 48, j / 12 * tau));
      path(g, row, cream(.28));
    }
    function facePoint(x, y) {
      return project(x, y, 66 * Math.sqrt(Math.max(0, 1 - x * x / (81 * 81) - y * y / (108 * 108))) + 1);
    }
    const blink = 1 - .92 * Math.pow(Math.max(0, Math.cos(t * 1.15)), 36);
    for (const x of [-25, 25]) {
      const eye = [];
      for (let i = 0; i <= 16; i++) {
        const a = tau * i / 16;
        eye.push(facePoint(x + Math.cos(a) * 6, 4 + Math.sin(a) * 2.4 * blink));
      }
      path(g, eye, orange(.94), 1.4);
    }
    path(g, [facePoint(0, 12), facePoint(-5, 31), facePoint(5, 31)], orange(.9), 1.5);
    const smile = [];
    for (let i = 0; i <= 20; i++) {
      const p = i / 20;
      smile.push(facePoint(-20 + p * 40, 48 + Math.sin(p * Math.PI) * (5 + Math.sin(t * .6))));
    }
    path(g, smile, orange(.95), 1.6);
    const neckL = facePoint(-22, 100), neckR = facePoint(22, 100);
    path(g, [neckL, [375, 382], [310, 407]], cream(.44), 1.5);
    path(g, [neckR, [423, 382], [485, 407]], cream(.44), 1.5);
    path(g, [[312, 399], [345, 385], [398, 402], [448, 384], [484, 399]], cream(.22));

    // Light travels around the first-frame registration border.
    const edges = [428, 250, 428, 250];
    for (let i = 0; i < 3; i++) {
      let d = (t * 72 + i * 452) % 1356;
      let x = 186, y = 152;
      if (d < edges[0]) x += d;
      else if ((d -= edges[0]) < edges[1]) { x = 614; y += d; }
      else if ((d -= edges[1]) < edges[2]) { x = 614 - d; y = 402; }
      else { d -= edges[2]; y = 402 - d; }
      dot(g, x, y, 3.5, orange(.85));
    }
    const scanY = 158 + ((t * .09) % 1) * 238;
    path(g, [[194, scanY], [606, scanY]], orange(.10));
    for (const [x, y, dx, dy] of [[214, 176, 25, 25], [586, 176, -25, 25], [214, 378, 25, -25], [586, 378, -25, -25]])
      path(g, [[x + dx, y], [x, y], [x, y + dy]], orange(.56), 1.4);
    g.font = '500 10px "Geist Mono",monospace';
    g.textAlign = 'left';
    g.fillStyle = cream(.38); g.fillText('IDENTITY / 01', 217, 202);
    g.fillStyle = orange(.8); g.fillText('LOCAL', 550, 202);
    g.fillStyle = cream(.34); g.fillText('FIRST FRAME', 218, 369);

    for (let i = 0; i <= 40; i++) {
      const x = 184 + i * 11;
      path(g, [[x, 484], [x, i % 5 ? 489 : 496]], cream(.22));
    }
    path(g, [[184, 484], [627, 484]], cream(.22));
    const playX = 184 + ((1 - Math.cos(t * .55)) / 2) * 443;
    path(g, [[184, 484], [playX, 484]], orange(.68), 1.5);
    path(g, [[playX, 473], [playX, 498]], orange(.95), 1.5);
    g.fillStyle = orange(.95);
    g.beginPath();g.moveTo(playX - 5, 470);g.lineTo(playX, 476);g.lineTo(playX + 5, 470);g.closePath();g.fill();
    g.textAlign = 'center';
    g.font = '500 11px "Geist Mono",monospace';g.fillStyle = cream(.5);g.fillText('LOCAL.FRAMES', 400, 537);
    g.font = '500 9px "Geist Mono",monospace';g.fillStyle = orange(.55);g.fillText('TEXT · IMAGE · MOTION', 400, 561);
    g.restore();
    if (!st.ready) {
      const fallback = st.el.querySelector('img');
      if (fallback) fallback.hidden = true;
      st.el.dataset.h3Motion = 'ready';
      st.ready = true;
    }
  }
  function active() { return [...states].some(st => st.visible && st.w > 0 && st.h > 0); }
  function kick() {
    if (!raf && !document.hidden && !reduced.matches && active()) raf = requestAnimationFrame(tick);
  }
  function tick(now) {
    raf = 0;
    if (document.hidden || reduced.matches || !active()) return;
    if (now - last >= 32) {
      last = now;
      states.forEach(st => {
        if (!st.visible) return;
        st.mx += (st.tx - st.mx) * .09;
        st.my += (st.ty - st.my) * .09;
        render(st, now / 1000);
      });
    }
    kick();
  }
  function setup(el) {
    const canvas = el.querySelector('canvas');
    if (!canvas) return;
    const g = canvas.getContext('2d');
    if (!g) return;
    const st = { el, canvas, g, w: 0, h: 0, visible: false, ready: false, tx: 0, ty: 0, mx: 0, my: 0 };
    states.add(st);
    const resize = () => {
      const rect = el.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      st.w = rect.width;st.h = rect.height;
      if (st.w < 1 || st.h < 1) return;
      canvas.width = Math.round(st.w * dpr);canvas.height = Math.round(st.h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      render(st, reduced.matches ? 2 : performance.now() / 1000);
      kick();
    };
    new ResizeObserver(resize).observe(el);
    new IntersectionObserver(entries => {
      st.visible = entries[0].isIntersecting;
      if (st.visible) render(st, reduced.matches ? 2 : performance.now() / 1000);
      kick();
    }, { rootMargin: '60px' }).observe(el);
    el.addEventListener('pointermove', event => {
      const box = el.getBoundingClientRect();
      st.tx = (event.clientX - box.left) / box.width * 2 - 1;
      st.ty = (event.clientY - box.top) / box.height * 2 - 1;
    }, { passive: true });
    el.addEventListener('pointerleave', () => { st.tx = 0;st.ty = 0; });
    resize();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && raf) { cancelAnimationFrame(raf);raf = 0; }
    else { last = 0;kick(); }
  });
  reduced.addEventListener('change', () => {
    if (raf) { cancelAnimationFrame(raf);raf = 0; }
    states.forEach(st => render(st, 2));last = 0;kick();
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => elements.forEach(setup));
  else elements.forEach(setup);
})();
