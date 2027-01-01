// Claude, the site's little companion: a blocky coral Claude doll (pixel style, Claude's #d97757) that
// lives along the bottom of the window.
// It watches the pointer, blinks, breathes and wanders; it jumps when tapped (a double tap: a flip),
// purrs when petted (stroke it back and forth), can be picked up and thrown (it bounces off the edges,
// gets dizzy after a hard landing and splashes the page ink), nods off when nobody is around and wakes
// with a start. It talks in short bubbles in the page's language and can be tucked away with ×.
// Plain DOM + SVG transforms, no dependencies; it costs a handful of style writes per frame.

// the doll, drawn in pixel blocks on a 120×120 box with its feet at y = 112 (`k` is kept for callers)
export const palSVG = (k = 'p') => `<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false" shape-rendering="crispEdges">
<g class="p-b">
 <g class="p-ll" fill="#b85a3a"><rect x="32" y="92" width="8" height="20"/><rect x="66" y="92" width="8" height="20"/></g>
 <g class="p-lr" fill="#b85a3a"><rect x="46" y="92" width="8" height="20"/><rect x="80" y="92" width="8" height="20"/></g>
 <g class="p-al"><rect x="12" y="60" width="16" height="14" fill="#c9673f"/></g>
 <g class="p-ar"><rect x="92" y="60" width="16" height="14" fill="#c9673f"/></g>
 <g class="p-an"></g>
 <rect x="24" y="40" width="72" height="56" rx="2" fill="#d97757"/>
 <rect x="24" y="40" width="72" height="8" rx="2" fill="#e8977a"/>
 <rect x="24" y="88" width="72" height="8" rx="2" fill="#c4633f"/>
 <rect x="28" y="44" width="10" height="4" fill="#f3b79f" opacity=".8"/>
 <g class="p-face">
  <rect class="p-blush" x="33" y="73" width="10" height="5" fill="#ff8a7a" opacity=".45"/>
  <rect class="p-blush" x="77" y="73" width="10" height="5" fill="#ff8a7a" opacity=".45"/>
  <g class="p-eo"><g class="p-eyes">
   <rect x="43" y="54" width="8" height="15" fill="#1a1210"/><rect x="45" y="56" width="3" height="3" fill="#fff" opacity=".9"/>
   <rect x="69" y="54" width="8" height="15" fill="#1a1210"/><rect x="71" y="56" width="3" height="3" fill="#fff" opacity=".9"/>
  </g></g>
  <g class="p-eh" fill="#1a1210"><rect x="41" y="62" width="4" height="4"/><rect x="45" y="58" width="4" height="4"/><rect x="49" y="62" width="4" height="4"/>
   <rect x="67" y="62" width="4" height="4"/><rect x="71" y="58" width="4" height="4"/><rect x="75" y="62" width="4" height="4"/></g>
  <g class="p-ec" fill="#1a1210"><rect x="41" y="62" width="12" height="4"/><rect x="67" y="62" width="12" height="4"/></g>
  <g class="p-ed" fill="#1a1210"><rect x="41" y="56" width="4" height="4"/><rect x="49" y="56" width="4" height="4"/><rect x="45" y="60" width="4" height="4"/><rect x="41" y="64" width="4" height="4"/><rect x="49" y="64" width="4" height="4"/>
   <rect x="67" y="56" width="4" height="4"/><rect x="75" y="56" width="4" height="4"/><rect x="71" y="60" width="4" height="4"/><rect x="67" y="64" width="4" height="4"/><rect x="75" y="64" width="4" height="4"/></g>
  <g class="p-ms"></g>
  <rect class="p-mo" x="56" y="74" width="8" height="8" fill="#4a1c12"/>
  <g class="p-mg" fill="#4a1c12"><rect x="52" y="74" width="4" height="4"/><rect x="56" y="78" width="8" height="4"/><rect x="64" y="74" width="4" height="4"/></g>
  <rect class="p-mf" x="55" y="77" width="10" height="3" fill="#4a1c12"/>
 </g>
 <g class="p-stars" fill="#ffc94d"><path d="M60 14l1.6 4.4L66 20l-4.4 1.6L60 26l-1.6-4.4L54 20l4.4-1.6Z"/><path d="M60 14l1.6 4.4L66 20l-4.4 1.6L60 26l-1.6-4.4L54 20l4.4-1.6Z" transform="rotate(120 60 40)"/><path d="M60 14l1.6 4.4L66 20l-4.4 1.6L60 26l-1.6-4.4L54 20l4.4-1.6Z" transform="rotate(240 60 40)"/></g>
</g>
</svg>`;

