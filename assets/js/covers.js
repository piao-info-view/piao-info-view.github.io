/* 木智利 v3 covers — per-guide canvas renderers, animate only while visible. */
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const A = 'rgba(48,136,143,', W_ = 'rgba(30,32,34,', TAU = Math.PI * 2;
  const P = (x, y, z, ry, rx, f, cx, cy, s) => { // rotate Y then X, perspective
    let c = Math.cos(ry), sn = Math.sin(ry); let X = x * c + z * sn, Z = -x * sn + z * c;
    c = Math.cos(rx); sn = Math.sin(rx); let Y = y * c - Z * sn; Z = y * sn + Z * c;
    const k = f / (f + Z); return [cx + X * k * s, cy + Y * k * s, Z, k];
  };
  const dot = (g, x, y, r, col) => { g.fillStyle = col; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const circ = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const fib = (n) => { const a = []; const ga = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), t = ga * i; a.push([Math.cos(t) * r, y, Math.sin(t) * r]); } return a; };
  const SPH = fib(520);
  const R = {
    'virtual-card'(g, t, w, h, m) {
      const s = Math.min(w, h) * .085, cx = w / 2, cy = h / 2 + 4, ry = Math.sin(t * .5) * .55 + m.x * .5, rx = -.55 + m.y * .3;
      const cw = 8.56 / 2, ch = 5.4 / 2;
      for (let layer = 2; layer >= 0; layer--) {
        const z = layer * 1.1, col = layer ? W_ + (.10 / layer) + ')' : W_ + '.9)';
        const pts = [[-cw, -ch], [cw, -ch], [cw, ch], [-cw, ch]].map(([x, y]) => P(x, y, z, ry, rx, 14, cx, cy, s));
        g.strokeStyle = col; g.lineWidth = layer ? 1 : 1.3; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke();
        if (!layer) {
          const sheen = (Math.sin(t * .9) * .5 + .5) * 2.6 - 1.3;
          for (let i = 0; i <= 26; i++) for (let j = 0; j <= 16; j++) {
            const x = -cw + i / 26 * cw * 2, y = -ch + j / 16 * ch * 2, p = P(x, y, 0, ry, rx, 14, cx, cy, s);
            const d = Math.abs((x / cw + y / ch) * .5 - sheen); const a = Math.max(0, 1 - d * 2.4);
            if (a > .02) dot(g, p[0], p[1], .9 + a * .6, A + (a * .85) + ')'); else if ((i + j) % 2 === 0) dot(g, p[0], p[1], .5, W_ + '.08)');
          }
          const chip = [[-cw + .7, -.9], [-cw + 1.9, -.9], [-cw + 1.9, .1], [-cw + .7, .1]].map(([x, y]) => P(x, y, 0, ry, rx, 14, cx, cy, s));
          g.strokeStyle = A + '.95)'; g.lineWidth = 1.2; g.beginPath(); chip.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke();
          for (let k = 0; k < 3; k++) { const ph = (t * .8 + k / 3) % 1; g.strokeStyle = W_ + (.6 * (1 - ph)) + ')'; g.beginPath(); for (let a = -.7; a <= .7; a += .1) { const r = .4 + ph * 1.1, p = P(cw - 1.3 + Math.cos(a) * r, -1 + Math.sin(a) * r, 0, ry, rx, 14, cx, cy, s); a === -.7 ? g.moveTo(p[0], p[1]) : g.lineTo(p[0], p[1]); } g.stroke(); }
          const tx = P(-cw + .7, ch - .9, 0, ry, rx, 14, cx, cy, s);
          for (let k = 0; k < 4; k++) { const p = P(-cw + .7 + k * 1.3, ch - .9, 0, ry, rx, 14, cx, cy, s), q = P(-cw + 1.7 + k * 1.3, ch - .9, 0, ry, rx, 14, cx, cy, s); g.strokeStyle = W_ + '.35)'; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }
        }
      }
    },
    'home-ip'(g, t, w, h, m) {
      const s = Math.min(w, h) * .36, cx = w / 2, cy = h / 2, ry = t * .25 + m.x * .6, rx = -.35 + m.y * .3;
      const home = [.35, -.45, .87];
      SPH.forEach(([x, y, z]) => { const p = P(x, y, z, ry, rx, 4, cx, cy, s); const f = p[2] < 0 ? .55 : .12; dot(g, p[0], p[1], p[2] < 0 ? 1.1 : .7, W_ + f + ')'); });
      const hp = P(...home, ry, rx, 4, cx, cy, s); const front = hp[2] < 0;
      const ph = (t * .7) % 1; g.strokeStyle = A + (front ? .9 * (1 - ph) : .25) + ')'; g.lineWidth = 1.2; g.beginPath(); g.arc(hp[0], hp[1], 3 + ph * 16, 0, TAU); g.stroke();
      circ(g, hp[0], hp[1], 3, A + (front ? 1 : .35) + ')');
      // arc from a remote point to home
      const src = [-.8, .2, -.55]; g.strokeStyle = A + '.7)'; g.lineWidth = 1.1; g.beginPath(); const N = 40, head = (t * .4) % 1.4;
      for (let i = 0; i <= N; i++) { const k = i / N; if (k > head) break; const x = src[0] + (home[0] - src[0]) * k, y = src[1] + (home[1] - src[1]) * k, z = src[2] + (home[2] - src[2]) * k; const l = Math.hypot(x, y, z), lift = 1 + Math.sin(k * Math.PI) * .35; const p = P(x / l * lift, y / l * lift, z / l * lift, ry, rx, 4, cx, cy, s); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
      g.stroke();
      g.strokeStyle = W_ + '.10)'; g.lineWidth = 1; g.beginPath(); g.ellipse(cx, cy, s * 1.02, s * 1.02, 0, 0, TAU); g.stroke();
    },
    'claude'(g, t, w, h, m) {
      const cx = w / 2, cy = h / 2, s = Math.min(w, h) * .4, N = 12;
      for (let i = 0; i < N; i++) {
        const a = i / N * TAU + t * .15 + m.x * .4, len = .55 + .45 * (Math.sin(t * 1.3 + i * 1.7) * .5 + .5);
        for (let k = 3; k <= 22; k++) { const r = k / 22 * len; const x = cx + Math.cos(a) * r * s, y = cy + Math.sin(a) * r * s * .92; const lit = k / 22 > len - .12; dot(g, x, y, lit ? 1.5 : .9, lit ? A + '.95)' : W_ + (.15 + .4 * (k / 22)) + ')'); }
      }
      for (let i = 0; i < 40; i++) { const a = i * 2.4 + t * (.3 + (i % 5) * .08), r = s * (.75 + (i % 7) * .04); dot(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r * .38 + Math.sin(a) * 6, .8, W_ + '.35)'); }
      circ(g, cx, cy, 4 + Math.sin(t * 2) * .8, A + '1)');
    },
    'claude-network'(g, t, w, h, m) {
      const cx = w / 2, cy = h / 2, s = Math.min(w, h);
      const gx = cx + s * .05, gy = cy; // gate
      g.lineWidth = 1;
      const src = []; for (let i = 0; i < 7; i++) src.push([cx - s * .62, cy + (i - 3) * s * .11]);
      src.forEach(([x, y], i) => { g.strokeStyle = W_ + '.14)'; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(cx - s * .2, y, cx - s * .2, gy, gx, gy); g.stroke(); dot(g, x, y, 1.4, W_ + '.5)');
        const k = (t * .35 + i * .143) % 1, u = 1 - k; const px = u * u * u * x + 3 * u * u * k * (cx - s * .2) + 3 * u * k * k * (cx - s * .2) + k * k * k * gx, py = u * u * u * y + 3 * u * u * k * y + 3 * u * k * k * gy + k * k * k * gy; circ(g, px, py, 1.6, A + '.95)'); });
      g.strokeStyle = A + '.85)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(gx, gy); g.lineTo(cx + s * .62, gy); g.stroke();
      for (let k = 0; k < 4; k++) { const q = (t * .6 + k / 4) % 1; circ(g, gx + q * s * .57, gy, 1.8, W_ + (.9 - q * .5) + ')'); }
      // shield around gate
      const sh = s * .17; g.strokeStyle = W_ + '.85)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(gx, gy - sh); g.lineTo(gx + sh * .8, gy - sh * .65); g.lineTo(gx + sh * .8, gy + sh * .05); g.quadraticCurveTo(gx + sh * .7, gy + sh * .75, gx, gy + sh); g.quadraticCurveTo(gx - sh * .7, gy + sh * .75, gx - sh * .8, gy + sh * .05); g.lineTo(gx - sh * .8, gy - sh * .65); g.closePath(); g.fillStyle = 'rgba(241,243,244,0.92)'; g.fill(); g.stroke();
      const sc = (t * .5) % 1; g.strokeStyle = A + '.6)'; g.beginPath(); g.moveTo(gx - sh * .7, gy - sh + sc * sh * 1.9); g.lineTo(gx + sh * .7, gy - sh + sc * sh * 1.9); g.stroke();
      circ(g, gx, gy, 2.6, A + '1)');
    },
    'gemini-proxy'(g, t, w, h, m) {
      const cx = w / 2, cy = h / 2, s = Math.min(w, h);
      const L = [cx - s * .55, cy], M = [cx, cy], Rr = [cx + s * .52, cy];
      g.lineWidth = 1;
      for (let i = -2; i <= 2; i++) { const off = i * s * .07; g.strokeStyle = W_ + '.12)'; g.beginPath(); g.moveTo(L[0], L[1] + off); g.bezierCurveTo(cx - s * .3, L[1] + off * 2.2, cx - s * .15, cy, M[0], M[1]); g.bezierCurveTo(cx + s * .15, cy, cx + s * .3, cy + off * 2.2, Rr[0], Rr[1] + off); g.stroke();
        for (let k = 0; k < 2; k++) { const q = (t * .3 + k * .5 + i * .13 + 10) % 1; const x = L[0] + (Rr[0] - L[0]) * q; const dy = off * (1 + 1.2 * Math.sin(Math.PI * q)) * Math.abs(Math.cos(Math.PI * q)); circ(g, x, cy + dy, 1.4, (q > .5 ? A : W_) + '.9)'); } }
      // proxy box
      const b = s * .1; g.fillStyle = 'rgba(241,243,244,1)'; g.fillRect(M[0] - b, M[1] - b * .7, b * 2, b * 1.4); g.strokeStyle = W_ + '.8)'; g.strokeRect(M[0] - b, M[1] - b * .7, b * 2, b * 1.4);
      for (let i = 0; i < 3; i++) { g.fillStyle = (Math.floor(t * 3) % 3 === i) ? A + '1)' : W_ + '.25)'; g.fillRect(M[0] - b * .6 + i * b * .5, M[1] - 1, b * .3, 2); }
      // left node
      g.strokeStyle = W_ + '.6)'; g.beginPath(); g.arc(L[0], L[1], s * .05, 0, TAU); g.stroke();
      // four-point star at right
      const st = s * (.09 + .01 * Math.sin(t * 2)), rot = t * .4 + m.x; g.fillStyle = A + '.95)'; g.beginPath();
      for (let i = 0; i < 8; i++) { const a = rot + i * Math.PI / 4, r = i % 2 ? st * .22 : st; const x = Rr[0] + Math.cos(a) * r, y = Rr[1] + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.fill();
    },
    'codex-switch'(g, t, w, h, m) {
      const cx = w / 2, cy = h / 2 + 6, s = Math.min(w, h) * .07, ry = -.6 + m.x * .4, rx = -.75 + m.y * .2;
      const cyc = (t * .35) % 3, base = Math.floor(cyc), fr = cyc - base; const ease = fr < .7 ? 0 : (1 - Math.cos((fr - .7) / .3 * Math.PI)) / 2;
      for (let n = 2; n >= 0; n--) {
        let slot = n - ease; let lift = 0, sx = 0; if (n === 0) { slot = ease * 2; lift = Math.sin(ease * Math.PI) * 3.5; sx = Math.sin(ease * Math.PI) * 5; }
        const z = -slot * 1.6 - lift * .2, idx = (n + base) % 3;
        const pts = [[-4, -2.6], [4, -2.6], [4, 2.6], [-4, 2.6]].map(([x, y]) => P(x + sx, y, z - lift, ry, rx, 18, cx, cy - lift * s * .4, s));
        g.fillStyle = 'rgba(239,241,243,0.96)'; g.strokeStyle = n === 0 && ease < .05 ? A + '.95)' : W_ + (.75 - slot * .22) + ')'; g.lineWidth = 1.2;
        g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); g.stroke();
        const av = P(-2.8 + sx, -1.4, z - lift, ry, rx, 18, cx, cy - lift * s * .4, s); circ(g, av[0], av[1], 3.5 * av[3], (n === 0 ? A : W_) + '.8)');
        for (let k = 0; k < 3; k++) { const a = P(-1.8 + sx, -1.6 + k * .9, z - lift, ry, rx, 18, cx, cy - lift * s * .4, s), b = P(2.6 - k * 1.1 + sx, -1.6 + k * .9, z - lift, ry, rx, 18, cx, cy - lift * s * .4, s); g.strokeStyle = W_ + '.25)'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
        g.fillStyle = W_ + '.45)'; g.font = `${Math.round(9 * av[3])}px "Geist Mono",monospace`; const lb = P(1.2 + sx, 1.6, z - lift, ry, rx, 18, cx, cy - lift * s * .4, s); g.fillText('ACC-0' + (idx + 1), lb[0], lb[1]);
      }
    },
    'claude-to-codex'(g, t, w, h, m) {
      const cx = w / 2, cy = h / 2, s = Math.min(w, h) * .34, N = 144;
      const ph = (Math.sin(t * .6) * .5 + .5), k = ph * ph * (3 - 2 * ph);
      for (let i = 0; i < N; i++) {
        const a = i / N * TAU, r1 = 1 * (i % 2 ? .72 : 1); const x1 = Math.cos(a + t * .1) * r1, y1 = Math.sin(a + t * .1) * r1;
        const gi = i % 12, gj = Math.floor(i / 12); const x2 = (gi / 11 - .5) * 1.7, y2 = (gj / 11 - .5) * 1.7;
        const d = (i % 9) / 9 * .25; const kk = Math.min(1, Math.max(0, (k - d) / (1 - .25)));
        const x = x1 + (x2 - x1) * kk + m.x * .05, y = y1 + (y2 - y1) * kk;
        const hot = Math.abs(kk - .5) < .45 && kk > .02 && kk < .98;
        dot(g, cx + x * s, cy + y * s, hot ? 1.4 : 1.1, hot ? A + '.95)' : (kk > .5 ? W_ + '.75)' : W_ + '.45)'));
      }
      g.fillStyle = W_ + '.35)'; g.font = '10px "Geist Mono",monospace'; g.fillText(k < .5 ? 'SRC · CLAUDE' : 'DST · CODEX', 14, h - 14);
      g.fillStyle = A + '.9)'; g.fillRect(w - 14 - 60, h - 18, 60 * k, 2); g.fillStyle = W_ + '.12)'; g.fillRect(w - 14 - 60 + 60 * k, h - 18, 60 * (1 - k), 2);
    },
    'grok-bot'(g, t, w, h, m) {
      const cs = w < 340 ? 8 : 9, cols = Math.floor(w / cs * 1.0), rows = Math.floor(h / (cs * 1.5)); const chars = '.,-~:;=!*#$@';
      const A1 = t * .9 + m.y, B1 = t * .5 + m.x; const ca = Math.cos(A1), sa = Math.sin(A1), cb = Math.cos(B1), sb = Math.sin(B1);
      const zb = new Float32Array(cols * rows), out = new Int8Array(cols * rows).fill(-1);
      const K2 = 5, K1 = Math.min(cols, rows * 1.6) * K2 * 3 / (8 * 3);
      for (let th = 0; th < TAU; th += .09) { const ct = Math.cos(th), st = Math.sin(th);
        for (let p = 0; p < TAU; p += .03) { const cp = Math.cos(p), sp = Math.sin(p); const cx = 2 + ct, cy = st;
          const x = cx * (cb * cp + sa * sb * sp) - cy * ca * sb, y = cx * (sb * cp - sa * cb * sp) + cy * ca * cb, z = K2 + ca * cx * sp + cy * sa, ooz = 1 / z;
          const xp = Math.floor(cols / 2 + K1 * ooz * x), yp = Math.floor(rows / 2 - K1 * ooz * y * .55);
          const L = cp * ct * sb - ca * ct * sp - sa * st + cb * (ca * st - ct * sa * sp);
          if (xp >= 0 && xp < cols && yp >= 0 && yp < rows) { const o = xp + yp * cols; if (ooz > zb[o]) { zb[o] = ooz; out[o] = Math.max(0, Math.floor(L * 8)); } } } }
      g.font = `${cs * 1.25}px "Geist Mono",monospace`; g.textBaseline = 'top';
      const ox = (w - cols * cs) / 2, oy = (h - rows * cs * 1.5) / 2;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const v = out[i + j * cols]; if (v < 0) continue; g.fillStyle = v > 8 ? A + '1)' : W_ + (.25 + v * .07) + ')'; g.beginPath(); g.arc(ox + i * cs + cs / 2, oy + j * cs * 1.5 + cs * .75, cs * (.1 + .033 * Math.min(11, v)), 0, TAU); g.fill(); }
    },
    'muse'(g, t, w, h, m) {
      const L = 16, cx = w / 2; g.lineWidth = 1.1;
      for (let l = 0; l < L; l++) {
        const yb = h * .22 + l * (h * .62 / L), sc = .55 + l / L * .5; g.beginPath();
        for (let x = 0; x <= 60; x++) { const u = x / 60 - .5; const env = Math.exp(-u * u * 10); const amp = env * (10 + 18 * (Math.sin(t * .8 + l * .7) * .5 + .5)) * sc; const y = yb - Math.abs(Math.sin(u * 22 + t * 2 + l * .5) * Math.sin(u * 7 - t + l)) * amp - env * 4; const X = cx + u * w * .8 * sc; x ? g.lineTo(X, y) : g.moveTo(X, y); }
        g.strokeStyle = l === 9 ? A + '.95)' : W_ + (.12 + l / L * .5) + ')'; g.fillStyle = 'rgba(241,243,244,1)'; g.lineTo(cx + w * .4 * sc, h); g.lineTo(cx - w * .4 * sc, h); g.closePath(); g.fill();
        g.beginPath(); for (let x = 0; x <= 60; x++) { const u = x / 60 - .5; const env = Math.exp(-u * u * 10); const amp = env * (10 + 18 * (Math.sin(t * .8 + l * .7) * .5 + .5)) * sc; const y = yb - Math.abs(Math.sin(u * 22 + t * 2 + l * .5) * Math.sin(u * 7 - t + l)) * amp - env * 4; const X = cx + u * w * .8 * sc; x ? g.lineTo(X, y) : g.moveTo(X, y); } g.stroke();
      }
    },
    'smspool'(g, t, w, h, m) {
      const cx = w * .5 + m.x * 6, cy = h * .54 + m.y * 4, s = Math.min(w, h);
      const pw = s * .3, ph = s * .56, px = cx - pw / 2, py = cy - ph / 2;
      for (let k = 0; k < 4; k++) { const ph2 = ((t * .45 + k / 4) % 1), r = s * (.2 + ph2 * .55); g.strokeStyle = A + (.38 * (1 - ph2)) + ')'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy - ph * .62, r, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
      g.strokeStyle = W_ + '.55)'; g.lineWidth = 1.2; g.beginPath(); g.roundRect ? g.roundRect(px, py, pw, ph, s * .035) : g.rect(px, py, pw, ph); g.stroke();
      g.strokeStyle = W_ + '.18)'; g.beginPath(); g.moveTo(cx - pw * .12, py + ph * .05); g.lineTo(cx + pw * .12, py + ph * .05); g.stroke();
      const rows = 4, cyc = (t * .5) % rows;
      for (let i = 0; i < rows; i++) {
        const y = py + ph * (.18 + i * .19), on = i === Math.floor(cyc), done = i < Math.floor(cyc), bw = pw * .78, bx = px + pw * .11, bh = ph * .13;
        g.fillStyle = on ? A + '.14)' : W_ + (done ? '.06)' : '.03)'); g.fillRect(bx, y, bw, bh);
        g.strokeStyle = on ? A + '.8)' : W_ + '.12)'; g.lineWidth = 1; g.strokeRect(bx, y, bw, bh);
        const code = String(284913 + i * 70417).slice(0, 6); const f = on ? Math.min(1, (cyc % 1) * 2.2) : done ? 1 : 0;
        g.font = `500 ${Math.max(8, bh * .5)}px "Geist Mono",monospace`; g.textBaseline = 'middle'; g.textAlign = 'left';
        for (let d = 0; d < 6; d++) { const ch = d / 6 < f ? code[d] : (on ? String((Math.floor(t * 20) + d * 3) % 10) : '·'); g.fillStyle = on ? A + (d / 6 < f ? '1)' : '.45)') : W_ + (done ? '.38)' : '.16)'); g.fillText(ch, bx + bw * .08 + d * bw * .14, y + bh / 2); }
      }
      g.font = `500 ${Math.max(8, s * .034)}px "Geist Mono",monospace`; g.textAlign = 'center'; g.fillStyle = W_ + '.4)';
      ['+44', '+1', '+31', '+49', '+33'].forEach((l, i) => { const a = -Math.PI / 2 + (i - 2) * .55 + Math.sin(t * .4) * .05, r = s * .52; g.fillText(l, cx + Math.cos(a) * r * 1.1, cy - ph * .1 + Math.sin(a) * r * .55); });
    },
    'giffgaff-esim'(g, t, w, h, m) {
      const s = Math.min(w, h) * .088, cx = w / 2, cy = h / 2 - 2, ry = Math.sin(t * .45) * .45 + m.x * .5, rx = -.32 + m.y * .3;
      const cw = 3.4, ch = 2.6, cut = .9;
      const out = [[-cw + cut, -ch], [cw, -ch], [cw, ch], [-cw, ch], [-cw, -ch + cut]].map(([x, y]) => P(x, y, 0, ry, rx, 16, cx, cy, s));
      g.strokeStyle = W_ + '.55)'; g.lineWidth = 1.2; g.beginPath(); out.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke();
      const back = [[-cw + cut, -ch], [cw, -ch], [cw, ch], [-cw, ch], [-cw, -ch + cut]].map(([x, y]) => P(x, y, 1, ry, rx, 16, cx, cy, s));
      g.strokeStyle = W_ + '.12)'; g.beginPath(); back.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke();
      const pads = [[-2.2, -1.5], [-2.2, 0], [-2.2, 1.5], [2.2, -1.5], [2.2, 0], [2.2, 1.5]];
      pads.forEach(([x, y], i) => { const q = [[x - .8, y - .55], [x + .8, y - .55], [x + .8, y + .55], [x - .8, y + .55]].map(([a, b]) => P(a, b, 0, ry, rx, 16, cx, cy, s)); const lit = (Math.floor(t * 1.6) % 6) === i; g.fillStyle = lit ? A + '.28)' : W_ + '.04)'; g.strokeStyle = lit ? A + '.95)' : W_ + '.3)'; g.beginPath(); q.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); g.stroke(); });
      const scan = ((t * .35) % 1) * 2 - 1;
      for (let i = 0; i <= 18; i++) for (let j = 0; j <= 12; j++) {
        const x = -1.15 + i / 18 * 2.3, y = -1.9 + j / 12 * 3.8, p = P(x, y, 0, ry, rx, 16, cx, cy, s);
        const d = Math.abs(y / 1.9 - scan), a = Math.max(0, 1 - d * 5);
        const bit = ((i * 7 + j * 13 + Math.floor(t * 2)) % 5) === 0;
        if (a > .05) dot(g, p[0], p[1], .9 + a * .7, A + (.25 + a * .7) + ')'); else if (bit) dot(g, p[0], p[1], .6, W_ + '.22)'); else dot(g, p[0], p[1], .45, W_ + '.07)');
      }
      g.font = `500 ${Math.max(8, Math.min(w, h) * .034)}px "Geist Mono",monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const lab = P(0, ch + .9, 0, ry, rx, 16, cx, cy, s); g.fillStyle = W_ + '.42)'; g.fillText('eUICC · +44', lab[0], lab[1]);
    },
    'new-tools'(g, t, w, h, m) {
      const cx = w / 2 + m.x * 6, cy = h / 2 + 6 + m.y * 6, R0 = Math.min(w, h) * .34, N = 6, rot = -Math.PI / 2 + m.x * .15;
      const ang = i => rot + i / N * TAU;
      g.lineWidth = 1;
      for (let k = 1; k <= 4; k++) { g.strokeStyle = W_ + (.06 + k * .02) + ')'; g.beginPath(); for (let i = 0; i <= N; i++) { const a = ang(i), r = R0 * k / 4; i ? g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.stroke(); }
      for (let i = 0; i < N; i++) { const a = ang(i); g.strokeStyle = W_ + '.10)'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R0, cy + Math.sin(a) * R0); g.stroke(); }
      const sw = t * .9; g.save(); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R0, rot + sw, rot + sw + .55); g.closePath(); g.clip();
      for (let i = 0; i < 30; i++) { const a = rot + sw + i / 30 * .55; g.strokeStyle = A + (i / 30 * .16) + ')'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R0, cy + Math.sin(a) * R0); g.stroke(); }
      g.restore();
      const S = [[.9, .55, .7, .8, .45, .65], [.5, .85, .6, .4, .9, .55], [.7, .6, .9, .55, .6, .8], [.45, .7, .5, .9, .7, .4], [.8, .4, .65, .6, .55, .9]];
      const cur = (t * .35) % S.length, a0 = Math.floor(cur), f = cur - a0, e = f < .8 ? 0 : (1 - Math.cos((f - .8) / .2 * Math.PI)) / 2;
      S.forEach((v, j) => {
        const on = j === a0, nx = (a0 + 1) % S.length;
        g.strokeStyle = on ? A + (.95 - e * .7) + ')' : j === nx ? A + (.25 + e * .7) + ')' : W_ + '.14)'; g.lineWidth = on || j === nx ? 1.4 : .9;
        g.beginPath();
        for (let i = 0; i <= N; i++) { const q = i % N, wob = Math.sin(t * 1.3 + q + j) * .03, r = R0 * (v[q] + wob), a = ang(q); i ? g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
        g.stroke();
        if (on) { g.fillStyle = A + (.08 * (1 - e)) + ')'; g.fill(); for (let q = 0; q < N; q++) { const r = R0 * v[q], a = ang(q); circ(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.2, A + '1)'); } }
      });
      g.font = `500 ${Math.max(8, Math.min(w, h) * .036)}px "Geist Mono",monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
      ['CHAT', 'CODE', 'AGENT', 'DOCS', 'API', 'PRICE'].forEach((l, i) => { const a = ang(i), r = R0 + 14; g.fillStyle = W_ + '.42)'; g.fillText(l, cx + Math.cos(a) * r, cy + Math.sin(a) * r); });
    },
    'more'(g, t, w, h, m) {
      const cx = w / 2, cy = h / 2 + 10, s = Math.min(w, h) * .055, ry = .6 + m.x * .5, rx = -.85 + m.y * .2, N = 15;
      const mx = m.x * 6, my = m.y * 6;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const x = (i - N / 2 + .5) * 1.1, z = (j - N / 2 + .5) * 1.1; const d = Math.hypot(x - mx, z - my); const y = -Math.sin(d * .9 - t * 2.2) * Math.exp(-d * .12) * 1.4;
        const p = P(x, y, z, ry, rx, 26, cx, cy, s); const hi = y < -1; dot(g, p[0], p[1], (hi ? 1.5 : 1) * p[3], hi ? A + '.95)' : W_ + (.2 + (-y + 1.4) / 2.8 * .5) + ')');
      }
    },
  };
  const els = [...document.querySelectorAll('.cover[data-cv]')];
  const live = new Set();
  function setup(el) {
    const fn = R[el.dataset.cv]; if (!fn) return; const cv = el.querySelector('canvas'); const g = cv.getContext('2d'); if (!g) return;
    const st = { el, cv, g, fn, w: 0, h: 0, m: { x: 0, y: 0 }, tm: { x: 0, y: 0 }, t: Math.random() * 10 };
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const size = () => { const r = cv.getBoundingClientRect(); st.w = r.width; st.h = r.height; cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); draw(st, 0); };
    new ResizeObserver(size).observe(cv);
    const host = el.closest('a,.g-fig,.cover-host') || el;
    if (FINE) { host.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); st.tm.x = ((e.clientX - r.left) / r.width - .5) * 2; st.tm.y = ((e.clientY - r.top) / r.height - .5) * 2; st.fast = 1; }, { passive: true }); host.addEventListener('pointerleave', () => { st.tm.x = st.tm.y = 0; st.fast = 0; }); }
    new IntersectionObserver(es => { if (es[0].isIntersecting) live.add(st); else live.delete(st); el.classList.toggle('on', es[0].isIntersecting); kick(); }, { rootMargin: '60px' }).observe(el);
  }
  function draw(st, dt) {
    const { g, w, h } = st; if (!w) return; st.t += dt * (st.fast ? 1.6 : 1); st.m.x += (st.tm.x - st.m.x) * .08; st.m.y += (st.tm.y - st.m.y) * .08;
    g.clearRect(0, 0, w, h); g.save(); try { st.fn(g, RM ? 4 : st.t, w, h, st.m); } catch (e) {} g.restore();
  }
  let raf = 0, last = 0;
  function loop(now) { raf = 0; const dt = last ? Math.min(.05, (now - last) / 1000) : 0; if (now - last < 31) { raf = requestAnimationFrame(loop); return; } last = now; live.forEach(st => draw(st, dt)); if (live.size && !RM && !document.hidden) raf = requestAnimationFrame(loop); }
  function kick() { if (!raf && !RM) { last = 0; raf = requestAnimationFrame(loop); } else if (RM) live.forEach(st => draw(st, 0)); }
  document.addEventListener('visibilitychange', kick);
  const init = () => els.forEach(setup);
  document.fonts && document.fonts.ready ? document.fonts.ready.then(init) : init();
})();
