// MUZHILI opening flight: a pair of peach-faced lovebirds fly in, draw a heart in the sky (one half each) and meet
// beak to beak at its top, then the lead bird carries Claude down to its spot, Claude hops off and the pair fly away.
// Each bird is a painted body (wings left out) plus a painted wing that flaps around the shoulder: the wing is
// squashed along its length, through edge-on, to below the belly and back. Plain canvas 2D, in screen pixels.
// createDragon({ rider, size, coarse, onDrop(pt), onDone() }) -> { fly() }   (same API as the old dragon)

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

// lovebirds.webp: one row of pieces [x, y, w, h]; bodies face right, wings stand upright with their root at `root`
const ART = {
  lead: { body: [0, 0, 640, 240], wing: [644, 0, 228, 526], root: [150.7, 499.5], back: [.70, .113] },
  mate: { body: [876, 0, 556, 192], wing: [1436, 0, 167, 455], root: [84.4, 434], back: [.70, .167] },
};
const SHOULDER = [.56, .30];   // where the wing root sits on the body, as fractions of the body picture
const WING_LEN = .78;          // wing length (root to tip) / body length
const img = new Image();
img.decoding = 'async'; img.src = '/assets/lusion/lovebirds.webp?v=1';   // starts loading with the module
const ready = img.decode().then(() => img);

// the heart: x = 16 sin^3 t, y = 13 cos t - 5 cos 2t - 2 cos 3t - cos 4t (y up); t = pi is the bottom tip,
// t = 0 / 2 pi the dip at the top; 32 units wide, about 29 tall
const hx = (t) => 16 * Math.pow(Math.sin(t), 3);
const hy = (t) => -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));

// a smooth path through points, walked by distance
function makePath(pts, n = 500) {
  const P = pts.map(([x, y]) => ({ x, y })), seg = [];
  const get = (i) => P[clamp(i, 0, P.length - 1)];
  for (let i = 0; i < P.length - 1; i++) {     // centripetal Catmull-Rom
    const p0 = i ? get(i - 1) : { x: 2 * P[0].x - P[1].x, y: 2 * P[0].y - P[1].y }, p1 = get(i), p2 = get(i + 1);
    const p3 = i + 2 < P.length ? get(i + 2) : { x: 2 * p2.x - p1.x, y: 2 * p2.y - p1.y };
    const d = (a, b) => Math.pow(Math.hypot(b.x - a.x, b.y - a.y) || 1e-4, .5);
    const t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
    const k = Math.max(4, Math.round(n / (P.length - 1)));
    for (let j = 0; j < k; j++) {
      const t = lerp(t1, t2, j / k);
      const L = (a, b, ta, tb) => ({ x: (tb - t) / (tb - ta) * a.x + (t - ta) / (tb - ta) * b.x, y: (tb - t) / (tb - ta) * a.y + (t - ta) / (tb - ta) * b.y });
      const A1 = L(p0, p1, 0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3);
      const B1 = L(A1, A2, 0, t2), B2 = L(A2, A3, t1, t3);
      seg.push(L(B1, B2, t1, t2));
    }
  }
  seg.push(P[P.length - 1]);
  const acc = [0];
  for (let i = 1; i < seg.length; i++) acc.push(acc[i - 1] + Math.hypot(seg[i].x - seg[i - 1].x, seg[i].y - seg[i - 1].y));
  const len = acc[acc.length - 1];
  const at = (s, out) => {
    s = clamp(s, 0, len);
    let lo = 0, hi = acc.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (acc[m] <= s) lo = m; else hi = m; }
    const f = (s - acc[lo]) / ((acc[hi] - acc[lo]) || 1);
    out.x = lerp(seg[lo].x, seg[hi].x, f); out.y = lerp(seg[lo].y, seg[hi].y, f); return out;
  };
  const near = (x, y) => { let b = 1e9, s = 0; seg.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if (d < b) { b = d; s = acc[i]; } }); return s; };
  // stroke the path from its start to distance s
  const trace = (g, s) => {
    g.moveTo(seg[0].x, seg[0].y);
    for (let i = 1; i < seg.length && acc[i] <= s; i++) g.lineTo(seg[i].x, seg[i].y);
    const e = at(s, { x: 0, y: 0 }); g.lineTo(e.x, e.y);
  };
  return { len, at, near, trace };
}
// arrival easing: starts at `a` times the mean speed, ends at `b` times it
const ease = (x, a, b) => { x = clamp(x, 0, 1); return (a + b - 2) * x * x * x + (3 - 2 * a - b) * x * x + a * x; };

