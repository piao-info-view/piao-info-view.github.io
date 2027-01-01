// Generative cover figures for the guide index (Canvas 2D, one loop for all visible cards).
const ACC = '240,118,40', FG = '22,24,32', CY = '0,168,162';
const TAU = Math.PI * 2;
const rgba = (c, a) => `rgba(${c},${a})`;

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

const draw = {
  card(c, t, w, h, k) {
    const a = Math.sin(t * .8) * .9 * (1 + k * .3), cw = w * .42, ch = cw * .63, cx = w / 2, cy = h / 2;
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => {
      const X = x * cw / 2 * Math.cos(a), Z = x * cw / 2 * Math.sin(a), Y = y * ch / 2 - Z * .12;
      const s = 600 / (600 + Z * 2); return [cx + X * s, cy + Y * s];
    });
    c.fillStyle = rgba(ACC, .12 + .1 * Math.abs(Math.cos(a))); c.strokeStyle = rgba(ACC, .9); c.lineWidth = 1.5;
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fill(); c.stroke();
    const L = (u, v) => [pts[0][0] + (pts[1][0] - pts[0][0]) * u + (pts[3][0] - pts[0][0]) * v, pts[0][1] + (pts[1][1] - pts[0][1]) * u + (pts[3][1] - pts[0][1]) * v];
    c.fillStyle = rgba(FG, .85); const q = [L(.1, .3), L(.25, .3), L(.25, .52), L(.1, .52)];
    c.beginPath(); q.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.fill();
    c.strokeStyle = rgba(FG, .5); c.lineWidth = 1;
    for (let i = 0; i < 4; i++) { const p = L(.1 + i * .2, .78), p2 = L(.25 + i * .2, .78); c.beginPath(); c.moveTo(...p); c.lineTo(...p2); c.stroke(); }
  },
  sms(c, t, w, h, k) {
    const cx = w * .35, cy = h * .55;
    rr(c, cx - 16, cy - 30, 32, 60, 7); c.strokeStyle = rgba(FG, .8); c.lineWidth = 1.5; c.stroke();
    for (let i = 0; i < 5; i++) {
      const p = ((t * .5 + i / 5) % 1), r = 30 + p * w * .45;
      c.strokeStyle = rgba(ACC, (1 - p) * .8); c.beginPath(); c.arc(cx, cy, r, -.6, .6); c.stroke();
    }
    for (let i = 0; i < 6; i++) { const x = w * .62 + i * 18, on = (Math.floor(t * 3 + k * 3) % 6) >= i; rr(c, x, cy - 10, 12, 20, 3); c.fillStyle = on ? rgba(ACC, .9) : rgba(FG, .12); c.fill(); }
  },
  chip(c, t, w, h) {
    const n = 7, s = Math.min(w, h) * .09, ox = w / 2 - n * s / 2, oy = h / 2 - n * s / 2;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const d = Math.hypot(i - 3, j - 3), v = .5 + .5 * Math.sin(t * 3 - d * 1.2);
      c.fillStyle = (i > 1 && i < 5 && j > 1 && j < 5) ? rgba(ACC, .25 + v * .7) : rgba(FG, .05 + v * .2);
      rr(c, ox + i * s + 2, oy + j * s + 2, s - 4, s - 4, 3); c.fill();
    }
    c.strokeStyle = rgba(ACC, .5); c.lineWidth = 1;
    for (let i = 0; i < 4; i++) { const y = oy + (i * 2 + .5) * s; c.beginPath(); c.moveTo(ox - 40, y); c.lineTo(ox, y); c.moveTo(ox + n * s, y); c.lineTo(ox + n * s + 40, y); c.stroke(); }
  },
  globe(c, t, w, h, k) {
    const R = Math.min(w, h) * .36, cx = w / 2, cy = h / 2, rot = t * (.35 + k * .6);
    for (let la = -80; la <= 80; la += 10) for (let lo = 0; lo < 360; lo += 8) {
      const phi = la * Math.PI / 180, th = lo * Math.PI / 180 + rot;
      const x = Math.cos(phi) * Math.sin(th), z = Math.cos(phi) * Math.cos(th), y = Math.sin(phi);
      if (z < -.1) continue;
      const land = Math.sin(lo * .09 + la * .05) + Math.cos(la * .11 - lo * .04) > .6;
      c.fillStyle = land ? rgba(ACC, .4 + z * .6) : rgba(FG, .08 + z * .25);
      c.fillRect(cx + x * R - 1, cy - y * R - 1, land ? 2.4 : 1.6, land ? 2.4 : 1.6);
    }
    const a = t * 1.1, px = cx + Math.sin(a) * R * .7, py = cy - Math.cos(a * .7) * R * .3;
    c.fillStyle = rgba(CY, 1); c.beginPath(); c.arc(px, py, 3.5, 0, TAU); c.fill();
    c.strokeStyle = rgba(CY, .4); c.beginPath(); c.arc(px, py, 8 + 6 * Math.sin(t * 4), 0, TAU); c.stroke();
  },
  rays(c, t, w, h, k) {
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .38;
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * TAU + t * .15, l = R * (.45 + .55 * Math.abs(Math.sin(i * 1.7 + t * (1 + k))));
      c.strokeStyle = rgba(ACC, .25 + .6 * (l / R)); c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12); c.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); c.stroke();
    }
    c.fillStyle = rgba(FG, .95); c.beginPath(); c.arc(cx, cy, 8, 0, TAU); c.fill();
  },
  exit(c, t, w, h) {
    const nodes = [[.15, .5], [.32, .3], [.32, .7], [.5, .5], [.68, .38], [.85, .5]].map(([x, y]) => [x * w, y * h]);
    const E = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [4, 5]];
    c.strokeStyle = rgba(FG, .18); c.lineWidth = 1;
    E.forEach(([a, b]) => { c.beginPath(); c.moveTo(...nodes[a]); c.lineTo(...nodes[b]); c.stroke(); });
    const path = [0, (Math.floor(t / 2) % 2) ? 1 : 2, 3, 4, 5], p = (t * .6) % 1, seg = p * 4, i = Math.floor(seg), f = seg - i;
    const A = nodes[path[i]], B = nodes[path[i + 1]];
    c.fillStyle = rgba(ACC, 1); c.beginPath(); c.arc(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, 4, 0, TAU); c.fill();
    nodes.forEach((n, j) => { c.fillStyle = j === 5 ? rgba(ACC, 1) : rgba(FG, .7); c.beginPath(); c.arc(n[0], n[1], j === 5 ? 7 : 4, 0, TAU); c.fill(); });
    c.strokeStyle = rgba(ACC, .6); c.beginPath(); c.arc(nodes[5][0], nodes[5][1], 13 + Math.sin(t * 3) * 2, 0, TAU); c.stroke();
  },
  proxy(c, t, w, h, k) {
    const bx = [.16, .5, .84].map(x => x * w), y = h / 2;
    c.strokeStyle = rgba(FG, .15); c.lineWidth = 1; c.beginPath(); c.moveTo(bx[0], y); c.lineTo(bx[2], y); c.stroke();
    for (let i = 0; i < 14; i++) {
      const p = (t * (.25 + k * .3) + i / 14) % 1, x = bx[0] + (bx[2] - bx[0]) * p, yy = y + Math.sin(p * TAU * 2 + i) * 14 * Math.sin(p * Math.PI);
      c.fillStyle = p > .5 ? rgba(CY, .9) : rgba(ACC, .9); c.fillRect(x - 2, yy - 2, 4, 4);
    }
    bx.forEach((x, i) => { rr(c, x - 26, y - 20, 52, 40, 8); c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = i === 1 ? rgba(ACC, .9) : rgba(FG, .5); c.stroke(); });
  },
  stack(c, t, w, h) {
    const n = 4, p = (t * .5) % 1;
    for (let i = n - 1; i >= 0; i--) {
      let o = i - p; let x = w / 2 - 70 + o * 12, y = h / 2 - 34 - o * 12, a = 1 - o / n;
      if (i === 0) { x += p * 120; a = 1 - p; }
      rr(c, x, y, 140, 76, 10); c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = rgba(i === 0 ? ACC : FG, a * .8); c.lineWidth = 1.2; c.stroke();
      c.fillStyle = rgba(FG, a * .6); c.beginPath(); c.arc(x + 20, y + 22, 8, 0, TAU); c.fill(); c.fillRect(x + 36, y + 18, 60, 7);
    }
  },
  morph(c, t, w, h) {
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .3, m = .5 + .5 * Math.sin(t * 1.2), N = 120;
    c.beginPath();
    for (let i = 0; i <= N; i++) {
      const a = i / N * TAU, ci = [Math.cos(a), Math.sin(a)];
      const sq = Math.max(Math.abs(ci[0]), Math.abs(ci[1])), s = [ci[0] / sq, ci[1] / sq];
      const x = cx + R * (ci[0] * (1 - m) + s[0] * .85 * m), y = cy + R * (ci[1] * (1 - m) + s[1] * .85 * m);
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.strokeStyle = rgba(ACC, .9); c.lineWidth = 1.6; c.stroke();
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + t * .3; c.fillStyle = rgba(FG, .4); c.fillRect(cx + Math.cos(a) * R * 1.35, cy + Math.sin(a) * R * 1.35, 2, 2); }
  },
  torus(c, t, w, h, k) {
    const cols = 48, rows = 22, cw = w / cols, ch = h / rows, A = t * (.8 + k), B = t * (.4 + k * .5);
    const out = new Array(cols * rows).fill(-1), zb = new Float32Array(cols * rows), chars = '.,-~:;=!*#$@';
    for (let j = 0; j < TAU; j += .12) for (let i = 0; i < TAU; i += .04) {
      const sinI = Math.sin(i), cosJ = Math.cos(j), sinA = Math.sin(A), sinJ = Math.sin(j), cosA = Math.cos(A), h2 = cosJ + 2, D = 1 / (sinI * h2 * sinA + sinJ * cosA + 5), cosI = Math.cos(i), cosB = Math.cos(B), sinB = Math.sin(B), tt = sinI * h2 * cosA - sinJ * sinA;
      const x = Math.floor(cols / 2 + cols * .3 * D * (cosI * h2 * cosB - tt * sinB)), y = Math.floor(rows / 2 + rows * .55 * D * (cosI * h2 * sinB + tt * cosB));
      const N = Math.floor(8 * ((sinJ * sinA - sinI * cosJ * cosA) * cosB - sinI * cosJ * sinA - sinJ * cosA - cosI * cosJ * sinB));
      const o = x + cols * y;
      if (y >= 0 && y < rows && x >= 0 && x < cols && D > zb[o]) { zb[o] = D; out[o] = Math.max(0, N); }
    }
    c.font = `${Math.ceil(ch)}px "Geist Mono",monospace`; c.textBaseline = 'top';
    for (let o = 0; o < out.length; o++) if (out[o] >= 0) { c.fillStyle = out[o] > 6 ? rgba(ACC, 1) : rgba(FG, .25 + out[o] / 14); c.fillText(chars[out[o]], (o % cols) * cw, Math.floor(o / cols) * ch); }
  },
  wave(c, t, w, h, k) {
    const L = 16;
    for (let l = 0; l < L; l++) {
      const y0 = h * .2 + l * (h * .65 / L);
      c.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const u = x / w, env = Math.exp(-Math.pow((u - .5) * 3.2, 2));
        const y = y0 - env * (18 + 14 * k) * (Math.sin(u * 14 + t * 2 + l * .7) * .5 + .5) * (Math.sin(l * 1.3 + t) * .5 + .8);
        x ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.strokeStyle = l % 4 === 0 ? rgba(ACC, .9) : rgba(FG, .35); c.lineWidth = 1.2; c.fillStyle = '#ffffff'; c.lineTo(w, h); c.lineTo(0, h); c.fill(); c.stroke();
    }
  },
  radar(c, t, w, h) {
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .4, a = t * 1.3;
    c.strokeStyle = rgba(FG, .14); c.lineWidth = 1;
    for (let i = 1; i <= 4; i++) { c.beginPath(); c.arc(cx, cy, R * i / 4, 0, TAU); c.stroke(); }
    const g = c.createConicGradient(a - .9, cx, cy); g.addColorStop(0, rgba(ACC, 0)); g.addColorStop(.14, rgba(ACC, .45)); g.addColorStop(.145, rgba(ACC, 0));
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
    [[.3, .5], [1.9, .8], [3.1, .4], [4.2, .7], [5.3, .55], [2.6, .25], [.9, .9], [4.9, .3]].forEach(([ang, d]) => {
      const diff = ((a % TAU) - ang + TAU) % TAU, v = Math.max(0, 1 - diff / 2.5);
      c.fillStyle = rgba(ACC, .15 + v * .85); c.beginPath(); c.arc(cx + Math.cos(ang) * R * d, cy + Math.sin(ang) * R * d, 3 + v * 2, 0, TAU); c.fill();
    });
  },
  node(c, t, w, h) {
    const N = 11, P = [];
    for (let i = 0; i < N; i++) P.push([w * (.12 + .76 * ((i * .618) % 1)), h * (.2 + .6 * ((i * .382 + .1) % 1)) + Math.sin(t + i) * 5]);
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); if (d < w * .26) { c.strokeStyle = rgba(FG, .14 * (1 - d / (w * .26)) + .04); c.beginPath(); c.moveTo(...P[i]); c.lineTo(...P[j]); c.stroke(); } }
    const hop = Math.floor(t * 1.5) % N;
    P.forEach((p, i) => { c.fillStyle = i === hop ? rgba(ACC, 1) : rgba(FG, .6); c.beginPath(); c.arc(p[0], p[1], i === hop ? 5 : 3, 0, TAU); c.fill(); });
  },
  frames(c, t, w, h, k) {
    const fw = w * .26, fh = fw * .62, gap = 12, off = (t * (30 + k * 50)) % (fw + gap), y = h / 2 - fh / 2;
    for (let i = -1; i < 5; i++) {
      const x = i * (fw + gap) - off + 10;
      rr(c, x, y, fw, fh, 8); c.fillStyle = '#f3f4f8'; c.fill(); c.strokeStyle = rgba(FG, .25); c.stroke();
      const hue = (i + Math.floor((t * (30 + k * 50)) / (fw + gap))) % 3;
      const g = c.createLinearGradient(x, y, x + fw, y + fh); g.addColorStop(0, rgba([ACC, CY, FG][hue], .45)); g.addColorStop(1, rgba(ACC, 0));
      c.fillStyle = g; rr(c, x + 6, y + 6, fw - 12, fh - 12, 5); c.fill();
    }
    c.fillStyle = rgba(FG, .3); for (let x = 0; x < w; x += 14) { c.fillRect(x - off * .5 % 14, y - 14, 7, 5); c.fillRect(x - off * .5 % 14, y + fh + 9, 7, 5); }
  },
  vm(c, t, w, h, k) {
    const ox = w * .12, oy = h * .16, ow = w * .5, oh = h * .68, ix = ox + ow * .2, iy = oy + oh * .28, iw = ow * .6, ih = oh * .52;
    rr(c, ox, oy, ow, oh, 12); c.strokeStyle = rgba(FG, .35); c.lineWidth = 1.2; c.stroke();
    rr(c, ix, iy, iw, ih, 9); c.fillStyle = rgba(ACC, .1 + .08 * k); c.fill(); c.strokeStyle = rgba(ACC, .9); c.lineWidth = 1.6; c.stroke();
    const cy = iy + ih / 2, ex = w * .88;
    c.strokeStyle = rgba(CY, .55); c.beginPath(); c.moveTo(ix + iw, cy); c.lineTo(ex, cy); c.stroke();
    c.strokeStyle = rgba(CY, .9); c.beginPath(); c.arc(ex, cy, 12, 0, TAU); c.stroke();
    for (let i = 0; i < 3; i++) { const p = (t * (.5 + k * .5) + i / 3) % 1; c.fillStyle = rgba(CY, 1 - p * .5); c.fillRect(ix + iw + (ex - 12 - ix - iw) * p - 2, cy - 2, 4, 4); }
    const bx = ix + iw / 2, by = iy + ih, ly = oy + oh + h * .1;
    c.setLineDash([3, 4]); c.strokeStyle = rgba(FG, .3); c.beginPath(); c.moveTo(bx, by); c.lineTo(bx, ly); c.stroke(); c.setLineDash([]);
    const s = 6 + Math.sin(t * 3) * 1.5, my = (by + ly) / 2 + 6;
    c.strokeStyle = 'rgba(230,60,60,.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx - s, my - s); c.lineTo(bx + s, my + s); c.moveTo(bx + s, my - s); c.lineTo(bx - s, my + s); c.stroke();
  },
  lens(c, t, w, h, k) {
    const rows = 11, top = h * .13, gap = h * .74 / (rows - 1), x0 = w * .12, x1 = w * .88, R = Math.min(w, h) * (.2 + k * .03), segs = [];
    for (let r = 0; r < rows; r++) {
      let x = x0 + ((r * 37) % 5) * w * .03;
      for (let j = 0; j < 7; j++) { const len = w * (.04 + ((r * 7 + j * 13) % 9) * .013); if (x + len > x1) break; segs.push([x, top + r * gap, len]); x += len + w * .02; }
    }
    const bars = () => { c.beginPath(); segs.forEach(([x, y, l]) => { c.moveTo(x, y); c.lineTo(x + l, y); }); c.stroke(); };
    c.lineCap = 'round'; c.strokeStyle = rgba(FG, .15); c.lineWidth = 2; bars();
    const lx = w * (.5 + .28 * Math.sin(t * .55)), ly = h * (.5 + .24 * Math.sin(t * .9 + 1));
    const hits = [[.28, 2], [.66, 5], [.4, 8]].map(([u, r]) => [w * u, top + r * gap]);
    c.setLineDash([3, 5]); c.strokeStyle = rgba(CY, .6); c.lineWidth = 1.2; c.beginPath(); hits.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); c.setLineDash([]);
    c.save(); c.beginPath(); c.arc(lx, ly, R, 0, TAU); c.clip();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(lx - R, ly - R, R * 2, R * 2);
    c.strokeStyle = rgba(ACC, .95); c.lineWidth = 3.4; bars(); c.restore();
    hits.forEach(([x, y]) => { const v = Math.max(0, 1 - Math.hypot(x - lx, y - ly) / (R * 1.5)); c.fillStyle = rgba(CY, .45 + v * .55); c.beginPath(); c.arc(x, y, 3 + v * 2.5, 0, TAU); c.fill(); });
    c.strokeStyle = rgba(FG, .8); c.lineWidth = 1.6; c.beginPath(); c.arc(lx, ly, R, 0, TAU); c.stroke();
    const e = R * .7071; c.lineWidth = 4; c.beginPath(); c.moveTo(lx + e, ly + e); c.lineTo(lx + e + R * .5, ly + e + R * .5); c.stroke(); c.lineCap = 'butt';
  },
  team(c, t, w, h, k) {
    const cx = w / 2, cy = h / 2, m = Math.min(w, h), bw = m * .36, bh = m * .24, s = m * .085, step = t * (.7 + k * .4), on = Math.floor(step) % 4, p = step % 1;
    const bots = [[.17, .24], [.83, .24], [.83, .76], [.17, .76]].map(([u, v]) => [w * u, h * v]);
    c.setLineDash([3, 5]); c.strokeStyle = rgba(FG, .2); c.lineWidth = 1;
    bots.forEach(b => { c.beginPath(); c.moveTo(cx, cy); c.lineTo(...b); c.stroke(); }); c.setLineDash([]);
    const b = bots[on], q = p < .5 ? p * 2 : 2 - p * 2;
    c.fillStyle = rgba(ACC, 1); rr(c, cx + (b[0] - cx) * q - 4, cy + (b[1] - cy) * q - 3, 8, 6, 2); c.fill();
    rr(c, cx - bw / 2, cy - bh / 2, bw, bh, bh * .4); c.fillStyle = 'rgba(255,255,255,.9)'; c.fill(); c.strokeStyle = rgba(FG, .7); c.lineWidth = 1.5; c.stroke();
    for (let i = 0; i < 3; i++) { c.fillStyle = rgba(ACC, .3 + .7 * Math.max(0, Math.sin(t * 4 - i * .8))); c.beginPath(); c.arc(cx + (i - 1) * bw * .2, cy, m * .017, 0, TAU); c.fill(); }
    bots.forEach(([x, y], i) => {
      const a = i === on;
      c.strokeStyle = a ? rgba(ACC, 1) : rgba(FG, .5); c.lineWidth = a ? 1.8 : 1.2;
      c.beginPath(); c.moveTo(x, y - s); c.lineTo(x, y - s * 1.45); c.stroke();
      c.fillStyle = a ? rgba(ACC, 1) : rgba(FG, .5); c.beginPath(); c.arc(x, y - s * 1.55, 2.4, 0, TAU); c.fill();
      rr(c, x - s, y - s, s * 2, s * 2, s * .45); c.fillStyle = a ? rgba(ACC, .2) : 'rgba(255,255,255,.75)'; c.fill(); c.stroke();
      const blink = a && Math.sin(t * 5) > .9 ? .25 : 1; c.fillStyle = a ? rgba(ACC, 1) : rgba(FG, .6);
      [-.42, .42].forEach(d => { c.beginPath(); c.ellipse(x + d * s, y - s * .08, s * .15, s * .2 * blink, 0, 0, TAU); c.fill(); });
    });
  },
  craft(c, t, w, h, k) {
    const m = Math.min(w, h), ww = w * .32, wh = h * .5, y0 = h * .25, lx = w * .1, rx = w * .58, bar = wh * .13;
    const blocks = [[.08, .22, .84, .16], [.08, .46, .38, .44], [.54, .48, .38, .07], [.54, .62, .3, .07], [.54, .76, .36, .07]];
    const win = (x, col, a) => { rr(c, x, y0, ww, wh, 9); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill(); c.strokeStyle = rgba(col, a); c.lineWidth = 1.4; c.stroke(); c.beginPath(); c.moveTo(x, y0 + bar); c.lineTo(x + ww, y0 + bar); c.strokeStyle = rgba(col, a * .5); c.stroke(); };
    win(lx, FG, .45); win(rx, CY, .9);
    c.setLineDash([3, 4]); c.strokeStyle = rgba(FG, .4); c.lineWidth = 1;
    blocks.forEach(([u, v, bw, bh]) => { rr(c, lx + ww * u, y0 + wh * v, ww * bw, wh * bh, 3); c.stroke(); }); c.setLineDash([]);
    const cyc = (t * (.35 + k * .25)) % 1, built = Math.min(blocks.length, Math.floor(cyc * 1.6 * blocks.length));
    blocks.slice(0, built).forEach(([u, v, bw, bh], i) => { rr(c, rx + ww * u, y0 + wh * v, ww * bw, wh * bh, 3); c.fillStyle = i ? rgba(FG, .55) : rgba(FG, .85); c.fill(); });
    if (built > 0) { rr(c, rx + ww * .12, y0 + wh * .26, ww * .22, wh * .08, 3); c.fillStyle = rgba(ACC, 1); c.fill(); }
    if (cyc > .62) { const sx = rx + ww * Math.min(1, (cyc - .62) / .3); c.strokeStyle = rgba(ACC, .9); c.lineWidth = 2; c.beginPath(); c.moveTo(sx, y0 + bar); c.lineTo(sx, y0 + wh); c.stroke(); }
    const ax = lx + ww + 8, bx = rx - 8, my = y0 + wh * .5, lift = m * .12;
    c.strokeStyle = rgba(ACC, .5); c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(ax, my - 6); c.quadraticCurveTo((ax + bx) / 2, my - lift, bx, my - 6); c.stroke();
    c.setLineDash([3, 4]); c.beginPath(); c.moveTo(bx, my + 6); c.quadraticCurveTo((ax + bx) / 2, my + lift, ax, my + 6); c.stroke(); c.setLineDash([]);
    const p = (t * .8) % 1, top = Math.floor(t * .8) % 2 === 0, q = top ? p : 1 - p, sg = top ? -1 : 1, px = ax + (bx - ax) * q, py = my + sg * (6 + (lift - 6) * 2 * q * (1 - q));
    c.fillStyle = rgba(ACC, 1); c.beginPath(); c.arc(px, py, 3.2, 0, TAU); c.fill();
    const ok = cyc > .92 ? 1 : 0, cx = rx + ww - 14, cy = y0 + wh + 18;
    c.strokeStyle = rgba(CY, .35 + ok * .65); c.lineWidth = 2.4; c.beginPath(); c.moveTo(cx - 7, cy); c.lineTo(cx - 2, cy + 5); c.lineTo(cx + 8, cy - 6); c.stroke();
    [.22, .34, .5].forEach((s, i) => { const dw = ww * s * .5, dh = 10 + i * 2; rr(c, lx + i * (ww * .36), y0 + wh + 12, dw, dh, 2); c.strokeStyle = rgba(FG, .3); c.lineWidth = 1; c.stroke(); });
  },
  grid(c, t, w, h, k) {
    const s = 16;
    for (let x = s; x < w; x += s) for (let y = s; y < h; y += s) {
      const d = Math.hypot(x - w / 2, y - h / 2), v = .5 + .5 * Math.sin(d * .05 - t * (2 + k * 2));
      c.fillStyle = v > .92 ? rgba(ACC, 1) : rgba(FG, .06 + v * .3); const r = .8 + v * 1.8; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
  },
  aipro(c, t, w, h, k) {
    const m = Math.min(w, h), sp = 1 + k * .8, cyc = (t * .32 * sp) % 1;
    const sx = w * .7, sy = h * .5, sr = m * .25;
    c.strokeStyle = rgba(ACC, .14 + k * .1); c.lineWidth = 1; c.setLineDash([2, 5]);
    c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.stroke(); c.setLineDash([]);
    c.fillStyle = rgba(ACC, .06 + .04 * Math.sin(t * 1.3)); c.beginPath(); c.arc(sx, sy, sr * .62, 0, TAU); c.fill();
    const cw = w * .34, ch = cw * .63, cx = w * .07, cy = h * .3;
    rr(c, cx, cy, cw, ch, 7); c.fillStyle = 'rgba(255,255,255,.9)'; c.fill(); c.strokeStyle = rgba(FG, .78); c.lineWidth = 1.4; c.stroke();
    rr(c, cx, cy, cw, ch * .2, [7, 7, 0, 0]); c.fillStyle = rgba(CY, .16 + k * .08); c.fill();
    const hx = cx + cw * .12, hy = cy + ch * .1;
    c.fillStyle = rgba(FG, .82); c.beginPath(); c.moveTo(hx - 7, hy); c.lineTo(hx, hy - 4); c.lineTo(hx + 7, hy); c.lineTo(hx, hy + 4); c.closePath(); c.fill();
    c.strokeStyle = rgba(FG, .7); c.lineWidth = 1; c.beginPath(); c.moveTo(hx + 5, hy + 1); c.lineTo(hx + 5, hy + 6); c.stroke();
    const ax = cx + cw * .22, ay = cy + ch * .58, ar = ch * .19;
    c.fillStyle = rgba(FG, .12); c.beginPath(); c.arc(ax, ay - ar * .25, ar * .55, 0, TAU); c.fill();
    c.beginPath(); c.arc(ax, ay + ar * 1.05, ar, Math.PI * 1.15, Math.PI * 1.85); c.fill();
    c.strokeStyle = rgba(FG, .5); c.lineWidth = 1;
    rr(c, ax - ar * 1.1, ay - ar * 1.3, ar * 2.2, ar * 2.4, 3); c.stroke();
    for (let i = 0; i < 3; i++) { const lx = cx + cw * .44, ly = cy + ch * (.42 + i * .16); c.strokeStyle = rgba(FG, i ? .25 : .55); c.lineWidth = i ? 1.6 : 2.2; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + cw * (i ? .3 : .42), ly); c.stroke(); }
    const scan = Math.min(1, cyc / .45), scx = cx + cw * scan;
    if (cyc < .45) {
      const g = c.createLinearGradient(scx - 26, 0, scx, 0); g.addColorStop(0, rgba(CY, 0)); g.addColorStop(1, rgba(CY, .35));
      c.fillStyle = g; c.fillRect(Math.max(cx, scx - 26), cy + 1, Math.min(26, scx - cx), ch - 2);
      c.strokeStyle = rgba(CY, .95); c.lineWidth = 1.6; c.beginPath(); c.moveTo(scx, cy - 4); c.lineTo(scx, cy + ch + 4); c.stroke();
    } else {
      const a = Math.min(1, (cyc - .45) * 6), bx = cx + cw - 4, by = cy + ch - 4;
      c.fillStyle = rgba(CY, .9 * a); c.beginPath(); c.arc(bx, by, 9 + 2 * a, 0, TAU); c.fill();
      c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = 2; c.beginPath(); c.moveTo(bx - 4.5, by); c.lineTo(bx - 1, by + 3.5); c.lineTo(bx + 5, by - 3.5); c.stroke();
    }
    const base = h * .72, bw = w * .085, gap = w * .045, x0 = sx - bw * 1.5 - gap, hs = [.17, .34, .27];
    hs.forEach((hh, i) => {
      const x = x0 + i * (bw + gap), grow = .75 + .25 * Math.sin(t * sp * 1.4 - i * .8), bh = m * hh * grow * (i === 1 ? 1 + k * .1 : 1), mid = i === 1;
      rr(c, x, base - bh, bw, bh, [4, 4, 0, 0]);
      c.fillStyle = mid ? rgba(ACC, .28 + k * .12) : rgba(FG, .08); c.fill();
      c.strokeStyle = mid ? rgba(ACC, .95) : rgba(FG, .45); c.lineWidth = mid ? 1.8 : 1.1; c.stroke();
      if (mid) {
        const p = .5 + .5 * Math.sin(t * sp * 3), sy2 = base - bh - 12;
        c.fillStyle = rgba(ACC, .7 + p * .3); c.beginPath();
        for (let j = 0; j < 8; j++) { const r = j % 2 ? 2 : 5.5 + p * 1.5, an = j * Math.PI / 4 - Math.PI / 2; c.lineTo(x + bw / 2 + Math.cos(an) * r, sy2 + Math.sin(an) * r); }
        c.closePath(); c.fill();
        c.font = `600 ${Math.max(10, m * .062)}px ui-monospace, monospace`; c.textAlign = 'center'; c.fillStyle = rgba(FG, .88);
        c.fillText('¥720', x + bw / 2, sy2 - 11);
      }
    });
    c.strokeStyle = rgba(FG, .35); c.lineWidth = 1; c.beginPath(); c.moveTo(x0 - gap * .6, base); c.lineTo(x0 + 3 * bw + 2.6 * gap, base); c.stroke();
    const py = h * .88, px0 = w * .1, px1 = w * .9, N = 4, run = (t * .5 * sp) % (N + 1);
    c.setLineDash([3, 4]); c.strokeStyle = rgba(FG, .22); c.beginPath(); c.moveTo(px0, py); c.lineTo(px1, py); c.stroke(); c.setLineDash([]);
    const done = Math.min(N - 1, run), ex = px0 + (px1 - px0) * done / (N - 1);
    c.strokeStyle = rgba(CY, .85); c.lineWidth = 2; c.beginPath(); c.moveTo(px0, py); c.lineTo(ex, py); c.stroke();
    for (let i = 0; i < N; i++) {
      const x = px0 + (px1 - px0) * i / (N - 1), on = run >= i, last = i === N - 1;
      c.beginPath(); c.arc(x, py, on ? 5.5 : 4.5, 0, TAU);
      c.fillStyle = on ? (last ? rgba(ACC, 1) : rgba(CY, .95)) : 'rgba(255,255,255,.95)'; c.fill();
      c.strokeStyle = on ? (last ? rgba(ACC, 1) : rgba(CY, 1)) : rgba(FG, .4); c.lineWidth = 1.4; c.stroke();
    }
    c.fillStyle = rgba(ACC, 1); c.beginPath(); c.arc(ex, py, 2.5 + Math.sin(t * 6) * .8, 0, TAU); c.fill();
  },
  taotao(c, t, w, h, k) {
    // Seamless 6 s loop; initFigs speeds t on hover, so keep every phase continuous in t.
    const s = Math.min(w / 400, h / 260), p = (t % 6) / 6, rot = p * TAU;
    const PCH = '242,132,96', ROS = '232,102,88';
    const cx = -18, cy = 0, R = 64;
    const circle = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
    const stroke = (col, a, lw) => { c.strokeStyle = rgba(col, a); c.lineWidth = lw; c.stroke(); };

    c.save();
    c.translate(w / 2, h / 2);
    c.scale(s, s);
    c.lineCap = 'round';
    c.lineJoin = 'round';

    // Soft peach aura behind the vinyl record
    const g = c.createRadialGradient(cx, cy, 10, cx, cy, R * 1.48);
    g.addColorStop(0, rgba(PCH, .22 + .1 * k));
    g.addColorStop(.65, rgba(ACC, .08 + .05 * k));
    g.addColorStop(1, rgba(PCH, 0));
    c.fillStyle = g;
    c.fillRect(cx - R * 1.5, cy - R * 1.5, R * 3, R * 3);

    // Left: compact speech bubble (text / speech going in)
    const bx = -172, by = -22, bw = 54, bh = 38;
    c.beginPath();
    c.moveTo(bx + 12, by);
    c.lineTo(bx + bw - 12, by);
    c.arcTo(bx + bw, by, bx + bw, by + 12, 12);
    c.lineTo(bx + bw, by + bh - 12);
    c.arcTo(bx + bw, by + bh, bx + bw - 12, by + bh, 12);
    c.lineTo(bx + 22, by + bh);
    c.lineTo(bx + 10, by + bh + 10);
    c.lineTo(bx + 13, by + bh);
    c.arcTo(bx, by + bh, bx, by + bh - 12, 12);
    c.lineTo(bx, by + 12);
    c.arcTo(bx, by, bx + 12, by, 12);
    c.closePath();
    c.fillStyle = rgba(PCH, .08 + .06 * k);
    c.fill();
    stroke(FG, .78, 1.8);

    // Three animated dots inside the speech bubble
    for (let i = 0; i < 3; i++) {
      const pulse = .5 + .5 * Math.sin(rot * 2 - i * .9);
      circle(bx + 16 + i * 11, by + bh / 2 - pulse * 2.2, 2.5 + pulse * .6);
      c.fillStyle = rgba(i === 1 ? ACC : FG, .45 + pulse * .5);
      c.fill();
    }

    // Input guide line + flowing syllable beads into the record
    c.setLineDash([3, 5]);
    c.beginPath(); c.moveTo(bx + bw + 4, cy); c.lineTo(cx - R - 4, cy);
    stroke(FG, .28, 1.3);
    c.setLineDash([]);
    for (let i = 0; i < 3; i++) {
      const u = (p * 2 + i / 3) % 1;
      const x = (bx + bw + 6) + (cx - R - 8 - (bx + bw + 6)) * u;
      const y = cy + Math.sin(u * TAU) * 4.5;
      const fade = Math.sin(u * Math.PI);
      circle(x, y, 2.6 + fade * 1.1);
      c.fillStyle = rgba(i % 2 ? CY : ACC, .25 + fade * .75);
      c.fill();
    }

    // Center: peach-coloured vinyl record
    circle(cx, cy, R);
    c.fillStyle = rgba(PCH, .16 + .06 * k);
    c.fill();
    stroke(PCH, .92, 2.2);

    // Concentric grooves + rotating light-sheen arcs
    const grooves = [54, 45, 36, 28];
    for (let i = 0; i < grooves.length; i++) {
      const gr = grooves[i];
      circle(cx, cy, gr);
      stroke(FG, .16 + (i % 2) * .05, 1.1);
      // Rotating specular glint on opposite sides of the vinyl
      c.beginPath(); c.arc(cx, cy, gr, rot + i * .35 - .42, rot + i * .35 + .22);
      stroke(PCH, .55 + .2 * k, 1.5);
      c.beginPath(); c.arc(cx, cy, gr, rot + Math.PI + i * .35 - .3, rot + Math.PI + i * .35 + .18);
      stroke(ACC, .35 + .15 * k, 1.2);
    }

    // Center peach-coral label + spindle + rotating marker
    circle(cx, cy, 20);
    c.fillStyle = rgba(PCH, .88);
    c.fill();
    stroke(ROS, .95, 1.5);
    circle(cx, cy, 12.5);
    stroke('255,255,255', .42, 1);
    circle(cx + Math.cos(rot) * 12.5, cy + Math.sin(rot) * 12.5, 2.2);
    c.fillStyle = '#ffffff';
    c.fill();
    circle(cx, cy, 4.4);
    c.fillStyle = '#ffffff';
    c.fill();
    stroke(FG, .55, 1.1);

    // Right: grooves unwinding seamlessly into a multi-strand voice wave
    const xStart = cx + R - 10, xEnd = 178, N = 40;
    const strands = [
      { y0: -26, col: PCH, a: .72, lw: 1.7, amp: 13 + k * 4, freq: 2.0, ph: 0.0 },
      { y0: 0,   col: ACC, a: .96, lw: 2.4, amp: 24 + k * 6, freq: 2.5, ph: 1.1 },
      { y0: 26,  col: CY,  a: .82, lw: 1.8, amp: 15 + k * 4, freq: 2.0, ph: 2.3 }
    ];
    for (let sIdx = 0; sIdx < strands.length; sIdx++) {
      const st = strands[sIdx];
      c.beginPath();
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const x = xStart + (xEnd - xStart) * u;
        // Smoothly unwind from groove y0 to center axis while swelling into a voice wave
        const base = st.y0 * Math.pow(1 - u, 1.8);
        const env = Math.sin(u * Math.PI) * (0.25 + 0.75 * Math.min(1, u * 3));
        const wave = Math.sin(u * TAU * st.freq - rot * 2 + st.ph)
                   * (0.68 + 0.32 * Math.cos(u * TAU * 1.5 + rot + st.ph));
        const y = cy + base + wave * st.amp * env;
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      stroke(st.col, st.a, st.lw);
    }

    // Gentle acoustic output arcs at the right edge
    for (let i = 0; i < 3; i++) {
      const u = (p * 2 + i / 3) % 1;
      const ar = 10 + u * 24;
      const al = Math.sin(u * Math.PI) * (.55 + .25 * k);
      c.beginPath();
      c.arc(xEnd - 12, cy, ar, -.68, .68);
      stroke(i % 2 ? CY : ACC, al, 1.5);
    }

    c.restore();
  },
  voice(c, t, w, h, k) {
    const m = Math.min(w, h), cy = h / 2, mx = w * .125, mr = m * .054, mh = m * .105, gx = w * .49, gw = m * .085, gh = h * .56, sp = 1.6 + k * 1.1;
    c.setLineDash([3, 4]); c.strokeStyle = rgba(FG, .16); c.lineWidth = 1;
    c.beginPath(); c.moveTo(mx + mr * 1.9, cy); c.lineTo(w * .91, cy); c.stroke(); c.setLineDash([]);
    const pulse = .5 + .5 * Math.sin(t * sp * 1.4);
    c.strokeStyle = rgba(CY, .18 + pulse * .25); c.lineWidth = 1.1; c.beginPath(); c.arc(mx, cy - m * .035, mr * (1.85 + pulse * .45), -.85, .85); c.stroke();
    rr(c, mx - mr, cy - mh - m * .02, mr * 2, mh * 1.75, mr); c.fillStyle = rgba(ACC, .1 + k * .08); c.fill(); c.strokeStyle = rgba(FG, .82); c.lineWidth = 1.6; c.stroke();
    c.strokeStyle = rgba(FG, .36); c.lineWidth = 1.1;
    for (let i = -1; i <= 1; i++) { const yy = cy - m * .045 + i * mh * .34; c.beginPath(); c.moveTo(mx - mr * .52, yy); c.lineTo(mx + mr * .52, yy); c.stroke(); }
    c.strokeStyle = rgba(FG, .78); c.lineWidth = 1.5; c.beginPath(); c.arc(mx, cy - m * .01, mr * 1.62, .12, Math.PI - .12);
    c.moveTo(mx, cy + mr * 1.52); c.lineTo(mx, cy + m * .21); c.moveTo(mx - mr * 1.1, cy + m * .21); c.lineTo(mx + mr * 1.1, cy + m * .21); c.stroke();
    c.lineCap = 'round';
    for (let i = 0; i < 11; i++) {
      const u = i / 10, x = w * (.225 + u * .215), env = Math.sin(u * Math.PI * .92 + .12);
      const raw = (.28 + .72 * Math.abs(Math.sin(t * sp * 1.8 - i * .62))) * (.45 + .55 * Math.abs(Math.cos(t * sp * 3.1 + i * 1.9)));
      const a = m * (.035 + env * raw * (.24 + k * .06));
      c.strokeStyle = rgba(FG, .26 + raw * .56); c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, cy - a); c.lineTo(x, cy + a); c.stroke();
    }
    c.lineCap = 'butt';
    const x0 = gx + gw * .65, x1 = w * .905, N = 44;
    const band = (scale, fA, fB, ph, fillCol, strokeCol, lw) => {
      const up = [], dn = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N, x = x0 + (x1 - x0) * u, taper = Math.sin(u * Math.PI);
        const lobe = (.52 + .48 * Math.sin(u * fA - t * sp + ph)) * (.62 + .38 * Math.cos(u * fB + t * sp * .72));
        const a = m * scale * (taper * (.24 + .76 * lobe) + .035 * Math.sin(u * Math.PI));
        const skew = Math.sin(u * 5.2 - t * sp * .85) * m * .018 * taper;
        up.push([x, cy - a + skew]); dn.push([x, cy + a + skew]);
      }
      c.beginPath(); up.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p));
      for (let i = N; i >= 0; i--) c.lineTo(...dn[i]);
      c.closePath(); c.fillStyle = fillCol; c.fill(); c.strokeStyle = strokeCol; c.lineWidth = lw; c.stroke();
    };
    band(.33 + k * .05, 7.5, 13.5, 0, rgba(CY, .16 + k * .07), rgba(CY, .78), 1.35);
    band(.19 + k * .04, 10.5, 17.0, 1.3, rgba(ACC, .24 + k * .09), rgba(ACC, .95), 1.65);
    c.beginPath();
    for (let i = 0; i <= N; i++) {
      const u = i / N, x = x0 + (x1 - x0) * u, y = cy + Math.sin(u * 8.4 - t * sp * 1.25) * m * (.048 + k * .015) * Math.sin(u * Math.PI);
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.strokeStyle = rgba(FG, .55); c.lineWidth = 1.1; c.stroke();
    rr(c, gx - gw / 2, cy - gh / 2, gw, gh, gw / 2); c.fillStyle = 'rgba(255,255,255,.92)'; c.fill(); c.strokeStyle = rgba(CY, .9); c.lineWidth = 1.5; c.stroke();
    for (let i = 0; i < 4; i++) {
      const yy = cy + (i - 1.5) * (gh * .2), v = .5 + .5 * Math.sin(t * sp * 2.4 - i * .9);
      c.fillStyle = i % 2 ? rgba(ACC, .35 + v * .65) : rgba(CY, .35 + v * .65);
      c.beginPath(); c.arc(gx, yy, m * (.013 + v * .008), 0, TAU); c.fill();
    }
  },
  plus(c, t, w, h, k) {
    const m = Math.min(w, h), sp = 1 + k * .8, cyc = (t * .28 * sp) % 1;
    const rx = w * .1, rw = w * .34, ry = h * .14, rh = h * .7, lines = 5, shown = Math.min(lines, Math.floor(cyc * (lines + 2.2)));
    const feed = Math.min(1, cyc * 2.2), top = ry - (1 - feed) * rh * .12;
    c.beginPath(); c.moveTo(rx, top);
    c.lineTo(rx + rw, top); c.lineTo(rx + rw, top + rh);
    const zz = 9; for (let i = zz; i >= 0; i--) c.lineTo(rx + rw * i / zz, top + rh + (i % 2 ? 5 : 0));
    c.closePath(); c.fillStyle = 'rgba(255,255,255,.94)'; c.fill(); c.strokeStyle = rgba(FG, .7); c.lineWidth = 1.3; c.stroke();
    c.strokeStyle = rgba(FG, .82); c.lineWidth = 2.4; c.beginPath(); c.moveTo(rx + rw * .14, top + rh * .12); c.lineTo(rx + rw * .5, top + rh * .12); c.stroke();
    for (let i = 0; i < lines; i++) {
      const y = top + rh * (.27 + i * .13), on = i < shown, last = i === lines - 1;
      if (last) { c.setLineDash([2, 3]); c.strokeStyle = rgba(FG, .3); c.lineWidth = 1; c.beginPath(); c.moveTo(rx + rw * .1, y - rh * .065); c.lineTo(rx + rw * .9, y - rh * .065); c.stroke(); c.setLineDash([]); }
      c.strokeStyle = on ? (last ? rgba(ACC, .95) : rgba(FG, .45)) : rgba(FG, .08); c.lineWidth = last ? 2.6 : 1.6;
      c.beginPath(); c.moveTo(rx + rw * .14, y); c.lineTo(rx + rw * (last ? .42 : .3 + (i % 3) * .08), y); c.stroke();
      if (!last) { c.beginPath(); c.moveTo(rx + rw * .7, y); c.lineTo(rx + rw * .86, y); c.stroke(); }
      else {
        c.font = `700 ${Math.max(11, m * .066)}px ui-monospace, monospace`; c.textAlign = 'right'; c.textBaseline = 'middle';
        c.fillStyle = rgba(ACC, on ? 1 : .35); c.fillText('₱999', rx + rw * .9, y); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      }
    }
    if (shown >= lines) {
      const a = Math.min(1, (cyc * (lines + 2.2) - lines) * 1.4), sx = rx + rw * .74, sy = top + rh * .2, r = m * .07;
      c.save(); c.translate(sx, sy); c.rotate(-.25); c.globalAlpha = a;
      c.strokeStyle = rgba(CY, .95); c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, r * (1.25 - .25 * a), 0, TAU); c.stroke();
      c.lineWidth = 2; c.beginPath(); c.moveTo(-r * .45, 0); c.lineTo(-r * .1, r * .35); c.lineTo(r * .5, -r * .35); c.stroke();
      c.restore();
    }
    const ox = w * .72, oy = h * .5, orr = m * .3, N = 12, cur = Math.floor((t * .9 * sp) % N);
    c.strokeStyle = rgba(FG, .14); c.lineWidth = 1; c.beginPath(); c.arc(ox, oy, orr, 0, TAU); c.stroke();
    const sweep = ((t * .9 * sp) % N) / N;
    c.strokeStyle = rgba(ACC, .85); c.lineWidth = 2.2; c.beginPath(); c.arc(ox, oy, orr, -Math.PI / 2, -Math.PI / 2 + sweep * TAU); c.stroke();
    const ha = -Math.PI / 2 + sweep * TAU, hx = ox + Math.cos(ha) * orr, hy = oy + Math.sin(ha) * orr;
    c.fillStyle = rgba(ACC, 1); c.beginPath(); c.moveTo(hx + Math.cos(ha) * 5, hy + Math.sin(ha) * 5);
    c.lineTo(hx - Math.cos(ha) * 5, hy - Math.sin(ha) * 5); c.lineTo(hx + Math.cos(ha + Math.PI / 2) * 7, hy + Math.sin(ha + Math.PI / 2) * 7); c.closePath(); c.fill();
    for (let i = 0; i < N; i++) {
      const an = -Math.PI / 2 + i / N * TAU, x = ox + Math.cos(an) * orr, y = oy + Math.sin(an) * orr, on = i <= cur;
      c.beginPath(); c.arc(x, y, i === cur ? 4.5 : 3, 0, TAU);
      c.fillStyle = on ? (i === cur ? rgba(ACC, 1) : rgba(CY, .8)) : 'rgba(255,255,255,.95)'; c.fill();
      c.strokeStyle = on ? rgba(i === cur ? ACC : CY, 1) : rgba(FG, .35); c.lineWidth = 1.1; c.stroke();
    }
    const pr = m * (.11 + .012 * Math.sin(t * 2.2 * sp)), pw = pr * .32;
    c.fillStyle = rgba(ACC, .1 + k * .08); c.beginPath(); c.arc(ox, oy, pr * 1.55, 0, TAU); c.fill();
    c.fillStyle = rgba(FG, .86); rr(c, ox - pr, oy - pw / 2, pr * 2, pw, pw / 2); c.fill(); rr(c, ox - pw / 2, oy - pr, pw, pr * 2, pw / 2); c.fill();
    const fs = Math.max(9, m * .046), tag = 'PHILIPPINES · LOWEST';
    c.font = `700 ${fs}px ui-monospace, monospace`; const tw = c.measureText(tag).width + fs * 1.6, th = fs * 2, ty = Math.max(4, oy - orr - th - m * .04);
    c.fillStyle = rgba(ACC, .9 + .1 * Math.sin(t * 2.4)); rr(c, ox - tw / 2, ty, tw, th, th / 2); c.fill();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tag, ox, ty + th / 2); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    const fx = rx + rw, fy = top + rh * .79, tx = ox - orr * 1.02, p = (t * .7 * sp) % 1;
    c.setLineDash([3, 4]); c.strokeStyle = rgba(FG, .22); c.lineWidth = 1; c.beginPath(); c.moveTo(fx + 6, fy); c.quadraticCurveTo((fx + tx) / 2, fy, tx, oy); c.stroke(); c.setLineDash([]);
    const q = 1 - p, bx = q * q * (fx + 6) + 2 * q * p * ((fx + tx) / 2) + p * p * tx, by = q * q * fy + 2 * q * p * fy + p * p * oy;
    c.fillStyle = rgba(CY, .9); c.beginPath(); c.arc(bx, by, 3, 0, TAU); c.fill();
  },
  inbox(c, t, w, h, k) {
    const m = Math.min(w, h), sp = 1 + k * .9, cols = [ACC, CY, FG, ACC, CY];
    const srcX = w * .12, ys = [.18, .34, .5, .66, .82].map(v => h * v);
    const px = w * .5, pw = w * .4, py = h * .14, ph = h * .72;
    rr(c, px, py, pw, ph, 9); c.fillStyle = 'rgba(255,255,255,.93)'; c.fill(); c.strokeStyle = rgba(FG, .72); c.lineWidth = 1.4; c.stroke();
    rr(c, px, py, pw, ph * .13, [9, 9, 0, 0]); c.fillStyle = rgba(FG, .06); c.fill();
    [ACC, '240,190,60', CY].forEach((col, i) => { c.fillStyle = rgba(col, .85); c.beginPath(); c.arc(px + 12 + i * 10, py + ph * .065, 3, 0, TAU); c.fill(); });
    c.strokeStyle = rgba(FG, .12); c.beginPath(); c.moveTo(px + pw * .36, py + ph * .13); c.lineTo(px + pw * .36, py + ph); c.stroke();
    const rows = 5, rh = ph * .87 / rows, phase = (t * .55 * sp) % rows, newest = Math.floor(phase);
    for (let i = 0; i < rows; i++) {
      const y = py + ph * .13 + i * rh + rh / 2, hot = i === 0, col = cols[(i + newest) % 5];
      const slide = hot ? Math.min(1, (phase % 1) * 3) : 1;
      c.globalAlpha = slide;
      c.fillStyle = rgba(col, hot ? .9 : .45); c.beginPath(); c.arc(px + pw * .08, y, m * .022, 0, TAU); c.fill();
      c.strokeStyle = rgba(FG, hot ? .6 : .22); c.lineWidth = hot ? 2 : 1.4;
      c.beginPath(); c.moveTo(px + pw * .14, y - 3); c.lineTo(px + pw * .3, y - 3); c.stroke();
      c.strokeStyle = rgba(FG, .14); c.lineWidth = 1.2; c.beginPath(); c.moveTo(px + pw * .14, y + 4); c.lineTo(px + pw * .26, y + 4); c.stroke();
      if (hot) { c.fillStyle = rgba(ACC, 1); c.beginPath(); c.arc(px + pw * .32, y - 3, 2.6, 0, TAU); c.fill(); }
      c.globalAlpha = 1;
    }
    const tx = px + pw * .42, tw = pw * .52, ty = py + ph * .2;
    for (let i = 0; i < 3; i++) {
      const mine = i === 2, bw = tw * (mine ? .62 : .7 - i * .12), bh = ph * .1, bx = mine ? tx + tw - bw : tx, by = ty + i * ph * .17;
      const rep = mine ? Math.max(0, Math.min(1, ((t * .55 * sp) % 1 - .45) * 4)) : 1;
      c.globalAlpha = rep;
      rr(c, bx, by, bw, bh, [8, 8, mine ? 2 : 8, mine ? 8 : 2]); c.fillStyle = mine ? rgba(CY, .82) : rgba(FG, .08); c.fill();
      c.globalAlpha = 1;
    }
    rr(c, tx, py + ph * .83, tw, ph * .1, 6); c.strokeStyle = rgba(FG, .3); c.lineWidth = 1.1; c.stroke();
    const cur = (t * 2) % 1 < .5; if (cur) { c.strokeStyle = rgba(FG, .7); c.beginPath(); c.moveTo(tx + 8, py + ph * .855); c.lineTo(tx + 8, py + ph * .905); c.stroke(); }
    ys.forEach((y, i) => {
      const col = cols[i], r = m * (.04 + (i === newest ? .006 * Math.sin(t * 6) : 0));
      c.fillStyle = 'rgba(255,255,255,.95)'; c.strokeStyle = rgba(col, .9); c.lineWidth = 1.5;
      c.beginPath();
      if (i % 3 === 0) c.arc(srcX, y, r, 0, TAU); else if (i % 3 === 1) rr(c, srcX - r, y - r, r * 2, r * 2, r * .45); else { for (let j = 0; j < 6; j++) { const an = j * TAU / 6; c.lineTo(srcX + Math.cos(an) * r, y + Math.sin(an) * r); } c.closePath(); }
      c.fill(); c.stroke();
      c.fillStyle = rgba(col, .8); c.beginPath(); c.arc(srcX, y, r * .32, 0, TAU); c.fill();
      const ex = px - 4, ey = py + ph * .13 + rh / 2, cx1 = (srcX + ex) / 2;
      c.strokeStyle = rgba(col, .14 + (i === newest % 5 ? .2 : 0)); c.lineWidth = 1; c.beginPath(); c.moveTo(srcX + r + 3, y); c.bezierCurveTo(cx1, y, cx1, ey, ex, ey); c.stroke();
      const p = ((t * .55 * sp) + i * .37) % 1, q = 1 - p, x0 = srcX + r + 3;
      const bx = q * q * q * x0 + 3 * q * q * p * cx1 + 3 * q * p * p * cx1 + p * p * p * ex, by = q * q * q * y + 3 * q * q * p * y + 3 * q * p * p * ey + p * p * p * ey;
      rr(c, bx - 6, by - 4, 12, 8, [4, 4, 4, 1]); c.fillStyle = rgba(col, .25 + .6 * Math.sin(p * Math.PI)); c.fill();
    });
  },
  mailhub(c, t, w, h, k) {
    const m = Math.min(w, h), sp = 1 + k * .9, cyc = (t * .32 * sp) % 2, who = cyc < 1 ? 0 : 1, ph = cyc % 1;
    const fs = Math.max(9, m * .062), mono = n => `600 ${n}px ui-monospace,Menlo,Consolas,monospace`;
    // @ domain badge with DNS rings
    const dx = w * .14, dy = h * .5, dr = m * .13;
    for (let i = 0; i < 3; i++) { const p = ((t * .5) + i / 3) % 1; c.strokeStyle = rgba(FG, .16 * (1 - p)); c.lineWidth = 1; c.beginPath(); c.arc(dx, dy, dr * (1 + p * .9), 0, TAU); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.96)'; c.strokeStyle = rgba(FG, .75); c.lineWidth = 1.6; c.beginPath(); c.arc(dx, dy, dr, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = rgba(FG, .85); c.font = mono(dr * 1.15); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('@', dx, dy + dr * .04);
    c.font = mono(fs * .8); c.fillStyle = rgba(FG, .5); c.fillText('your.domain', dx, dy + dr + fs * 1.1);
    // two aliases
    const ax = w * .44, aw = w * .2, ah = Math.max(16, h * .13), al = [['claude@', ACC, h * .3], ['codex@', CY, h * .7]];
    al.forEach(([lab, col, y], i) => {
      const on = i === who && ph < .55;
      c.strokeStyle = rgba(col, on ? .55 : .2); c.lineWidth = 1.2; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(dx + dr + 3, dy); c.bezierCurveTo((dx + ax - aw / 2) / 2, dy, (dx + ax - aw / 2) / 2, y, ax - aw / 2, y); c.stroke(); c.setLineDash([]);
      rr(c, ax - aw / 2, y - ah / 2, aw, ah, ah / 2); c.fillStyle = on ? rgba(col, .9) : 'rgba(255,255,255,.95)'; c.fill(); c.strokeStyle = rgba(col, .9); c.lineWidth = 1.4; c.stroke();
      c.font = mono(Math.min(fs, aw / 6.2)); c.fillStyle = on ? '#fff' : rgba(FG, .8); c.fillText(lab, ax, y + 1);
    });
    // one inbox (envelope) with a code card rising out of it
    const ex = w * .7, ew = w * .24, eh = h * .32, ey = h * .56;
    const land = Math.max(0, Math.min(1, (ph - .3) * 4)), rise = Math.max(0, Math.min(1, (ph - .45) * 3));
    const col = al[who][1];
    // code card behind the front of the envelope
    const cw = ew * .86, chh = eh * .9, cx = ex + (ew - cw) / 2, cy = ey - chh * .72 * rise;
    rr(c, cx, cy, cw, chh, 6); c.fillStyle = 'rgba(255,255,255,.98)'; c.fill(); c.strokeStyle = rgba(col, .8); c.lineWidth = 1.3; c.stroke();
    const n = 6, gap = cw * .025, bw = (cw * .86 - gap * (n - 1)) / n, bx0 = cx + cw * .07, by = cy + chh * .16, bh = Math.min(bw * 1.3, chh * .32);
    const shown = Math.floor(Math.max(0, rise * 1.4 - .2) * n), seed = Math.floor(t * .32 * sp / 1);
    for (let i = 0; i < n; i++) {
      const x = bx0 + i * (bw + gap); rr(c, x, by, bw, bh, 3); c.fillStyle = rgba(col, i < shown ? .16 : .05); c.fill();
      if (i < shown) { c.fillStyle = rgba(FG, .88); c.font = mono(bh * .7); c.fillText(String((seed * 7 + i * 3 + who * 5) % 10), x + bw / 2, by + bh / 2 + 1); }
    }
    // envelope front
    c.fillStyle = 'rgba(255,255,255,.97)'; c.strokeStyle = rgba(FG, .72); c.lineWidth = 1.5;
    rr(c, ex, ey, ew, eh, 7); c.fill(); c.stroke();
    c.strokeStyle = rgba(FG, .3); c.lineWidth = 1.1; c.beginPath(); c.moveTo(ex + 3, ey + 3); c.lineTo(ex + ew / 2, ey + eh * .55); c.lineTo(ex + ew - 3, ey + 3); c.stroke();
    c.font = mono(fs * .8); c.fillStyle = rgba(FG, .5); c.fillText('ONE INBOX', ex + ew / 2, ey + eh + fs * 1.1);
    // unread badge
    c.fillStyle = rgba(col, .35 + .6 * land); c.beginPath(); c.arc(ex + ew - 2, ey + 2, m * .03 * (1 + .25 * land), 0, TAU); c.fill();
    // letter travelling from the active alias to the inbox
    if (ph < .45) {
      const p = ph / .45, sx = ax + aw / 2 + 4, sy = al[who][2], tx = ex - 4, ty = ey + eh * .4, mx = (sx + tx) / 2;
      const q = 1 - p, x = q * q * sx + 2 * q * p * mx + p * p * tx, y = q * q * sy + 2 * q * p * (sy + ty) / 2 + p * p * ty;
      c.strokeStyle = rgba(col, .25); c.lineWidth = 1; c.setLineDash([2, 4]); c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(mx, (sy + ty) / 2, tx, ty); c.stroke(); c.setLineDash([]);
      rr(c, x - 8, y - 5.5, 16, 11, 2); c.fillStyle = rgba(col, .9); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 7, y - 4.5); c.lineTo(x, y + 1); c.lineTo(x + 7, y - 4.5); c.stroke();
    }
    c.textAlign = 'start'; c.textBaseline = 'alphabetic';
  },
  blackfri(c, t, w, h, k) {
    // swinging price tag: the regular annual price is struck through and the first-year price drops in; 50% stamp; year-two renewal switch turns off
    const m = Math.min(w, h), sp = 1 + k * .9, cyc = (t * .3 * sp) % 1, fs = Math.max(9, m * .062), mono = n => `600 ${n}px ui-monospace,Menlo,Consolas,monospace`;
    const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3), seg = (a, b) => ease((cyc - a) / (b - a));
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // tag
    const px = w * .3, py = h * .17, tw = w * .38, th = h * .48, sw = Math.sin(t * 1.6 * sp) * .07 * (1 - seg(.55, .9) * .6);
    c.strokeStyle = rgba(FG, .4); c.lineWidth = 1; c.beginPath(); c.moveTo(px, py - h * .12); c.lineTo(px, py); c.stroke(); c.beginPath(); c.arc(px, py - h * .12, 2.5, 0, TAU); c.fillStyle = rgba(FG, .5); c.fill();
    c.save(); c.translate(px, py); c.rotate(sw);
    const x0 = -tw * .5, y0 = th * .12;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(x0 + tw, y0); c.lineTo(x0 + tw, y0 + th); c.lineTo(x0, y0 + th); c.lineTo(x0, y0); c.closePath();
    c.fillStyle = 'rgba(255,255,255,.97)'; c.fill(); c.strokeStyle = rgba(FG, .78); c.lineWidth = 1.5; c.stroke();
    c.fillStyle = rgba(FG, .82); c.fillRect(x0, y0, tw, th * .2);
    c.font = mono(fs * .78); c.fillStyle = '#fff'; c.fillText('BLACK FRIDAY', 0, y0 + th * .1);
    c.beginPath(); c.arc(0, th * .02, 3, 0, TAU); c.fillStyle = rgba(FG, .6); c.fill();
    const oy = y0 + th * .42, ny = y0 + th * .72, strike = seg(.12, .3), drop = seg(.3, .45);
    c.font = mono(fs * 1.05); c.fillStyle = rgba(FG, .5 - strike * .15); c.fillText('¥29,000', 0, oy);
    const ow = c.measureText('¥29,000').width;
    if (strike) { c.strokeStyle = rgba(ACC, .95); c.lineWidth = 2; c.beginPath(); c.moveTo(-ow / 2 - 3, oy); c.lineTo(-ow / 2 - 3 + (ow + 6) * strike, oy); c.stroke(); }
    if (drop) { c.globalAlpha = drop; c.font = mono(fs * 1.45); c.fillStyle = rgba(ACC, 1); c.fillText('¥14,500', 0, ny - (1 - drop) * th * .2); c.globalAlpha = 1; }
    c.font = mono(fs * .62); c.fillStyle = rgba(FG, .45); c.fillText('/ YEAR 1', 0, y0 + th * .9);
    c.restore();
    // 50% stamp
    const sx = w * .76, sy = h * .4, sr = m * .17, st = seg(.42, .55), sc = st ? 1 + (1 - st) * .8 : 0;
    c.strokeStyle = rgba(ACC, .15); c.lineWidth = 1; c.setLineDash([2, 5]); c.beginPath(); c.arc(sx, sy, sr * 1.25, t * .3, t * .3 + TAU); c.stroke(); c.setLineDash([]);
    if (sc) {
      c.save(); c.translate(sx, sy); c.rotate(-.22); c.scale(sc, sc); c.globalAlpha = st;
      c.strokeStyle = rgba(ACC, .95); c.lineWidth = 2.2; c.beginPath(); c.arc(0, 0, sr, 0, TAU); c.stroke();
      c.lineWidth = 1; c.beginPath(); c.arc(0, 0, sr * .82, 0, TAU); c.stroke();
      c.fillStyle = rgba(ACC, .1 + k * .08); c.fill();
      c.font = mono(sr * .62); c.fillStyle = rgba(ACC, 1); c.fillText('50%', 0, -sr * .05);
      c.font = mono(sr * .22); c.fillText('OFF', 0, sr * .45);
      c.restore(); c.globalAlpha = 1;
    }
    // year one / year two timeline with the renewal switch
    const ty = h * .82, lx = w * .08, mx = w * .5, rx = w * .74, bh = Math.max(6, h * .045), fill = seg(.05, .5);
    rr(c, lx, ty - bh / 2, mx - lx, bh, bh / 2); c.fillStyle = rgba(ACC, .14); c.fill();
    rr(c, lx, ty - bh / 2, (mx - lx) * fill, bh, bh / 2); c.fillStyle = rgba(ACC, .9); c.fill();
    const off = seg(.62, .74);
    c.setLineDash([3, 4]); c.strokeStyle = rgba(FG, .35 - off * .22); c.lineWidth = 1.4; c.beginPath(); c.moveTo(mx + 6, ty); c.lineTo(rx - 6, ty); c.stroke(); c.setLineDash([]);
    c.font = mono(fs * .66); c.fillStyle = rgba(FG, .55); c.fillText('YEAR 1', (lx + mx) / 2, ty + bh + fs * .7);
    c.fillStyle = rgba(FG, .4 - off * .2); c.fillText('YEAR 2', (mx + rx) / 2, ty + bh + fs * .7);
    const kw = m * .2, kh = kw * .52, kx = rx + w * .03, ky = ty - kh / 2;
    rr(c, kx, ky, kw, kh, kh / 2); c.fillStyle = off < 1 ? rgba(CY, .85 * (1 - off)) : rgba(FG, .1); c.fill();
    c.strokeStyle = rgba(off > .5 ? FG : CY, .6); c.lineWidth = 1.2; c.stroke();
    const kr = kh * .38, kcx = kx + kh / 2 + (kw - kh) * (1 - off);
    c.beginPath(); c.arc(kcx, ty, kr, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = rgba(FG, .35); c.lineWidth = 1; c.stroke();
    c.font = mono(fs * .58); c.fillStyle = rgba(FG, .5); c.fillText(off > .5 ? 'RENEW OFF' : 'AUTO-RENEW', kx + kw / 2, ty + bh + fs * .7);
    c.textAlign = 'start'; c.textBaseline = 'alphabetic';
  },
  route(c, t, w, h, k) {
    // metro-style learning map: orange main line CARD → NODE → CLAUDE → TEAM, thin branch lines to other paths
    const m = Math.min(w, h), sp = 1 + k * .9, fs = Math.max(8.5, m * .056), mono = n => `600 ${n}px ui-monospace,Menlo,Consolas,monospace`;
    const S = [[.16, .64], [.39, .38], [.62, .64], [.85, .38]].map(([x, y]) => [x * w, y * h]);
    const r = m * .075, seg = (a, b) => { const mx = (a[0] + b[0]) / 2; return [a, [mx, a[1]], [mx, b[1]], b]; };
    const bz = (p, u) => { const q = 1 - u; return [0, 1].map(i => q * q * q * p[0][i] + 3 * q * q * u * p[1][i] + 3 * q * u * u * p[2][i] + u * u * u * p[3][i]); };
    // branches (other paths)
    const B = [[0, .05, .28, CY], [1, .27, .1, FG], [2, .5, .92, CY], [2, .76, .9, FG], [3, .97, .74, CY]];
    c.lineCap = 'round';
    B.forEach(([i, ex, ey, col], j) => {
      const [sx, sy] = S[i], tx = ex * w, ty = ey * h;
      c.strokeStyle = rgba(col, .32); c.lineWidth = 2; c.setLineDash([5, 5]); c.lineDashOffset = -t * 14 * sp * (j % 2 ? 1 : -1);
      c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx, sy + (ty - sy) * .45); c.lineTo(tx, ty); c.stroke(); c.setLineDash([]);
      c.fillStyle = 'rgba(255,255,255,.96)'; c.strokeStyle = rgba(col, .6); c.lineWidth = 1.4; c.beginPath(); c.arc(tx, ty, r * .32, 0, TAU); c.fill(); c.stroke();
    });
    // main line, base + lit part
    const cyc = (t * .22 * sp) % 1.25, u = Math.min(cyc, 1) * 3, lit = Math.floor(u + 1e-6);
    c.strokeStyle = rgba(ACC, .22); c.lineWidth = m * .035;
    c.beginPath(); c.moveTo(S[0][0] - w * .1, S[0][1]); c.lineTo(...S[0]); for (let i = 0; i < 3; i++) { const p = seg(S[i], S[i + 1]); c.bezierCurveTo(...p[1], ...p[2], ...p[3]); } c.stroke();
    c.strokeStyle = rgba(ACC, .95); c.lineWidth = m * .035; c.beginPath(); c.moveTo(...S[0]);
    for (let i = 0; i < 3 && i < u; i++) { const p = seg(S[i], S[i + 1]), e = Math.min(1, u - i), N = 18; for (let s = 1; s <= N; s++) c.lineTo(...bz(p, e * s / N)); }
    c.stroke();
    // traveller
    const ti = Math.min(2, Math.floor(u)), tp = bz(seg(S[ti], S[ti + 1]), Math.min(1, u - ti));
    c.fillStyle = rgba(ACC, .25); c.beginPath(); c.arc(...tp, r * .55 * (1 + .25 * Math.sin(t * 6)), 0, TAU); c.fill();
    c.fillStyle = rgba(ACC, 1); c.beginPath(); c.arc(...tp, r * .24, 0, TAU); c.fill();
    // stations with icons
    const lab = ['CARD', 'NODE', 'CLAUDE', 'TEAM'];
    c.textAlign = 'center'; c.textBaseline = 'middle';
    S.forEach(([x, y], i) => {
      const on = i <= lit, pop = on && i === lit && cyc < 1 ? 1 + .12 * Math.sin(Math.min(1, (u - i) * 4) * Math.PI) : 1, R = r * pop;
      c.fillStyle = on ? rgba(ACC, .95) : 'rgba(255,255,255,.97)'; c.strokeStyle = rgba(ACC, .95); c.lineWidth = 2;
      c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); c.stroke();
      const ink = on ? '#fff' : rgba(FG, .78); c.strokeStyle = ink; c.fillStyle = ink; c.lineWidth = 1.4;
      if (i === 0) { rr(c, x - R * .55, y - R * .36, R * 1.1, R * .72, 2); c.stroke(); c.beginPath(); c.moveTo(x - R * .55, y - R * .1); c.lineTo(x + R * .55, y - R * .1); c.stroke(); }
      if (i === 1) for (let j = -1; j <= 1; j++) { rr(c, x - R * .5, y + j * R * .32 - R * .12, R, R * .24, 1.5); c.stroke(); c.beginPath(); c.arc(x + R * .32, y + j * R * .32, 1, 0, TAU); c.fill(); }
      if (i === 2) { c.save(); c.translate(x, y); c.rotate(t * .4); for (let j = 0; j < 8; j++) { c.rotate(TAU / 8); c.beginPath(); c.moveTo(0, R * .12); c.lineTo(0, R * (j % 2 ? .42 : .58)); c.stroke(); } c.restore(); }
      if (i === 3) [[-.36, .1], [0, -.12], [.36, .1]].forEach(([a, b], j) => { c.beginPath(); c.arc(x + a * R, y + b * R - R * .08 + Math.sin(t * 3 + j) * R * .05, R * .15, 0, TAU); c.fill(); c.beginPath(); c.arc(x + a * R, y + b * R + R * .32, R * .22, Math.PI, TAU); c.fill(); });
      const up = y < h * .5, ly = up ? y - r - fs * 1.9 : y + r + fs * 1.0;
      c.font = mono(fs); const bw = c.measureText(lab[i]).width + fs * .9;
      rr(c, x - bw / 2, ly - fs * .62, bw, fs * 2.3, 4); c.fillStyle = 'rgba(255,255,255,.92)'; c.fill();
      c.font = mono(fs * .78); c.fillStyle = rgba(ACC, on ? .95 : .55); c.fillText('0' + (i + 1), x, up ? ly : ly);
      c.font = mono(fs); c.fillStyle = rgba(FG, on ? .85 : .45); c.fillText(lab[i], x, ly + fs * 1.05);
    });
    c.textAlign = 'start'; c.textBaseline = 'alphabetic'; c.lineCap = 'butt'; c.lineDashOffset = 0;
  },
  yuanqibid(c, t, w, h, k) {
    const cx = w * .5, cy = h * .54, rx = Math.min(w, h) * .34, ry = rx * .42, sp = 1 + k * .6;
    const layers = 4, gap = Math.min(w, h) * .095;
    for (let i = 0; i < layers; i++) {
      const y = cy + (1.5 - i) * gap + Math.sin(t * sp * 1.4 - i * .7) * 3;
      const top = i === layers - 1;
      c.beginPath();
      c.moveTo(cx, y - ry); c.lineTo(cx + rx, y); c.lineTo(cx, y + ry); c.lineTo(cx - rx, y); c.closePath();
      c.fillStyle = top ? rgba(ACC, .2 + k * .08) : rgba(FG, .04 + i * .025);
      c.fill();
      c.strokeStyle = top ? rgba(ACC, .95) : (i === 1 ? rgba(CY, .65) : rgba(FG, .38));
      c.lineWidth = top ? 1.8 : 1.15; c.stroke();
    }
    const scan = ((t * .45 * sp) % 1), sy = cy - 1.7 * gap + scan * (3.4 * gap);
    c.setLineDash([4, 4]); c.strokeStyle = rgba(CY, .85); c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(cx - rx * 1.05, sy); c.lineTo(cx + rx * 1.05, sy); c.stroke(); c.setLineDash([]);
    const pulse = .5 + .5 * Math.sin(t * sp * 3);
    c.fillStyle = rgba(ACC, .95); c.beginPath(); c.arc(cx, cy - 2.35 * gap, 3.5 + pulse * 1.5, 0, TAU); c.fill();
    c.strokeStyle = rgba(ACC, .45); c.lineWidth = 1.2; c.beginPath(); c.arc(cx, cy - 2.35 * gap, 8 + pulse * 5, 0, TAU); c.stroke();
  },
  obsidianorca(c, t, w, h, k) {
    const s = Math.min(w, h) / 170, sp = 1 + k * .7, vx = w * .3, vy = h * .54;
    const P = (x, y) => [vx + x * s, vy + y * s];
    const gem = [[0, -58], [34, -20], [26, 40], [-8, 56], [-36, 18], [-30, -26]];
    c.beginPath(); gem.forEach(([x, y], i) => i ? c.lineTo(...P(x, y)) : c.moveTo(...P(x, y))); c.closePath();
    c.fillStyle = rgba(FG, .05 + k * .03); c.fill(); c.strokeStyle = rgba(FG, .7); c.lineWidth = 1.5; c.stroke();
    c.strokeStyle = rgba(FG, .22); c.lineWidth = 1; c.beginPath();
    [[0, -58, -4, 6], [34, -20, -4, 6], [26, 40, -4, 6], [-8, 56, -4, 6], [-36, 18, -4, 6], [-30, -26, -4, 6]].forEach(([a, b, x, y]) => { c.moveTo(...P(a, b)); c.lineTo(...P(x, y)); });
    c.stroke();
    const nodes = [[-4, 6], [-14, -28], [16, -14], [12, 26], [-22, 22], [2, -42]];
    const edges = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [2, 5], [2, 3], [4, 3]];
    c.strokeStyle = rgba(ACC, .55); c.lineWidth = 1.2; c.beginPath();
    edges.forEach(([a, b]) => { c.moveTo(...P(...nodes[a])); c.lineTo(...P(...nodes[b])); }); c.stroke();
    nodes.forEach(([x, y], i) => {
      const r = (i ? 2.6 : 4.2) + (i ? 0 : Math.sin(t * 2 * sp) * .8);
      c.fillStyle = i ? rgba(FG, .85) : rgba(ACC, .95); c.beginPath(); c.arc(...P(x, y), r, 0, TAU); c.fill();
    });
    const cols = [ACC, CY, FG], ax = w * .78;
    for (let i = 0; i < 3; i++) {
      const ay = vy + (i - 1) * 40 * s + Math.sin(t * sp + i * 2.1) * 2.5;
      const [sx, sy] = P(34, -20 + i * 30), m1 = [sx + (ax - sx) * .45, sy], m2 = [sx + (ax - sx) * .55, ay];
      c.strokeStyle = rgba(cols[i], .6); c.lineWidth = 1.3; c.setLineDash([5, 4]); c.lineDashOffset = -t * 18 * sp;
      c.beginPath(); c.moveTo(sx, sy); c.bezierCurveTo(...m1, ...m2, ax - 16 * s, ay); c.stroke(); c.setLineDash([]);
      rr(c, ax - 16 * s, ay - 11 * s, 32 * s, 22 * s, 4 * s); c.fillStyle = rgba(cols[i], .12 + k * .06); c.fill();
      c.strokeStyle = rgba(cols[i], .9); c.lineWidth = 1.4; c.stroke();
      c.fillStyle = rgba(cols[i], .9);
      for (let j = 0; j < 3; j++) { const on = ((t * 2 * sp + i) % 3) > j; c.fillRect(ax - 10 * s + j * 7 * s, ay - 1.5 * s, 4 * s, 3 * s * (on ? 1 : .4)); }
      const u = ((t * .35 * sp + i / 3) % 1), b = (1 - u);
      const px = b * b * b * sx + 3 * b * b * u * m1[0] + 3 * b * u * u * m2[0] + u * u * u * (ax - 16 * s);
      const py = b * b * b * sy + 3 * b * b * u * m1[1] + 3 * b * u * u * m2[1] + u * u * u * ay;
      c.fillStyle = rgba(cols[i], .95); c.beginPath(); c.arc(px, py, 2.4, 0, TAU); c.fill();
    }
  },
  acctrescue(c, t, w, h, k) {
    const s = Math.min(w, h) / 170, sp = 1 + k * .7, qx = w * .24, qy = h * .5, q = 9, cs = 5.2 * s;
    const ox = qx - q * cs / 2, oy = qy - q * cs / 2;
    rr(c, ox - 9 * s, oy - 9 * s, q * cs + 18 * s, q * cs + 18 * s, 6 * s); c.fillStyle = rgba(FG, .04 + k * .03); c.fill();
    c.strokeStyle = rgba(FG, .7); c.lineWidth = 1.4; c.stroke();
    const scan = ((t * .45 * sp) % 1) * q;
    for (let i = 0; i < q; i++) for (let j = 0; j < q; j++) {
      const fin = (i < 3 && j < 3) || (i > 5 && j < 3) || (i < 3 && j > 5);
      const ring = fin && !((i % 6 === 1 || i === 7) && (j % 6 === 1 || j === 7));
      const on = fin ? ring || ((i % 6 === 1 || i === 7) && (j % 6 === 1 || j === 7)) : ((i * 7 + j * 13 + i * j) % 5) < 2;
      if (!on) continue;
      const near = Math.max(0, 1 - Math.abs(j + .5 - scan) * .9);
      c.fillStyle = fin ? rgba(FG, .82) : near > 0 ? rgba(ACC, .45 + near * .5) : rgba(FG, .55);
      c.fillRect(ox + i * cs + .6, oy + j * cs + .6, cs - 1.2, cs - 1.2);
    }
    const sy = oy + scan * cs; c.strokeStyle = rgba(ACC, .85); c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(ox - 13 * s, sy); c.lineTo(ox + q * cs + 13 * s, sy); c.stroke();
    const hx = w * .56, hy = h * .44, R = 30 * s;
    const pass = ((t * .45 * sp) % 2) > 1, glow = .5 + .5 * Math.sin(t * 2.4 * sp);
    c.strokeStyle = rgba(CY, .55); c.lineWidth = 1.2; c.setLineDash([5, 4]); c.lineDashOffset = -t * 16 * sp;
    c.beginPath(); c.moveTo(ox + q * cs + 13 * s, qy); c.bezierCurveTo(hx - R * 1.6, qy, hx - R * 1.8, hy, hx - R * .95, hy); c.stroke(); c.setLineDash([]);
    const sh = [[0, -1.05], [.86, -.7], [.8, .15], [0, 1.05], [-.8, .15], [-.86, -.7]];
    c.beginPath(); sh.forEach(([x, y], i) => i ? c.lineTo(hx + x * R, hy + y * R) : c.moveTo(hx + x * R, hy + y * R)); c.closePath();
    c.fillStyle = rgba(pass ? CY : ACC, .1 + glow * .08 + k * .05); c.fill();
    c.strokeStyle = rgba(pass ? CY : ACC, .9); c.lineWidth = 1.6; c.stroke();
    c.strokeStyle = rgba(FG, .85); c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath();
    if (pass) { c.moveTo(hx - R * .36, hy + R * .02); c.lineTo(hx - R * .06, hy + R * .32); c.lineTo(hx + R * .4, hy - R * .3); }
    else { for (let d = -1; d <= 1; d++) { c.moveTo(hx + d * R * .28, hy + R * .05); c.lineTo(hx + d * R * .28 + .01, hy + R * .05); } }
    c.stroke(); c.lineCap = 'butt';
    const cols = [ACC, CY, FG], base = hy + R * 1.75, gap = 34 * s;
    c.strokeStyle = rgba(FG, .18); c.lineWidth = 1; c.beginPath(); c.moveTo(hx - gap * 1.6, base + 9 * s); c.lineTo(hx + gap * 1.6 + w * .12, base + 9 * s); c.stroke();
    for (let i = 0; i < 3; i++) {
      const px = hx + (i - 1) * gap + w * .06, bob = Math.sin(t * 1.6 * sp + i * 2.1) * 3 * s, py = base - 10 * s + bob, r = 7.5 * s;
      c.fillStyle = rgba(cols[i], .16 + k * .06); c.strokeStyle = rgba(cols[i], .9); c.lineWidth = 1.4;
      c.beginPath(); c.arc(px, py, r, Math.PI * .85, Math.PI * .15); c.lineTo(px, py + r * 2.1); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = rgba(cols[i], .95); c.beginPath(); c.arc(px, py, r * .36, 0, TAU); c.fill();
      const lit = Math.floor(t * .9 * sp) % 3 === i;
      c.strokeStyle = rgba(cols[i], lit ? .7 : .2); c.beginPath(); c.ellipse(px, base + 9 * s, r * (lit ? 1.4 : .9), r * .3, 0, 0, TAU); c.stroke();
    }
  },
  acctappeal(c, t, w, h, k) {
    const s = Math.min(w, h) / 170, sp = 1 + k * .7, P = (t * .3 * sp) % 1;
    const heart = (x, y, r) => {
      c.beginPath(); c.moveTo(x, y + r * .9);
      c.bezierCurveTo(x - r * 1.3, y + r * .05, x - r * .95, y - r * .95, x, y - r * .35);
      c.bezierCurveTo(x + r * .95, y - r * .95, x + r * 1.3, y + r * .05, x, y + r * .9); c.closePath();
    };
    // appeal form
    const fx = w * .1, fy = h * .2, fw = w * .3, fh = h * .56;
    rr(c, fx, fy, fw, fh, 7 * s); c.fillStyle = rgba(FG, .04 + k * .03); c.fill(); c.strokeStyle = rgba(FG, .7); c.lineWidth = 1.4; c.stroke();
    c.fillStyle = rgba(FG, .75); c.fillRect(fx + fw * .12, fy + fh * .12, fw * .5, 3.2 * s);
    c.fillStyle = rgba(FG, .3);
    for (let i = 0; i < 2; i++) c.fillRect(fx + fw * .12, fy + fh * (.26 + i * .1), fw * (.76 - i * .2), 2.2 * s);
    const bx = fx + fw * .1, by = fy + fh * .5, bw = fw * .8, bh = fh * .3;
    rr(c, bx, by, bw, bh, 4 * s); c.strokeStyle = rgba(ACC, .85); c.lineWidth = 1.3; c.stroke();
    const typed = Math.min(1, P / .22), hr = 6.5 * s, pulse = 1 + .12 * Math.sin(t * 6 * sp);
    if (P < .3) { heart(bx + bw * .22, by + bh * .52, hr * pulse * typed); c.fillStyle = rgba(ACC, .85); c.fill(); }
    c.fillStyle = rgba(FG, .4); c.fillRect(bx + bw * .4, by + bh * .45, bw * .45 * typed, 2.2 * s);
    if (Math.floor(t * 2.5) % 2) { c.fillStyle = rgba(ACC, .9); c.fillRect(bx + bw * .4 + bw * .45 * typed + 2 * s, by + bh * .25, 1.4 * s, bh * .5); }
    // padlock
    const lx = w * .66, ly = h * .5, LW = 34 * s, LH = 26 * s;
    const open = P < .45 ? 0 : P < .58 ? (P - .45) / .13 : P > .93 ? 1 - (P - .93) / .07 : 1;
    const col = open > .5 ? CY : ACC, glow = .5 + .5 * Math.sin(t * 2.4 * sp);
    c.save(); c.translate(lx + LW * .32, ly - LH * .1 - open * 9 * s); c.rotate(-open * .5);
    c.strokeStyle = rgba(FG, .8); c.lineWidth = 3.4 * s; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -LH * .45); c.arc(-LW * .32, -LH * .45, LW * .32, 0, Math.PI, true); c.lineTo(-LW * .64, open > 0 ? -LH * .2 : 0); c.stroke();
    c.restore(); c.lineCap = 'butt';
    rr(c, lx - LW / 2, ly - LH * .1, LW, LH, 5 * s); c.fillStyle = rgba(col, .14 + glow * .08 + k * .05); c.fill();
    c.strokeStyle = rgba(col, .92); c.lineWidth = 1.6; c.stroke();
    if (open > .5) { heart(lx, ly + LH * .36, 5.5 * s * pulse); c.fillStyle = rgba(CY, .9); c.fill(); }
    else { c.fillStyle = rgba(FG, .85); c.beginPath(); c.arc(lx, ly + LH * .3, 3.4 * s, 0, TAU); c.fill(); c.fillRect(lx - 1.3 * s, ly + LH * .3, 2.6 * s, 7 * s); }
    // heart travelling from the form to the lock
    const x0 = fx + fw + 6 * s, y0 = by + bh * .5, x1 = lx - LW * .7, y1 = ly + LH * .3, cx1 = (x0 + x1) / 2, cy1 = fy - 6 * s;
    c.strokeStyle = rgba(CY, .5); c.lineWidth = 1.2; c.setLineDash([5, 4]); c.lineDashOffset = -t * 16 * sp;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx1, cy1, x1, y1); c.stroke(); c.setLineDash([]);
    if (P > .2 && P < .47) {
      const u = (P - .2) / .27, ix = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx1 + u * u * x1, iy = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy1 + u * u * y1;
      heart(ix, iy, hr * 1.1); c.fillStyle = rgba(ACC, .9); c.fill();
    }
    // six accounts coming back one by one
    const n = P < .55 ? 0 : Math.min(6, Math.floor((P - .55) / .055) + 1), gx = w * .56, gy = h * .84, gap = 13 * s;
    for (let i = 0; i < 6; i++) {
      const x = gx + i * gap, on = i < n, r = 4.2 * s;
      c.beginPath(); c.arc(x, gy - r * .7, r * .55, 0, TAU); c.moveTo(x - r, gy + r * .9); c.arc(x, gy + r * .9, r, Math.PI, 0);
      c.fillStyle = rgba(on ? CY : FG, on ? .85 : .2); c.fill();
    }
  },
  studentunlock(c, t, w, h, k) {
    const s = Math.min(w, h) / 170, sp = 1 + k * .7, P = (t * .28 * sp) % 1;
    const star = (x, y, r) => {
      c.beginPath(); c.moveTo(x, y - r);
      c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
      c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.closePath();
    };
    // terminal window (Cloud Shell)
    const tx = w * .07, ty = h * .2, tw = w * .3, th = h * .4;
    rr(c, tx, ty, tw, th, 6 * s); c.fillStyle = rgba(FG, .82); c.fill();
    c.fillStyle = rgba('255,255,255', .25); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(tx + 8 * s + i * 7 * s, ty + 7 * s, 2 * s, 0, TAU); c.fill(); }
    c.fillStyle = rgba(CY, .95); c.font = `600 ${11 * s}px ui-monospace,monospace`; c.textBaseline = 'middle';
    c.fillText('>_', tx + 9 * s, ty + th * .55);
    const typed = Math.min(1, P / .2); c.fillStyle = rgba('255,255,255', .55); c.fillRect(tx + 27 * s, ty + th * .55 - 1.2 * s, (tw - 40 * s) * typed, 2.4 * s);
    if (Math.floor(t * 2.5) % 2) { c.fillStyle = rgba(CY, .9); c.fillRect(tx + 28 * s + (tw - 40 * s) * typed, ty + th * .42, 1.6 * s, th * .26); }
    // phone with confirm
    const px = w * .13, py = h * .66, pw = 20 * s, ph = 34 * s;
    rr(c, px, py, pw, ph, 4 * s); c.strokeStyle = rgba(FG, .8); c.lineWidth = 1.4; c.stroke();
    const ok = P > .32 && P < .97;
    c.beginPath(); c.arc(px + pw / 2, py + ph * .45, 6 * s, 0, TAU); c.fillStyle = rgba(ok ? CY : FG, ok ? .85 : .12); c.fill();
    if (ok) { c.strokeStyle = '#fff'; c.lineWidth = 1.6 * s; c.beginPath(); c.moveTo(px + pw / 2 - 3 * s, py + ph * .45); c.lineTo(px + pw / 2 - .5 * s, py + ph * .45 + 2.6 * s); c.lineTo(px + pw / 2 + 3.4 * s, py + ph * .45 - 2.8 * s); c.stroke(); }
    // verify pulse terminal -> phone
    if (P > .18 && P < .34) { const u = (P - .18) / .16, y = ty + th + (py - ty - th) * u; c.fillStyle = rgba(ACC, .9); c.beginPath(); c.arc(px + pw / 2, y, 2.6 * s, 0, TAU); c.fill(); }
    // offer card, locked then unlocked
    const ox = w * .45, oy = h * .22, ow = w * .46, oh = h * .58, open = P < .45 ? 0 : P < .58 ? (P - .45) / .13 : P > .94 ? 1 - (P - .94) / .06 : 1;
    rr(c, ox, oy, ow, oh, 8 * s); c.fillStyle = rgba(open > .5 ? CY : FG, .05 + open * .07 + k * .03); c.fill();
    c.strokeStyle = rgba(open > .5 ? CY : FG, .75); c.lineWidth = 1.4; c.setLineDash(open > .5 ? [] : [5, 4]); c.stroke(); c.setLineDash([]);
    // graduation cap
    const cx = ox + ow * .3, cy = oy + oh * .36, cr = 15 * s;
    c.fillStyle = rgba(FG, .85); c.beginPath(); c.moveTo(cx, cy - cr * .55); c.lineTo(cx + cr, cy); c.lineTo(cx, cy + cr * .55); c.lineTo(cx - cr, cy); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(cx - cr * .55, cy + cr * .2); c.lineTo(cx - cr * .55, cy + cr * .75); c.quadraticCurveTo(cx, cy + cr * 1.1, cx + cr * .55, cy + cr * .75); c.lineTo(cx + cr * .55, cy + cr * .2); c.fill();
    c.strokeStyle = rgba(ACC, .95); c.lineWidth = 1.3 * s; c.beginPath(); c.moveTo(cx + cr * .7, cy + cr * .05); c.lineTo(cx + cr * .7, cy + cr * .8 + Math.sin(t * 3) * 1.5 * s); c.stroke();
    // sparkle grows when unlocked
    const sr = (5 + open * 9) * s * (1 + .08 * Math.sin(t * 5 * sp));
    star(ox + ow * .74, oy + oh * .3, sr); c.fillStyle = rgba(open > .5 ? ACC : FG, .25 + open * .65); c.fill();
    star(ox + ow * .87, oy + oh * .16, sr * .45); c.fill();
    // price lines
    c.fillStyle = rgba(FG, .35); c.fillRect(ox + ow * .12, oy + oh * .68, ow * .5, 2.4 * s);
    rr(c, ox + ow * .12, oy + oh * .78, ow * .76, oh * .13, 5 * s); c.fillStyle = rgba(open > .5 ? CY : FG, open > .5 ? .85 : .15); c.fill();
    // padlock on the card
    if (open < 1) {
      const lx = ox + ow * .86, ly = oy + oh * .62, L = 13 * s;
      c.globalAlpha = 1 - open;
      rr(c, lx - L / 2, ly, L, L * .8, 2.5 * s); c.fillStyle = rgba(ACC, .9); c.fill();
      c.strokeStyle = rgba(ACC, .9); c.lineWidth = 2 * s; c.beginPath(); c.arc(lx, ly - open * 5 * s, L * .32, Math.PI, 0); c.stroke();
      c.globalAlpha = 1;
    }
  },
  codexdot(c, t, w, h, k) {
    // phone -> floating dot -> computer; Claude chief splits work to two bots; progress comes back to the phone
    const s = Math.min(w, h) / 170, sp = 1 + k * .7, P = (t * .2 * sp) % 1;
    const ease = u => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);
    const seg = (a, b) => ease((P - a) / (b - a));
    const spark = (x, y, r) => {
      c.beginPath(); c.moveTo(x, y - r);
      c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
      c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.closePath();
    };
    // phone
    const pw = 30 * s, ph = 54 * s, px = w * .1, py = h * .5 - ph / 2 + 4 * s;
    rr(c, px, py, pw, ph, 6 * s); c.fillStyle = rgba(FG, .04); c.fill(); c.strokeStyle = rgba(FG, .8); c.lineWidth = 1.5; c.stroke();
    c.fillStyle = rgba(FG, .5); c.fillRect(px + pw * .38, py + 3.5 * s, pw * .24, 1.6 * s);
    // typed requirement bubble
    const typ = seg(.02, .14);
    rr(c, px + 4 * s, py + 9 * s, (pw - 8 * s) * Math.max(.25, typ), 9 * s, 3 * s); c.fillStyle = rgba(ACC, .25 + .55 * typ); c.fill();
    // reply with a tiny screenshot
    const back = seg(.86, .93), fade = P > .97 ? 1 - (P - .97) / .03 : 1;
    if (back > 0) {
      c.globalAlpha = back * fade;
      rr(c, px + 4 * s, py + 22 * s, pw - 8 * s, 15 * s, 3 * s); c.fillStyle = rgba(CY, .16); c.fill(); c.strokeStyle = rgba(CY, .8); c.lineWidth = 1; c.stroke();
      c.fillStyle = rgba(ACC, .8); c.fillRect(px + 7 * s, py + 25 * s, 6 * s, 3 * s);
      c.fillStyle = rgba(FG, .5); c.fillRect(px + 7 * s, py + 31 * s, 5 * s, 2.5 * s); c.fillStyle = rgba(CY, .7); c.fillRect(px + 14 * s, py + 31 * s, 6 * s, 2.5 * s);
      const ok = seg(.92, .96);
      c.beginPath(); c.arc(px + pw / 2, py + 45 * s, 4.5 * s, 0, TAU); c.fillStyle = rgba(CY, .85 * ok); c.fill();
      c.strokeStyle = rgba('255,255,255', ok); c.lineWidth = 1.4 * s; c.beginPath();
      c.moveTo(px + pw / 2 - 2.2 * s, py + 45 * s); c.lineTo(px + pw / 2 - .4 * s, py + 46.8 * s); c.lineTo(px + pw / 2 + 2.6 * s, py + 43.2 * s); c.stroke();
      c.globalAlpha = 1;
    }
    // computer
    const mx = w * .5, my = h * .16, mw = w * .44, mh = h * .56;
    rr(c, mx, my, mw, mh, 6 * s); c.fillStyle = rgba(FG, .03 + k * .02); c.fill(); c.strokeStyle = rgba(FG, .8); c.lineWidth = 1.5; c.stroke();
    c.strokeStyle = rgba(FG, .6); c.beginPath(); c.moveTo(mx + mw / 2, my + mh); c.lineTo(mx + mw / 2, my + mh + 9 * s); c.moveTo(mx + mw * .36, my + mh + 9 * s); c.lineTo(mx + mw * .64, my + mh + 9 * s); c.stroke();
    // chief panel (Claude) and two bots (Gemini, Codex)
    const cw = mw * .42, chh = mh * .26, cx = mx + mw / 2 - cw / 2, cy = my + mh * .1;
    const got = seg(.3, .34);
    rr(c, cx, cy, cw, chh, 4 * s); c.fillStyle = rgba(ACC, .1 + got * .2); c.fill(); c.strokeStyle = rgba(ACC, .9); c.lineWidth = 1.3; c.stroke();
    spark(cx + chh / 2, cy + chh / 2, (4.2 + got * 1.5 + Math.sin(t * 4) * .5) * s); c.fillStyle = rgba(ACC, .95); c.fill();
    c.fillStyle = rgba(FG, .45); c.fillRect(cx + chh, cy + chh * .38, cw - chh - 6 * s, 2 * s); c.fillRect(cx + chh, cy + chh * .62, (cw - chh - 6 * s) * .6, 2 * s);
    const bw = mw * .38, bh = mh * .3, by = my + mh * .58, bots = [[mx + mw * .07, FG, .64], [mx + mw * .55, CY, 1]];
    bots.forEach(([bx, col, goal], i) => {
      const ax = cx + cw / 2, ay = cy + chh, ex = bx + bw / 2;
      c.strokeStyle = rgba(FG, .3); c.lineWidth = 1; c.setLineDash([3 * s, 3 * s]); c.beginPath(); c.moveTo(ax, ay); c.lineTo(ex, by); c.stroke(); c.setLineDash([]);
      const d = seg(.35 + i * .03, .45 + i * .03);
      if (d > 0 && d < 1) { c.fillStyle = rgba(ACC, .95); c.beginPath(); c.arc(ax + (ex - ax) * d, ay + (by - ay) * d, 2.2 * s, 0, TAU); c.fill(); }
      rr(c, bx, by, bw, bh, 4 * s); c.fillStyle = rgba(col, .06); c.fill(); c.strokeStyle = rgba(col, .75); c.lineWidth = 1.2; c.stroke();
      if (i === 0) { spark(bx + 7 * s, by + 7.5 * s, 3.4 * s); c.fillStyle = rgba(FG, .75); c.fill(); }
      else { rr(c, bx + 3.5 * s, by + 4 * s, 7.5 * s, 6 * s, 1.2 * s); c.strokeStyle = rgba(CY, .9); c.lineWidth = 1; c.stroke(); }
      const fill = goal * seg(.45 + i * .04, .8 - i * .02), bx0 = bx + 4 * s, bl = bw - 8 * s, byy = by + bh - 7 * s;
      c.fillStyle = rgba(FG, .12); c.fillRect(bx0, byy, bl, 3 * s);
      c.fillStyle = rgba(col, .85); c.fillRect(bx0, byy, bl * fill, 3 * s);
      if (fill >= .99) { c.strokeStyle = rgba(CY, .95); c.lineWidth = 1.5 * s; c.beginPath(); c.moveTo(bx + bw - 12 * s, by + 7 * s); c.lineTo(bx + bw - 9.5 * s, by + 9.5 * s); c.lineTo(bx + bw - 5 * s, by + 4.5 * s); c.stroke(); }
    });
    // the dot, floating between phone and computer
    const dx = w * .37, dy = h * .3 + Math.sin(t * 1.6) * 4 * s, glow = .5 + .5 * Math.sin(t * 3);
    const g = c.createRadialGradient(dx, dy, 0, dx, dy, 14 * s); g.addColorStop(0, rgba(CY, .35 + k * .2)); g.addColorStop(1, rgba(CY, 0));
    c.fillStyle = g; c.beginPath(); c.arc(dx, dy, 14 * s, 0, TAU); c.fill();
    c.beginPath(); c.arc(dx, dy, (4 + glow) * s, 0, TAU); c.fillStyle = rgba(CY, .95); c.fill();
    c.strokeStyle = rgba(CY, .35); c.lineWidth = 1; c.setLineDash([2 * s, 4 * s]);
    c.beginPath(); c.moveTo(px + pw, py + 14 * s); c.quadraticCurveTo(dx - 20 * s, dy - 6 * s, dx, dy); c.quadraticCurveTo(dx + 26 * s, dy - 2 * s, cx, cy + chh / 2); c.stroke(); c.setLineDash([]);
    const q = (x0, y0, x1, y1, x2, y2, u) => [(1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * x1 + u * u * x2, (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * y1 + u * u * y2];
    const along = (u, col) => {
      const [x, y] = u < .5 ? q(px + pw, py + 14 * s, dx - 20 * s, dy - 6 * s, dx, dy, u * 2) : q(dx, dy, dx + 26 * s, dy - 2 * s, cx, cy + chh / 2, u * 2 - 1);
      c.fillStyle = rgba(col, .95); c.beginPath(); c.arc(x, y, 2.6 * s, 0, TAU); c.fill();
    };
    const go = seg(.15, .3); if (go > 0 && go < 1) along(go, ACC);
    const rt = seg(.8, .88); if (rt > 0 && rt < 1) along(1 - rt, CY);
  },
  astrarelay(c, t, w, h, k) {
    // initFigs already accelerates t on hover. Keep the phase continuous.
    const s = Math.min(w / 400, h / 260), p = (t % 5) / 5;
    const seg = (a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
    const pulse = .5 - .5 * Math.cos(TAU * 4 * p);
    const stroke = (col, a, width) => { c.strokeStyle = rgba(col, a); c.lineWidth = width; c.stroke(); };
    const circle = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
    const line = (x, y, u, v) => { c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); };
    const glow = (x, y, r, col, a) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
      c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    };
    c.save(); c.translate(w / 2, h / 2); c.scale(s, s);
    c.lineJoin = c.lineCap = 'round';
    const fade = 1 - seg(.93, 1);
    const back = seg(.75, .92), go = seg(.02, .21);
    const packet = -131 + 99 * (go - back);
    const relay = Math.max(0, 1 - Math.abs(packet + 84) / 26);
    // The message retains its three marks through the hollow relay.
    c.setLineDash([3, 5]);
    line(-136, 0, -97, 0); stroke(FG, .38, 1.4);
    line(-71, 0, -30, 0); stroke(FG, .38, 1.4);
    c.setLineDash([]);
    c.beginPath(); c.moveTo(-174, -18); c.lineTo(-146, -18);
    c.arcTo(-135, -18, -135, -7, 11); c.lineTo(-135, 7);
    c.arcTo(-135, 18, -146, 18, 11); c.lineTo(-162, 18);
    c.lineTo(-174, 26); c.lineTo(-173, 18);
    c.arcTo(-185, 18, -185, 6, 12); c.lineTo(-185, -7);
    c.arcTo(-185, -18, -174, -18, 11); c.closePath();
    c.fillStyle = rgba(CY, .05 + .2 * back * fade); c.fill(); stroke(FG, .8, 2);
    for (let j = -1; j <= 1; j++) {
      circle(-160 + j * 10, 0, 2.8);
      c.fillStyle = rgba(back > .96 && fade > .1 ? CY : FG, .85); c.fill();
    }
    glow(-84, 0, 29, CY, .19 + .19 * k + .26 * relay);
    circle(-84, 0, 12 + 2 * relay); stroke(CY, .95, 3);
    circle(-84, 0, 17 + 4 * pulse); stroke(CY, .35 - .21 * pulse, 1.2);
    // Five workers along an elliptical arc.
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * .54, x = 154 * Math.cos(a), y = 100 * Math.sin(a);
      const delay = i * .012, send = seg(.22 + delay, .34 + delay);
      const fill = seg(.34 + delay, .55 + delay * 1.5) * fade;
      const ret = seg(.64 + delay * .55, .72 + delay * .55);
      const col = ret > 0 || fill === 1 ? CY : ACC;
      const len = Math.hypot(x, y), u = 31 / len, v = 1 - 18 / len;
      line(x * u, y * u, x * v, y * v); stroke(FG, .2, 1.35);
      const d = u + (v - u) * (send - ret);
      line(x * u, y * u, x * d, y * d); stroke(col, .46 + k * .27, 1.7);
      if (d > u && d < v) {
        circle(x * d, y * d, 4); c.fillStyle = rgba(col, 1); c.fill();
      }
      rr(c, x - 19, y - 15, 38, 30, 10);
      c.fillStyle = rgba(CY, .04 + fill * .12); c.fill(); stroke(FG, .68, 1.6);
      if (fill === 1) {
        line(x - 6, y - 4, x - 2, y); c.lineTo(x + 6, y - 8); stroke(CY, 1, 2.4);
      } else {
        for (const j of [-4, 4]) {
          line(x + j, y - 7, x + j, y - 3); stroke(FG, .75, 3);
        }
      }
      line(x - 11, y + 7, x + 11, y + 7); stroke(FG, .14, 3.5);
      if (fill) { line(x - 11, y + 7, x - 11 + 22 * fill, y + 7); stroke(CY, .98, 3.5); }
    }
    const active = seg(.18, .24) - seg(.74, .8);
    glow(0, 0, 56, ACC, .21 + .17 * active + .2 * k);
    c.beginPath();
    for (let j = 0; j < 6; j++) {
      const a = j * TAU / 6;
      c.lineTo(34 * Math.cos(a), 34 * Math.sin(a));
    }
    c.closePath(); c.fillStyle = rgba(ACC, .13 + .1 * active); c.fill(); stroke(ACC, 1, 2.4);
    const r = 18 + 2 * pulse + 2 * active;
    c.beginPath(); c.moveTo(0, -r);
    c.quadraticCurveTo(3, -3, r, 0); c.quadraticCurveTo(3, 3, 0, r);
    c.quadraticCurveTo(-3, 3, -r, 0); c.quadraticCurveTo(-3, -3, 0, -r);
    c.fillStyle = rgba(ACC, 1); c.fill();
    if ((go > 0 && go < 1) || (back > 0 && back < 1)) {
      rr(c, packet - 9, -5, 18, 10, 5); c.fillStyle = rgba(back ? CY : ACC, 1); c.fill();
      for (const j of [-4, 0, 4]) { circle(packet + j, 0, 1.1); c.fillStyle = '#fff'; c.fill(); }
    }
    c.restore();
  },