const ORIGINS = { 'p-b': '60px 112px', 'p-al': '28px 67px', 'p-ar': '92px 67px', 'p-ll': '53px 92px', 'p-lr': '67px 92px', 'p-an': '60px 40px', 'p-eo': '60px 61.5px', 'p-stars': '60px 40px' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = a => a[Math.floor(Math.random() * a.length)];
const rnd = (a, b) => a + Math.random() * (b - a);

export function createPal({ lines = {}, labels = {}, splash, step, reduce = false, coarse = false } = {}) {
  const S = coarse ? 66 : 86;                    // figure size in CSS px
  const root = document.createElement('div');
  root.className = 'pal';
  root.style.setProperty('--s', S + 'px');
  root.innerHTML = `<i class="pal-shadow"></i><button class="pal-body" type="button" aria-label="Claude">${palSVG('palMain')}</button>
    <div class="pal-say" aria-hidden="true"><span></span></div>
    <button class="pal-x" type="button" aria-label="${labels.hide || 'Hide'}" title="${labels.hide || 'Hide'}">×</button>`;
  const tab = document.createElement('button');
  tab.className = 'pal-tab'; tab.type = 'button';
  tab.setAttribute('aria-label', labels.show || 'Show Claude'); tab.title = labels.show || 'Show Claude';
  tab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.3 7.2 7.2 2.3-7.2 2.3L12 21.5l-2.3-7.2L2.5 12l7.2-2.3Z" fill="currentColor"/></svg>';
  document.body.append(root, tab);

  const q = s => root.querySelector(s), qa = s => [...root.querySelectorAll(s)];
  const body = q('.pal-body'), shadow = q('.pal-shadow'), bubble = q('.pal-say'), bubbleText = q('.pal-say span'), xBtn = q('.pal-x');
  const g = {};
  for (const c of ['p-b', 'p-al', 'p-ar', 'p-ll', 'p-lr', 'p-an', 'p-eo', 'p-eyes', 'p-stars', 'p-eh', 'p-ec', 'p-ed', 'p-ms', 'p-mo', 'p-mg', 'p-mf']) {
    g[c] = q('.' + c);
    if (ORIGINS[c]) { g[c].style.transformBox = 'view-box'; g[c].style.transformOrigin = ORIGINS[c]; }
  }
  const blush = qa('.p-blush');
  const tf = (el, v) => { if (el._t !== v) { el._t = v; el.style.transform = v; } };

  // ---------------------------------------------------------------- state
  let W = innerWidth, H = innerHeight;
  const PAD = coarse ? 8 : 10;
  const floorY = () => H - PAD;                  // screen y of the ground line
  const me = { x: S * .9, y: -S * 1.4, vx: 0, vy: 0, mode: 'away', dir: 1 };
  const spr = { sq: 0, sqv: 0, tilt: 0, tiltv: 0, ant: 0, antv: 0, flip: -1 };
  const look = { x: 0, y: 0, tx: 0, ty: 0, until: 0 };
  const ptr = { x: W * .5, y: H * .5, has: false, t: 0 };
  let clock = 0, lastInput = performance.now(), blinkAt = 2, blinkT = -1, nextIdle = rnd(4, 7), act = null, actT = 0;
  let hover = false, petUntil = 0, revs = [], lastMX = 0, heartT = 0, zT = 0, dizzyUntil = 0, happyUntil = 0, talkUntil = 0;
  let walkTo = null, stepPhase = 0, lastStepSign = 1, prevVx = 0, taps = [], scrollY0 = scrollY, scrollSaid = 0;
  let drag = null, raf = 0, lastT = 0, hidden = false;
  try { hidden = localStorage.getItem('mzl-pal') === 'off'; } catch (e) { /* storage blocked: stay visible */ }

  // ---------------------------------------------------------------- talking
  // returns whether the line was shown (an ambient remark waits for a quiet moment)
  function say(key, { ambient = false, ms } = {}) {
    if (me.mode === 'away' || hidden) return false;
    const now = performance.now();
    if (ambient && now < talkUntil) return false;
    const text = Array.isArray(lines[key]) ? pick(lines[key]) : (lines[key] || key);
    if (!text) return false;
    bubbleText.textContent = text;
    bubble.classList.remove('show'); void bubble.offsetWidth; bubble.classList.add('show');
    talkUntil = now + (ms || 1700 + text.length * 70);
    return true;
  }

  // ---------------------------------------------------------------- face
  function face(eyes, mouth) {
    const e = { open: 'p-eo', happy: 'p-eh', closed: 'p-ec', dizzy: 'p-ed' }[eyes];
    for (const c of ['p-eo', 'p-eh', 'p-ec', 'p-ed']) g[c].style.display = c === e ? '' : 'none';
    const m = { smile: 'p-ms', o: 'p-mo', grin: 'p-mg', flat: 'p-mf' }[mouth];
    for (const c of ['p-ms', 'p-mo', 'p-mg', 'p-mf']) g[c].style.display = c === m ? '' : 'none';
  }
  function particle(cls, text, dx, dy) {
    const s = document.createElement('i');
    s.className = 'pal-fx ' + cls; s.textContent = text;
    s.style.left = (S / 2 + dx) + 'px'; s.style.top = (S * .2 + dy - me.y) + 'px';
    root.appendChild(s); setTimeout(() => s.remove(), 1600);
  }

  // ---------------------------------------------------------------- motion helpers
  const grounded = () => me.mode === 'idle' || me.mode === 'walk' || me.mode === 'sleep';
  function jump(vy, vx = 0) {
    me.mode = 'air'; me.vy = vy; me.vx = vx; walkTo = null;
    spr.sqv += 6; spr.antv -= 6;
  }
  function wake() {
    if (me.mode !== 'sleep') return;
    me.mode = 'idle'; say('wake'); if (!reduce) jump(420);
  }
  // from: optional take-off point in window pixels ({x, y: feet, vx, vy}), e.g. jumping off the intro dragon
  function enter(from) {
    me.mode = 'air'; me.x = clamp(me.x, S * .7, W - S * .7); me.y = -S * 1.2; me.vy = reduce ? 0 : 760; me.vx = 0;
    if (from && !reduce) {
      me.x = clamp(from.x, S * .55, W - S * .55); me.y = clamp(floorY() - from.y, 0, floorY() - S - 8);
      me.vy = from.vy != null ? from.vy : 320; me.vx = clamp((from.vx || 0) * .3, -260, 260); spr.tiltv += me.vx > 0 ? 90 : -90;
    }
    if (reduce) me.y = 0;
    root.classList.remove('gone'); tab.classList.remove('show');
    kick();
  }

  // ---------------------------------------------------------------- input
  body.addEventListener('pointerdown', e => {
    if (me.mode === 'away') return;
    // Claude handles its own taps: they do not also drop ink on the page underneath
    e.preventDefault(); e.stopPropagation(); wake();
    body.setPointerCapture(e.pointerId);
    const fy = floorY() - me.y;               // screen y of the feet
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: e.clientX - me.x, oy: e.clientY - fy, on: false, vx: 0, vy: 0, lx: e.clientX, ly: e.clientY, lt: performance.now(), shakes: 0, sgn: 0 };
  });
  body.addEventListener('pointermove', e => {
    // petting: stroking back and forth over the figure
    if (!drag || !drag.on) {
      const s = Math.sign(e.clientX - lastMX);
      if (s && Math.abs(e.clientX - lastMX) > 1.5) { if (s !== (body._s || 0)) { revs.push(performance.now()); body._s = s; } }
      lastMX = e.clientX;
      const now = performance.now(); revs = revs.filter(t => now - t < 1100);
      if (revs.length >= 3 && grounded()) { if (now > petUntil) say('pet'); petUntil = now + 700; }
    }
    if (!drag || e.pointerId !== drag.id) return;
    const now = performance.now(), dt = Math.max(1, now - drag.lt) / 1000;
    if (!drag.on && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 5) { drag.on = true; me.mode = 'drag'; walkTo = null; say('grab'); }
    if (!drag.on) return;
    const vx = (e.clientX - drag.lx) / dt, vy = (e.clientY - drag.ly) / dt;
    drag.vx += (vx - drag.vx) * .5; drag.vy += (vy - drag.vy) * .5;
    const sg = Math.sign(vx);
    if (Math.abs(vx) > 900 && sg && sg !== drag.sgn) { drag.shakes++; drag.sgn = sg; }
    drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = now;
  });
  const release = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (d.on) {
      const vx = clamp(d.vx, -2600, 2600), vy = clamp(-d.vy, -2600, 2600);
      me.mode = 'air'; me.vx = vx; me.vy = vy;
      if (d.shakes >= 4) dizzyUntil = performance.now() + 1800;
      if (Math.hypot(vx, vy) > 1100) say('throw');
      return;
    }
    tap();
  };
  body.addEventListener('pointerup', release);
  body.addEventListener('pointercancel', release);
  body.addEventListener('pointerenter', () => { hover = true; });
  body.addEventListener('pointerleave', () => { hover = false; revs = []; });
  // keyboard: Enter / Space press the button
  body.addEventListener('click', e => { if (e.detail === 0) tap(); });
  function tap() {
    const now = performance.now();
    taps = taps.filter(t => now - t < 600); taps.push(now);
    happyUntil = now + 900;
    if (reduce) { say('tap'); return; }
    if (taps.length >= 2) { taps = []; spr.flip = 0; jump(Math.max(900, me.vy + 500)); say('flip'); return; }
    if (grounded() || me.mode === 'air') { jump(rnd(520, 640) + (me.mode === 'air' ? 120 : 0)); }
    say(taps.length === 1 && Math.random() < .25 ? 'hi' : 'tap');
  }
  xBtn.addEventListener('click', () => {
    say('bye');
    try { localStorage.setItem('mzl-pal', 'off'); } catch (e) { /* not remembered: fine */ }
    me.mode = 'leave'; me.vy = 520; me.vx = 0; kick();
  });
  tab.addEventListener('click', () => {
    hidden = false;
    try { localStorage.removeItem('mzl-pal'); } catch (e) { /* not remembered: fine */ }
    enter(); setTimeout(() => say('back'), 450);
  });

  addEventListener('pointermove', e => {
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.has = true; ptr.t = performance.now();
    lastInput = ptr.t; wake();
  }, { passive: true });
  addEventListener('keydown', () => { lastInput = performance.now(); wake(); });
  addEventListener('scroll', () => {
    const now = performance.now();
    lastInput = now; wake();
    const dy = scrollY - scrollY0; scrollY0 = scrollY;
    // a hard fling: it hops and protests (not too often)
    if (Math.abs(dy) > 260 && grounded() && now - scrollSaid > 9000 && !reduce) { scrollSaid = now; jump(380); say('scroll', { ambient: true }); }
  }, { passive: true });
  addEventListener('resize', () => { W = innerWidth; H = innerHeight; me.x = clamp(me.x, S * .55, W - S * .55); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });

  // ---------------------------------------------------------------- frame
  const G = 2400;
  function update(dt, now) {
    clock += dt;
    const t = now;
    // ---- physics
    if (me.mode === 'air' || me.mode === 'leave') {
      me.vy -= G * dt; me.x += me.vx * dt; me.y += me.vy * dt;
      if (me.mode === 'air') {
        const lo = S * .5, hi = W - S * .5;
        if (me.x < lo) { me.x = lo; me.vx = Math.abs(me.vx) * .55; spr.tiltv += 120; }
        if (me.x > hi) { me.x = hi; me.vx = -Math.abs(me.vx) * .55; spr.tiltv -= 120; }
        const top = floorY() - S - 8;
        if (me.y > top) { me.y = top; me.vy = -Math.abs(me.vy) * .4; }
        if (me.y <= 0 && me.vy < 0) {
          const impact = -me.vy; me.y = 0;
          spr.sqv -= Math.min(9, impact / 120); spr.antv += Math.min(14, impact / 90);
          if (impact > 1250) { dizzyUntil = Math.max(dizzyUntil, t + 1700); splash && splash(me.x, floorY() - 4); say('dizzy'); }
          if (impact > 420) { me.vy = impact * .36; me.vx *= .7; }
          else { me.vy = 0; me.mode = 'idle'; spr.flip = -1; step && step(me.x, floorY() - 4); }
        }
      } else if (me.y < -S * 1.6) { me.mode = 'away'; root.classList.add('gone'); tab.classList.add('show'); hidden = true; }
    } else if (me.mode === 'drag' && drag) {
      me.x = clamp(drag.lx - drag.ox, S * .5, W - S * .5);
      me.y = Math.max(0, floorY() - (drag.ly - drag.oy));
      me.vx = drag.vx;
    } else if (grounded()) {
      me.y = 0;
      me.vx *= Math.exp(-10 * dt);
    }
    // ---- choosing what to do while standing around
    const idleFor = (t - lastInput) / 1000;
    if (me.mode === 'idle' && !reduce) {
      if (idleFor > 24 && !hover) { me.mode = 'sleep'; walkTo = null; act = null; }
      else if (!walkTo && !hover && ptr.has && ptr.y > H * .58 && Math.abs(ptr.x - me.x) > 280 && t - ptr.t < 2500) {
        walkTo = clamp(ptr.x - Math.sign(ptr.x - me.x) * 150, S, W - S);   // the pointer is down here: come closer
      } else if ((nextIdle -= dt) <= 0) {
        nextIdle = rnd(3.5, 7.5);
        const r = Math.random();
        if (r < .28) walkTo = clamp(me.x + rnd(-1, 1) * W * .3, S, W - S);
        else { act = pick(['wave', 'look', 'hop', 'boing', 'look']); actT = 0; if (act === 'hop') jump(330); if (act === 'boing') spr.antv += 18; if (act === 'look') { look.tx = pick([-3.4, 3.4]); look.ty = rnd(-1.5, 1); look.until = t + 1300; } }
      }
      if (walkTo !== null) me.mode = 'walk';
    }
    if (me.mode === 'walk') {
      const d = walkTo - me.x, sp = coarse ? 85 : 115;
      if (Math.abs(d) < 4 || hover || drag) { me.mode = 'idle'; walkTo = null; }
      else { me.dir = Math.sign(d); me.x += me.dir * Math.min(Math.abs(d), sp * dt); stepPhase += dt * 11; }
      // ink footprints, one per step
      const sgn = Math.sign(Math.sin(stepPhase));
      if (sgn !== lastStepSign) { lastStepSign = sgn; step && step(me.x + sgn * S * .1, floorY() - 3); }
    }
    if (act) { actT += dt; if (actT > 1.4) act = null; }

    // ---- springs: squash/stretch, tilt, antenna
    const accel = (me.vx - prevVx) / Math.max(dt, 1e-3); prevVx = me.vx;
    spr.sqv += (-spr.sq * 260 - spr.sqv * 13) * dt; spr.sq += spr.sqv * dt;
    if (me.mode === 'air') spr.sq += (clamp(me.vy / 5000, -.12, .16) - spr.sq) * Math.min(1, dt * 10);
    let tiltT = 0;
    if (me.mode === 'drag') tiltT = clamp(-me.vx * .018, -38, 38);
    else if (me.mode === 'air') tiltT = clamp(me.vx * .012, -22, 22);
    else if (me.mode === 'walk') tiltT = me.dir * 5 + Math.sin(stepPhase * 2) * 2;
    else if (ptr.has && me.mode !== 'sleep') tiltT = clamp((ptr.x - me.x) / W * 14, -7, 7);
    if (t < dizzyUntil) tiltT += Math.sin(clock * 9) * 9;
    if (me.mode === 'sleep') tiltT = 6;
    spr.tiltv += ((tiltT - spr.tilt) * 140 - spr.tiltv * 12) * dt; spr.tilt += spr.tiltv * dt;
    spr.antv += (-spr.ant * 170 - spr.antv * 6) * dt - accel * .0016 + (me.mode === 'air' ? -me.vy * .00002 : 0);
    spr.ant += spr.antv * dt;
    if (spr.flip >= 0) { spr.flip = Math.min(1, spr.flip + dt / .62); if (spr.flip >= 1) spr.flip = -1; }

    // ---- expression
    const petting = t < petUntil, dizzy = t < dizzyUntil;
    let eyes = 'open', mouth = 'smile';
    if (me.mode === 'sleep') { eyes = 'closed'; mouth = 'flat'; }
    else if (dizzy) { eyes = 'dizzy'; mouth = 'o'; }
    else if (me.mode === 'drag' || (me.mode === 'air' && Math.abs(me.vx) > 900)) { mouth = 'o'; }
    else if (petting || t < happyUntil || hover) { eyes = petting || t < happyUntil ? 'happy' : 'open'; mouth = 'grin'; }
    face(eyes, mouth);
    blush.forEach(b => b.setAttribute('opacity', petting || hover ? '.8' : '.45'));
    g['p-stars'].style.display = dizzy ? '' : 'none';
    if (dizzy) tf(g['p-stars'], `rotate(${(clock * 360) % 360}deg)`);

    // ---- eyes follow the pointer (or look around)
    if (t < look.until) { /* scripted glance */ }
    else if (ptr.has) {
      const ex = me.x, ey = floorY() - me.y - S * .5;
      const dx = ptr.x - ex, dy = ptr.y - ey, len = Math.hypot(dx, dy) || 1, k = Math.min(1, len / 220);
      look.tx = dx / len * 3.4 * k; look.ty = dy / len * 2.6 * k;
    }
    look.x += (look.tx - look.x) * Math.min(1, dt * 12); look.y += (look.ty - look.y) * Math.min(1, dt * 12);
    tf(g['p-eyes'], `translate(${look.x.toFixed(2)}px,${look.y.toFixed(2)}px)`);
    // blinking
    if ((blinkAt -= dt) <= 0) { blinkT = 0; blinkAt = Math.random() < .2 ? .22 : rnd(2.2, 5.5); }
    let lid = 1;
    if (blinkT >= 0) { blinkT += dt; lid = blinkT < .07 ? 1 - blinkT / .07 * .9 : blinkT < .16 ? .1 + (blinkT - .07) / .09 * .9 : 1; if (blinkT >= .16) blinkT = -1; }
    tf(g['p-eo'], `scaleY(${lid.toFixed(3)})`);

    // ---- limbs
    let al = 0, ar = 0, ll = 0, lr = 0;
    if (me.mode === 'walk') { const s = Math.sin(stepPhase); ll = s * 24; lr = -s * 24; al = -s * 14; ar = -s * 14; }
    else if (me.mode === 'drag') { const sw = clamp(-me.vx * .02, -30, 30); ll = sw + Math.sin(clock * 14) * 10; lr = sw - Math.sin(clock * 14) * 10; al = 40 + Math.sin(clock * 18) * 15; ar = -40 - Math.sin(clock * 18 + 1) * 15; }
    else if (me.mode === 'air') { al = 55; ar = -55; ll = -12; lr = 12; }
    else if (me.mode === 'sleep') { al = -28; ar = 28; }
    else if (act === 'wave' || hover) { ar = -60 - Math.sin(clock * 12) * 22; al = petting ? 30 + Math.sin(clock * 16) * 10 : 6; }
    else if (petting) { al = 30 + Math.sin(clock * 16) * 10; ar = -30 - Math.sin(clock * 16) * 10; }
    else { al = Math.sin(clock * 2.2) * 4; ar = -al; }
    tf(g['p-al'], `rotate(${al.toFixed(1)}deg)`); tf(g['p-ar'], `rotate(${ar.toFixed(1)}deg)`);
    // the four short legs step in alternate pairs (lifted, not swung); dangling and kicking tilt them a little
    const legT = v => me.mode === 'walk' ? `translateY(${(-Math.max(0, v / 24) * 5).toFixed(2)}px)` : `rotate(${(v * .4).toFixed(1)}deg)`;
    tf(g['p-ll'], legT(ll)); tf(g['p-lr'], legT(lr));
    tf(g['p-an'], `rotate(${clamp(spr.ant, -40, 40).toFixed(1)}deg)`);

    // ---- body: breathing, bobbing, squash and stretch, purring, the flip
    const breath = me.mode === 'sleep' ? Math.sin(clock * 1.3) * .035 : Math.sin(clock * 2.4) * .014;
    const bob = me.mode === 'walk' ? -Math.abs(Math.sin(stepPhase)) * 4 : 0;
    const purr = petting ? Math.sin(clock * 40) * 1.2 : 0;
    const sq = clamp(spr.sq + breath, -.35, .35);
    const rot = spr.tilt + purr + (spr.flip >= 0 ? -me.dir * 360 * (1 - Math.pow(1 - spr.flip, 3)) : 0);
    tf(g['p-b'], `translateY(${bob.toFixed(2)}px) rotate(${rot.toFixed(2)}deg) scale(${(1 - sq * .55).toFixed(3)},${(1 + sq).toFixed(3)})`);
    const lift = clamp(me.y / 260, 0, 1);
    tf(shadow, `translateX(-50%) scale(${(1 - lift * .55).toFixed(3)})`); shadow.style.opacity = (1 - lift * .7).toFixed(3);

    // ---- particles: hearts while petted, z's while asleep
    if (petting && (heartT -= dt) <= 0) { heartT = .16; particle('heart', '♥', rnd(-S * .35, S * .35), rnd(-6, 6)); }
    if (me.mode === 'sleep' && !reduce && (zT -= dt) <= 0) { zT = 1.2; particle('z', 'z', S * .28, 0); }

    // ---- place it: the root stands on the ground (with the shadow); the figure and its bubble rise from
    // there, and the bubble is nudged sideways to stay inside the window
    tf(root, `translate3d(${(me.x - S / 2).toFixed(1)}px,${(floorY() - S * (112 / 120)).toFixed(1)}px,0)`);
    tf(body, `translateY(${(-me.y).toFixed(1)}px)`);
    root.classList.toggle('up', me.y > 2 || me.mode === 'drag');
    if (bubble.classList.contains('show')) {
      if (t > talkUntil) bubble.classList.remove('show');
      const bw = bubble.offsetWidth, left = me.x - bw / 2, off = clamp(left, 8, W - bw - 8) - left;
      bubble.style.setProperty('--bx', off.toFixed(1) + 'px');
      bubble.style.setProperty('--by', (-me.y).toFixed(1) + 'px');
    }
  }
  function frame(now) {
    raf = 0;
    if (document.hidden) return;
    const dt = Math.min(.05, (now - (lastT || now)) / 1000 || 1 / 60); lastT = now;
    update(dt, now);
    if (me.mode !== 'away') kick();
  }
  function kick() { if (!raf) { lastT = 0; raf = requestAnimationFrame(frame); } }

  face('open', 'smile');
  g['p-stars'].style.display = 'none';
  // stays out of sight until enter() brings it in (it would otherwise sit at the top-left corner)
  root.classList.add('gone');
  if (hidden) tab.classList.add('show');

  return {
    // pop up from below the window edge (after the intro); greets once per visit
    enter(from) {
      if (hidden) return;
      enter(from);
      let greeted = false;
      try { greeted = sessionStorage.getItem('mzl-pal-hi') === '1'; sessionStorage.setItem('mzl-pal-hi', '1'); } catch (e) { /* no storage */ }
      setTimeout(() => say(greeted ? 'back' : 'hi'), 650);
    },
    say: (key) => say(key, { ambient: true }),   // true when shown
    get el() { return root; },
    get hidden() { return hidden; }
  };
}