export function createDragon({ rider = null, size = 86, coarse = false, onDrop, onDone } = {}) {
  const cv = document.createElement('canvas');
  cv.className = 'dragon-cv'; cv.setAttribute('aria-hidden', 'true');
  document.body.append(cv);
  const ctx = cv.getContext('2d');
  if (!ctx) { cv.remove(); throw new Error('no canvas'); }
  let W = 0, H = 0, dpr = 1;
  function layout() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
  }
  layout();

  // ---------------------------------------------------------------- sizes, the heart and the paths (built once)
  const L = clamp(Math.min(W, H) * .24, 100, 210);               // lead bird's body length on screen
  const LM = L * ART.mate.body[2] / ART.lead.body[2];             // the mate is a little smaller
  const hw = clamp(Math.min(W * .45, H * .56), 2.4 * L, 3.1 * L);  // heart width
  const sc = hw / 32, HX = W * (W > 900 ? .58 : .5), HY = H * (W > 900 ? .42 : .4) + 2 * sc;
  const heart = (t, out = {}) => { out.x = HX + hx(t) * sc; out.y = HY + hy(t) * sc; return out; };
  const tip = heart(Math.PI);
  // where each bird stops at the top: beak to beak just above the dip
  const gap = L * .04;
  const tEnd = (dx, side) => {                     // heart parameter whose x is dx from the centre, on the inner slope
    let lo = side < 0 ? 1.5 * Math.PI : .5 * Math.PI, hi = side < 0 ? 2 * Math.PI : 0;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (Math.abs(hx(m) * sc) > dx) lo = m; else hi = m; }
    return lo;
  };
  const tL = tEnd(L * .47 + gap, -1), tM = tEnd(LM * .47 + gap, 1);
  const meetY = (heart(tL).y + heart(tM).y) / 2;
  const heartPts = (t0, t1, n) => { const a = []; for (let i = 0; i <= n; i++) { const p = heart(lerp(t0, t1, i / n)); a.push([p.x, p.y]); } return a; };
  // lead: in from the right, low, to the tip, then up the left half
  const leadIn = makePath([[W + L * .8, tip.y - hw * .12], [HX + hw * .32, tip.y + hw * .03], [tip.x, tip.y]]);
  const leadHeart = makePath([...heartPts(Math.PI, tL, 24).slice(0, -1), [HX - (L * .47 + gap), meetY]]);
  // mate: in from the right, higher, hooks round under the tip, then up the right half
  const mateIn = makePath([[W + L * 1.5, tip.y - hw * .62], [HX + hw * .3, tip.y - hw * .2], [tip.x - hw * .07, tip.y + hw * .08], [tip.x, tip.y]]);
  const mateHeart = makePath([...heartPts(Math.PI, tM, 24).slice(0, -1), [HX + (LM * .47 + gap), meetY]]);
  // after the kiss: the lead carries Claude down to its spot (about W*.14, H*.82) and away; the mate follows
  const dropX = clamp(W * .14, 60, 190), dropY = H * .82;
  const leadOut = makePath([[HX - (L * .47 + gap), meetY], [lerp(HX, dropX, .45), lerp(meetY, dropY, .35) - L * .2],
    [dropX + L * .2, dropY + L * .14], [dropX - L * .5, dropY - H * .1], [-L * 1.6, dropY - H * .4]]);
  const mateOut = makePath([[HX + (LM * .47 + gap), meetY], [lerp(HX, dropX, .3) + L * .4, lerp(meetY, dropY, .3) - L * .6],
    [dropX + L * 1.1, dropY - L * .75], [dropX - L * .2, dropY - H * .22], [-L * 1.6, dropY - H * .55]]);
  const dropS = leadOut.near(dropX + L * .2, dropY + L * .14);

  const speed = clamp(Math.max(W, H) * .36, 300, 520);
  const DIN = Math.max(leadIn.len, mateIn.len) / speed;            // both reach the tip together
  const DH = 1.25 * leadHeart.len / speed;                           // and the top together, slowing down at the end
  const HOVER = 1.05;

  // ---------------------------------------------------------------- one bird
  function bird(art, len, flapHz, phase) {
    const k = len / art.body[2];                      // picture -> screen
    const bw = art.body[2] * k, bh = art.body[3] * k;
    // the upright wing is about root[1] tall in the picture (root at the bottom, tip at the top)
    return { art, k, bw, bh, wk: WING_LEN * len / art.root[1], hz: flapHz, ph: phase, x: 0, y: 0, vx: -1, vy: 0, face: -1, rot: 0, flap: 1, amp: 1 };
  }
  const lead = bird(ART.lead, L, 4.3, 0), mate = bird(ART.mate, LM, 4.8, 1.7);
  // a darker copy of each wing for the far side
  const shade = (art) => {
    const [x, y, w, h] = art.wing, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.drawImage(img, x, y, w, h, 0, 0, w, h);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(18,40,30,.42)'; g.fillRect(0, 0, w, h); return c;
  };

  function drawWing(b, src, sx, sy, s, tilt, scale) {
    const [x, y, w, h] = b.art.wing, [rx, ry] = b.art.root;
    ctx.save();
    ctx.translate(SHOULDER[0] * b.bw - b.bw / 2 + sx, SHOULDER[1] * b.bh - b.bh / 2 + sy);
    ctx.rotate(tilt);
    ctx.scale(b.wk * scale, b.wk * scale * s);
    if (src === img) ctx.drawImage(img, x, y, w, h, -rx, -ry, w, h);
    else ctx.drawImage(src, 0, 0, w, h, -rx, -ry, w, h);
    ctx.restore();
  }
  function drawBird(b) {
    const up = (1 + Math.cos(b.flap)) / 2;                         // 1 = wing raised, 0 = wing down
    const s = lerp(1, lerp(1, -.62, b.amp), 1 - up);               // squash along the wing: edge-on, then below the belly
    const tilt = -lerp(.1, .3, up) * (.6 + .4 * b.amp);            // the raised wing leans back
    const bob = Math.sin(b.flap) * b.bh * .05 * b.amp;             // the body lifts on the downstroke
    ctx.save();
    ctx.translate(b.x, b.y + bob);
    ctx.rotate(b.rot);
    ctx.scale(b.face, 1);
    drawWing(b, b.far, -b.bw * .03, -b.bh * .05, s, tilt - .08, .94);
    const [x, y, w, h] = b.art.body;
    ctx.drawImage(img, x, y, w, h, -b.bw / 2, -b.bh / 2, b.bw, b.bh);
    drawWing(b, img, 0, 0, s, tilt, 1);
    ctx.restore();
  }
  // a point on the bird's picture (fractions), in window pixels
  const birdPt = (b, fx, fy, out) => {
    const lx = (fx - .5) * b.bw * b.face, ly = (fy - .5) * b.bh + Math.sin(b.flap) * b.bh * .05 * b.amp;
    const c = Math.cos(b.rot), sn = Math.sin(b.rot);
    out.x = b.x + lx * c - ly * sn; out.y = b.y + lx * sn + ly * c; return out;
  };
  // turn to face the way it flies (through edge-on), lean into climbs and dives
  function steer(b, nx, ny, dt) {
    const vx = (nx - b.x) / Math.max(dt, 1e-3), vy = (ny - b.y) / Math.max(dt, 1e-3);
    b.x = nx; b.y = ny;
    const sp = Math.hypot(vx, vy);
    if (sp > 20) { b.vx = lerp(b.vx, vx / sp, clamp(dt * 9, 0, 1)); b.vy = lerp(b.vy, vy / sp, clamp(dt * 9, 0, 1)); }
    const want = Math.abs(b.vx) < .18 ? Math.sign(b.face) || -1 : Math.sign(b.vx);
    b.face = clamp(b.face + Math.sign(want - b.face) * dt * 7, -1, 1);
    if (Math.abs(b.face) < .02) b.face = want * .02;
    const sg = Math.sign(b.face);
    const r = clamp(Math.atan2(b.vy * sg, Math.max(Math.abs(b.vx), .25)), -.55, .55) * (Math.abs(b.vx) < .25 ? Math.abs(b.vx) / .25 : 1);
    b.rot = lerp(b.rot, r, clamp(dt * 8, 0, 1));
  }

  // ---------------------------------------------------------------- the heart line and little hearts
  // the line each bird leaves behind: its own path up to where it is, then (at the kiss) the last bit into the dip
  const heartLine = (path, s, t0, t1, alpha) => {
    if (alpha <= 0 || s <= 0) return;
    ctx.beginPath(); path.trace(ctx, s);
    if (t1 !== t0) { const n = Math.max(2, Math.ceil(Math.abs(t1 - t0) / .05)); for (let i = 0; i <= n; i++) { const p = heart(lerp(t0, t1, i / n)); ctx.lineTo(p.x, p.y); } }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(255,120,150,${(.18 * alpha).toFixed(3)})`; ctx.lineWidth = clamp(L * .09, 8, 18); ctx.stroke();
    ctx.strokeStyle = `rgba(255,96,132,${(.85 * alpha).toFixed(3)})`; ctx.lineWidth = clamp(L * .022, 2, 4.5); ctx.stroke();
  };
  const NHP = coarse ? 18 : 30, hearts = [];
  for (let i = 0; i < NHP; i++) hearts.push({ life: 0, max: 0, x: 0, y: 0, vx: 0, vy: 0, s: 1, c: 0 });
  let hNext = 0;
  const COLS = ['255,96,132', '255,140,110', '255,182,193'];
  function pop(x, y, spread, n, up = 70) {
    for (let i = 0; i < n; i++) {
      const h = hearts[hNext]; hNext = (hNext + 1) % NHP;
      h.x = x + (Math.random() - .5) * spread; h.y = y + (Math.random() - .5) * spread * .6;
      h.vx = (Math.random() - .5) * 60; h.vy = -up * (.6 + Math.random() * .8); h.life = 0; h.max = 1 + Math.random() * .9;
      h.s = clamp(L * .05, 5, 11) * (.7 + Math.random() * .7); h.c = i % COLS.length;
    }
  }
  function drawHearts(dt) {
    for (const h of hearts) {
      if (!h.max) continue;
      h.life += dt; const f = h.life / h.max;
      if (f >= 1) { h.max = 0; continue; }
      h.x += h.vx * dt; h.y += h.vy * dt; h.vx *= .98;
      const a = Math.min(1, f * 6) * (1 - f), s = h.s * (.8 + .4 * Math.sin(f * Math.PI));
      ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(Math.sin(h.life * 3 + h.c) * .25); ctx.scale(s / 10, s / 10);
      ctx.beginPath(); ctx.moveTo(0, 3); ctx.bezierCurveTo(0, 0, -5, -4, -9, 0); ctx.bezierCurveTo(-12, 4, -6, 9, 0, 13);
      ctx.bezierCurveTo(6, 9, 12, 4, 9, 0); ctx.bezierCurveTo(5, -4, 0, 0, 0, 3);
      ctx.fillStyle = `rgba(${COLS[h.c]},${a.toFixed(3)})`; ctx.fill(); ctx.restore();
    }
  }

  // ---------------------------------------------------------------- flight
  function fly() {
    const onResize = () => layout();
    addEventListener('resize', onResize);
    let t0 = 0, last = 0, raf = 0, ended = false, started = false, dropped = !rider, lastScr = null, kissed = false;
    let sL = 0, sM = 0, outT = 0;                    // distance along the way out, time since leaving
    const p = { x: 0, y: 0 }, q = { x: 0, y: 0 };
    leadIn.at(0, p); lead.x = p.x; lead.y = p.y; mateIn.at(0, q); mate.x = q.x; mate.y = q.y;
    const T1 = DIN, T2 = DIN + DH, T3 = T2 + HOVER;

    const step = (now) => {
      if (done) return;
      if (!t0) t0 = last = now;
      const dt = Math.min((now - last) / 1000, .05); last = now;
      const t = (now - t0) / 1000;
      let trL = 0, trM = 0, clL = 0, clM = 0, lineA = 1;   // trail lengths, and how far the dip is closed (0..1)
      if (t < T1) {                                                // in to the tip
        const f = t / DIN;
        leadIn.at(f * leadIn.len, p); mateIn.at(f * mateIn.len, q);
        lead.amp = mate.amp = 1;
      } else if (t < T2) {                                         // up the two halves of the heart
        const f = ease((t - T1) / DH, 1.25, .12);
        leadHeart.at(f * leadHeart.len, p); mateHeart.at(f * mateHeart.len, q);
        trL = f * leadHeart.len; trM = f * mateHeart.len;
        lead.amp = mate.amp = 1 - .35 * f;
      } else if (t < T3) {                                         // the kiss: hover beak to beak
        const f = (t - T2) / HOVER;
        leadHeart.at(leadHeart.len, p); mateHeart.at(mateHeart.len, q);
        p.y += Math.sin(f * Math.PI * 2) * L * .03; q.y += Math.sin(f * Math.PI * 2 + .6) * L * .03;
        const close = Math.min(1, f * 4);
        trL = leadHeart.len; trM = mateHeart.len; clL = clM = close;
        lead.amp = mate.amp = .6;
        if (!kissed && f > .2) { kissed = true; pop(HX, meetY - L * .05, L * .4, coarse ? 8 : 12, 80); }
      } else {                                                     // away: Claude's spot, then out to the left
        outT += dt;
        const nearDrop = dropped ? 0 : Math.exp(-Math.pow((sL - dropS) / (L * .9), 2));
        const v = speed * Math.min(1, .35 + outT * 1.4) * (1 - .5 * nearDrop);
        sL += v * dt; leadOut.at(sL, p);
        if (outT > .18) sM += speed * Math.min(1.05, .35 + (outT - .18) * 1.4) * dt;
        mateOut.at(sM, q);
        trL = leadHeart.len; trM = mateHeart.len; clL = clM = 1; lineA = Math.max(0, 1 - outT / 1.6);
        lead.amp = mate.amp = 1;
        if (Math.random() < dt * 2.2) pop((p.x + q.x) / 2, (p.y + q.y) / 2, L * .6, 1, 40);
      }
      steer(lead, p.x, p.y, dt); steer(mate, q.x, q.y, dt);
      // at the top they face each other whatever the last few pixels of the path said
      if (t >= T2 - .25 && t < T3) {
        const k = clamp(dt * 8, 0, 1);
        lead.face = lerp(lead.face, 1, k); mate.face = lerp(mate.face, -1, k); lead.rot = lerp(lead.rot, .05, k); mate.rot = lerp(mate.rot, -.05, k);
      }
      lead.flap += dt * Math.PI * 2 * lead.hz * (t >= T2 && t < T3 ? 1.25 : 1);
      mate.flap += dt * Math.PI * 2 * mate.hz * (t >= T2 && t < T3 ? 1.25 : 1);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      if (t > T1) {
        const pulse = t > T2 ? 1 + .05 * Math.sin(Math.min(1, (t - T2) / .5) * Math.PI) : 1;
        ctx.save(); ctx.translate(HX, HY); ctx.scale(pulse, pulse); ctx.translate(-HX, -HY);
        heartLine(leadHeart, trL, tL, lerp(tL, 2 * Math.PI, clL), lineA); heartLine(mateHeart, trM, tM, lerp(tM, 0, clM), lineA);
        ctx.restore();
      }
      drawBird(mate); drawBird(lead);
      drawHearts(dt);
      if (!started) { started = true; cv.classList.add('on'); }

      // Claude sits on the lead bird's back and leans with it; hops off at its spot
      if (rider && !dropped) {
        const rp = birdPt(lead, ART.lead.back[0], ART.lead.back[1] + .04, { x: 0, y: 0 });
        const sc2 = clamp(lead.bh * .78 / size, .42, .85);
        rider.style.transform = `translate3d(${(rp.x - size / 2).toFixed(1)}px,${(rp.y - size * (112 / 120)).toFixed(1)}px,0) rotate(${(lead.rot * 180 / Math.PI).toFixed(1)}deg) scale(${sc2.toFixed(3)})`;
        if (t >= T3 && sL >= dropS) {
          dropped = true;
          const vx = lastScr ? (rp.x - lastScr[0]) / Math.max(dt, 1e-3) : 0;
          rider.remove();
          if (onDrop) onDrop({ x: rp.x, y: rp.y, vx, vy: 300 });
          pop(rp.x, rp.y, L * .3, coarse ? 5 : 8, 60);
        }
        lastScr = [rp.x, rp.y];
      }
      // done once both birds are out of the window
      if (!ended && dropped && t > T3) {
        const gone = (b) => b.x < -b.bw * .7 || b.y < -b.bw * .7;
        if (gone(lead) && gone(mate)) { ended = true; cv.style.transition = 'opacity .4s'; cv.style.opacity = '0'; setTimeout(finish, 400); }
      }
      if (t > T3 + 8 && !ended) { ended = true; finish(); return; }
      raf = requestAnimationFrame(step);
    };
    let done = false;
    function finish() {
      if (done) return; done = true;
      cancelAnimationFrame(raf);
      removeEventListener('resize', onResize);
      if (rider && !dropped) { dropped = true; rider.remove(); if (onDrop) onDrop(null); }
      cv.width = cv.height = 0; cv.remove();
      if (onDone) onDone();
    }
    // the picture is normally loaded long before; if it is not there within 2.5 s, Claude just hops in
    const giveUp = setTimeout(() => { if (!raf) finish(); }, 2500);
    ready.then(() => {
      clearTimeout(giveUp); if (done) return;
      lead.far = shade(ART.lead); mate.far = shade(ART.mate);
      raf = requestAnimationFrame(step);
    }, () => finish());
    return finish;
  }

  return { fly };
}
export const createLovebirds = createDragon;