claudeapple(c, t, w, h, k = 0) {
    const scale = Math.min(w / 320, h / 158), phase = (t * .52) % 1;
    const stroke = (col, a = .85, width = 1.6) => {
      c.lineWidth = width; c.strokeStyle = rgba(col, a); c.stroke();
    };
    const circle = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
    const glow = (x, y, r, col, a) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
      circle(x, y, r); c.fillStyle = g; c.fill();
    };
    const label = (str, x, y, col, size) => {
      c.font = 'bold ' + size + 'px monospace'; c.textAlign = 'center';
      c.fillStyle = rgba(col, .94); c.fillText(str, x, y);
    };
    c.save();
    c.translate(w / 2, h / 2); c.scale(scale, scale);
    c.lineJoin = c.lineCap = 'round';
    // Phone and floating gift card
    rr(c, -126, -54, 52, 99, 10); stroke(FG);
    rr(c, -109, -48, 18, 4, 2); c.fillStyle = rgba(FG, .8); c.fill();
    label('US', -100, -18, FG, 16);
    c.save(); c.translate(-100, 24 + 3 * Math.sin(t * 2)); c.rotate(-.14);
    rr(c, -36, -21, 72, 42, 6); c.fillStyle = rgba(ACC, 1); c.fill();
    c.fillStyle = '#fff'; c.fillRect(-17, -21, 4, 42); c.fillRect(-36, -6, 72, 4);
    for (const side of [-1, 1]) {
      c.beginPath(); c.moveTo(-15, -4);
      c.bezierCurveTo(-15 + side * 2, -20, -15 + side * 23, -14, -15, -4);
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
    }
    label('$', 16, 14, '255,255,255', 17); c.restore();
    // Laptop
    rr(c, 67, -36, 78, 54, 5); stroke(FG);
    rr(c, 59, 21, 94, 6, 3); stroke(FG);
    label('IP', 106, -5, FG, 16);
    // Two pulses arrive at the shield together.
    for (const side of [-1, 1]) {
      const start = side < 0 ? -70 : 63, end = side * 25;
      c.beginPath(); c.moveTo(start, -9); c.lineTo(end, -9); stroke(CY, .5);
      const x = start + (end - start) * phase;
      glow(x, -9, 10, CY, .45); circle(x, -9, 3 + k); c.fillStyle = rgba(CY, 1); c.fill();
    }
    glow(0, -8, 46, CY, .16 + .12 * Math.cos(phase * TAU) + .12 * k);
    c.beginPath(); c.moveTo(0, -37); c.lineTo(23, -28);
    c.quadraticCurveTo(24, 6, 0, 18); c.quadraticCurveTo(-24, 6, -23, -28);
    c.closePath(); c.fillStyle = rgba(CY, .12); c.fill(); stroke(CY, 1, 2);
    c.beginPath(); c.moveTo(-10, -10); c.lineTo(-3, -3); c.lineTo(11, -18); stroke(CY, 1, 3);
    label('AEGIS', 0, 36, FG, 11);
    c.restore();
  }
};

export function initFigs(root = document) {
  const items = [...root.querySelectorAll('[data-fig]')].map(el => ({ el, cv: el.querySelector('canvas'), kind: el.dataset.fig, vis: false, hov: 0, hovT: 0, w: 0, h: 0, t: Math.random() * 10 }));
  const io = new IntersectionObserver(es => es.forEach(e => { const it = items.find(i => i.el === e.target); if (it) it.vis = e.isIntersecting; }), { rootMargin: '100px' });
  items.forEach(it => {
    io.observe(it.el);
    const card = it.el.closest('.card') || it.el;
    card.addEventListener('pointerenter', () => it.hovT = 1);
    card.addEventListener('pointerleave', () => it.hovT = 0);
  });
  const fit = () => items.forEach(it => {
    const r = it.el.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2);
    it.w = r.width; it.h = r.height; it.cv.width = r.width * d; it.cv.height = r.height * d; it.d = d;
  });
  fit(); addEventListener('resize', fit);
  return dt => {
    for (const it of items) {
      if (!it.vis || !it.w) continue;
      it.hov += (it.hovT - it.hov) * Math.min(1, dt * 6);
      it.t += dt * (1 + it.hov * 1.5);
      const c = it.cv.getContext('2d');
      c.setTransform(it.d, 0, 0, it.d, 0, 0); c.clearRect(0, 0, it.w, it.h);
      draw[it.kind]?.(c, it.t, it.w, it.h, it.hov);
    }
  };
}
