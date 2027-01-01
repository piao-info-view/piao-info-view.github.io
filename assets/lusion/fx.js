// Page-wide water: the pointer moves through a thin, clear sheet of water lying on the page. A small GPU
// height field solves the wave equation, so strokes leave a real wake (crests that spread, cross and die
// away) and a click drops a ring. Only the light on the surface is drawn: thin bright crests, soft cool
// shade in the troughs and a trace of colour where the slope bends light. There is no pigment and no body colour.
// Plain WebGL, no dependencies, so the tutorial pages can load it too (see autoRipple below).

const VERT = 'attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
const HEAD = 'precision highp float; precision highp sampler2D; varying vec2 vUv;\n';

// one fixed step of the wave equation: r = height, g = vertical speed. The 9-point Laplacian keeps rings
// round on the coarse grid; uShift moves the surface with the page as it scrolls
const STEP = HEAD + `uniform sampler2D uS; uniform vec2 uTexel, uShift; uniform float uC, uKeepV, uKeepH;
void main(){
  vec2 p = vUv - uShift, e = uTexel;
  vec2 s = texture2D(uS, p).xy;
  float a = texture2D(uS, p + vec2(e.x, 0.)).x + texture2D(uS, p - vec2(e.x, 0.)).x + texture2D(uS, p + vec2(0., e.y)).x + texture2D(uS, p - vec2(0., e.y)).x;
  float d = texture2D(uS, p + e).x + texture2D(uS, p - e).x + texture2D(uS, p + vec2(e.x, -e.y)).x + texture2D(uS, p + vec2(-e.x, e.y)).x;
  float v = (s.y + uC * (4. * a + d - 20. * s.x) / 6.) * uKeepV;
  float h = (s.x + v) * uKeepH;
  gl_FragColor = vec4(clamp(h, -4., 4.), clamp(v, -4., 4.), 0., 1.);
}`;

// push the surface down along the segment A-B (a dot when A == B), with a raised lip around it so that no
// water is added or lost
const PUSH = HEAD + `uniform sampler2D uS; uniform vec2 uA, uB; uniform float uR, uAsp, uV;
void main(){
  vec2 p = vUv, a = uA, b = uB; p.x *= uAsp; a.x *= uAsp; b.x *= uAsp;
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0., 1.);
  vec2 d = pa - ba * h;
  float q = dot(d, d) / (uR * uR);
  vec4 s = texture2D(uS, vUv);
  s.y -= uV * (1. - 1.5 * q) * exp(-q);
  gl_FragColor = s;
}`;

// slope (xy) and curvature (z) of the surface
const SLOPE = HEAD + `uniform sampler2D uS; uniform vec2 uTexel;
void main(){
  vec2 e = uTexel;
  float L = texture2D(uS, vUv - vec2(e.x, 0.)).x, R = texture2D(uS, vUv + vec2(e.x, 0.)).x;
  float B = texture2D(uS, vUv - vec2(0., e.y)).x, T = texture2D(uS, vUv + vec2(0., e.y)).x, C = texture2D(uS, vUv).x;
  gl_FragColor = vec4(R - L, T - B, L + R + B + T - 4. * C, 1.);
}`;

// the light on clear water. Light comes from the top left: slopes facing it glint, slopes facing away
// shade, and crests gather light like a lens. White never covers more than uHi of a pixel and shade never takes
// more than uLo, which keeps the text under the water readable.
const SHOW = HEAD + `uniform sampler2D uN; uniform vec2 uTexel; uniform float uHi, uLo;
// smooth (cubic B-spline) sampling in four taps: no grid shows in the thin lines
vec3 smp(vec2 uv){
  vec2 p = uv / uTexel - .5, i = floor(p), f = p - i;
  vec2 f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6.;
  vec2 w3 = f3 / 6., w2 = 1. - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 a = (i - .5 + w1 / g0) * uTexel, b = (i + 1.5 + w3 / g1) * uTexel;
  return (texture2D(uN, a).xyz * g0.x + texture2D(uN, vec2(b.x, a.y)).xyz * g1.x) * g0.y
       + (texture2D(uN, vec2(a.x, b.y)).xyz * g0.x + texture2D(uN, b).xyz * g1.x) * g1.y;
}
float lightAt(vec3 n){ return dot(n.xy, vec2(.62, -.78)) * 2.6 - n.z * 2.1; }
void main(){
  vec3 n = smp(vUv);
  float s = length(n.xy);
  if (s + abs(n.z) < .002) { gl_FragColor = vec4(0.); return; }
  // light bends a little more for blue than for red: read the surface slightly apart along the slope
  vec2 o = n.xy / (s + .02) * uTexel * .55;
  vec3 l = vec3(lightAt(smp(vUv + o)), lightAt(n), lightAt(smp(vUv - o)));
  vec3 up = max(l, 0.), dn = max(-l, 0.);
  float glint = up.g * up.g / (up.g * up.g + .09);
  glint = glint * .55 + .45 * smoothstep(.42, 1.1, up.g);
  vec3 shade = dn / (dn + .3) * vec3(1., .8, .62);
  vec3 f = 1. - shade * uLo;
  float m = min(min(f.r, f.g), f.b), w = glint * uHi;
  // page * f, then white over it by w (premultiplied)
  gl_FragColor = vec4((f - m) * (1. - w) + w, 1. - m * (1. - w));
}`;

export function createInk(canvas, { mobile = false, gain = 1 } = {}) {
  const ctxOpts = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false };
  let gl = canvas.getContext('webgl2', ctxOpts), type, ifmt;
  if (gl && gl.getExtension('EXT_color_buffer_float')) { type = gl.HALF_FLOAT; ifmt = gl.RGBA16F; }
  else {
    gl = canvas.getContext('webgl', ctxOpts);
    const hf = gl && gl.getExtension('OES_texture_half_float');
    if (!hf || !gl.getExtension('OES_texture_half_float_linear')) throw new Error('no float textures');
    type = hf.HALF_FLOAT_OES; ifmt = gl.RGBA;
  }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  function program(fs) {
    const sh = (k, src) => { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  }
  const P = { step: program(STEP), push: program(PUSH), slope: program(SLOPE), show: program(SHOW) };

  function target(w, h) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, gl.RGBA, type, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('float target not renderable');
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fb, w, h };
  }
  const pair = (w, h) => { const t = [target(w, h), target(w, h)]; return { get r() { return t[0]; }, get w() { return t[1]; }, swap() { t.reverse(); }, all: t }; };
  let sea, slope, all = [];
  const free = () => all.forEach(t => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); });

  // one full-screen pass: bind the named input textures, set uniforms, draw into dst (or the canvas)
  function pass(prog, dst, tex, set) {
    gl.useProgram(prog.p);
    let unit = 0;
    for (const k in tex) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex[k].tex); gl.uniform1i(prog.u[k], unit++); }
    set && set(prog.u);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
    gl.viewport(0, 0, dst ? dst.w : canvas.width, dst ? dst.h : canvas.height);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // one cell is about 4 CSS px and a step is 1/120 s, so waves travel at the same calm pace on every
  // screen and at every refresh rate
  const CELL = mobile ? 5 : 4, HZ = 120, C2 = .2, MAXSTEP = 5, REST = 3.2;
  let W = 1, H = 1;
  function resize() {
    // a hidden or not-yet-laid-out window reports 0×0: start at a minimal size and grow on the next resize
    const cw = document.documentElement.clientWidth || innerWidth, ch = document.documentElement.clientHeight || innerHeight;
    if (cw > 0 && ch > 0) { W = cw; H = ch; } else if (all.length) return;
    const q = mobile ? .75 : Math.min(1, (devicePixelRatio || 1) * .75);
    canvas.width = Math.round(W * q); canvas.height = Math.round(H * q);
    free();
    const w = Math.max(32, Math.round(W / CELL)), h = Math.max(32, Math.round(H / CELL));
    sea = pair(w, h); slope = target(w, h);
    all = [...sea.all, slope];
  }
  resize();
  const clearAll = () => all.forEach(t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); });

  const queue = [], later = [];
  let idle = 99, clock = 0, shift = 0, acc = 0;
  const pt = (x, y) => [x / W, 1 - y / H];
  const push = (a, b, r, v) => queue.push({ a, b, r: r / H, v: v * gain });

  return {
    resize() { resize(); idle = 99; queue.length = later.length = 0; canvas.style.visibility = 'hidden'; },
    warm() { push(pt(W / 2, H / 2), pt(W / 2, H / 2), 12, 0); this.render(1 / 60); },
    // the pointer's path this frame: it parts the water, deeper when the hand moves fast
    move(x, y, dx, dy, dt) {
      const len = Math.hypot(dx, dy), sp = len / Math.max(dt, 1e-3);
      if (sp < 6 || len < .5) return;
      const k = Math.min(1, sp / 2200);
      push(pt(x - dx, y - dy), pt(x, y), mobile ? 15 : 13, Math.min(1, len / 16) * (.1 + .12 * k));
    },
    // a click: a drop falls in, and a smaller one follows as the water springs back
    burst(x, y) {
      const p = pt(x, y);
      push(p, p, 17, .85);
      later.push({ t: clock + .17, s: { a: p, b: p, r: 12 / H, v: .4 * gain } });
    },
    // a light touch at a point (strength 0..1)
    drip(x, y, s = .35) { const p = pt(x, y); push(p, p, 13, s * .9); },
    // the page scrolled by dy CSS px: the surface moves with the page under it
    scroll(dy) { if (idle <= REST) shift += dy / H; },
    get active() { return idle <= REST || later.length > 0; },
    render(dt) {
      dt = Math.min(dt, 1 / 24);
      clock += dt;
      for (let i = later.length - 1; i >= 0; i--) if (later[i].t <= clock) { queue.push(later[i].s); later.splice(i, 1); }
      idle = queue.length || later.length ? 0 : idle + dt;
      const on = idle <= REST;
      if (canvas.style.visibility !== (on ? '' : 'hidden')) canvas.style.visibility = on ? '' : 'hidden';
      if (!on) { if (idle - dt <= REST) clearAll(); shift = 0; acc = 0; return; } // calm again: stop touching the GPU
      gl.disable(gl.BLEND);
      const e = [1 / slope.w, 1 / slope.h];
      for (const s of queue) {
        pass(P.push, sea.w, { uS: sea.r }, u => {
          gl.uniform2f(u.uA, s.a[0], s.a[1]); gl.uniform2f(u.uB, s.b[0], s.b[1]);
          gl.uniform1f(u.uR, s.r); gl.uniform1f(u.uV, s.v); gl.uniform1f(u.uAsp, W / H);
        });
        sea.swap();
      }
      queue.length = 0;
      acc = Math.min(acc + dt * HZ, MAXSTEP);
      let n = Math.floor(acc); acc -= n;
      if (shift && !n) { n = 1; acc = 0; }
      // the last moments fade out fully, so the water never vanishes in one frame
      const calm = idle > REST - 1 ? .955 : .9935;
      for (let i = 0; i < n; i++) {
        const sh = i ? 0 : shift;
        pass(P.step, sea.w, { uS: sea.r }, u => {
          gl.uniform2f(u.uTexel, ...e); gl.uniform2f(u.uShift, 0, sh);
          gl.uniform1f(u.uC, C2); gl.uniform1f(u.uKeepV, .988); gl.uniform1f(u.uKeepH, calm);
        });
        sea.swap();
      }
      shift = 0;
      pass(P.slope, slope, { uS: sea.r }, u => gl.uniform2f(u.uTexel, ...e));
      pass(P.show, null, { uN: slope }, u => { gl.uniform2f(u.uTexel, ...e); gl.uniform1f(u.uHi, .16); gl.uniform1f(u.uLo, .18); });
    }
  };
}

// Self-running version for pages without the homepage engine: wires the pointer, runs its own
// frame loop only while the ink moves, and keeps out of the way of reduced-motion readers.
export function autoRipple() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.getElementById('mzl-water')) return;
  const cv = document.createElement('canvas');
  cv.id = 'mzl-water'; cv.setAttribute('aria-hidden', 'true');
  // over the page as clear water; its light and shade are capped (see SHOW), so text stays readable
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:40;pointer-events:none';
  document.body.appendChild(cv);
  const mobile = matchMedia('(pointer: coarse)').matches;
  let fx;
  try { fx = createInk(cv, { mobile }); } catch (err) { cv.remove(); return; }
  let px = null, py = null, raf = 0, last = 0, mx = 0, my = 0, moved = false, sy = scrollY;
  const off = new AbortController(), on = { passive: true, signal: off.signal };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  // one way out for every failure: stop the loop, drop the listeners, take the canvas away
  const stop = () => { cancelAnimationFrame(raf); raf = 0; off.abort(); cv.remove(); };
  const safe = f => { try { f(); } catch (err) { stop(); } };
  const kick = () => { if (!raf && !document.hidden && !off.signal.aborted) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  function loop(now) {
    const dt = Math.max(1 / 240, (now - last) / 1000); last = now; raf = 0;
    if (moved && px !== null) fx.move(mx, my, mx - px, my - py, dt);
    px = mx; py = my; moved = false;
    safe(() => fx.render(dt));
    if (!off.signal.aborted && fx.active) raf = requestAnimationFrame(loop);
  }
  const lift = () => { px = null; moved = false; };   // the next stroke starts where the pointer comes back
  addEventListener('pointermove', e => {
    if (px === null) { px = e.clientX; py = e.clientY; }
    mx = e.clientX; my = e.clientY; moved = true; kick();
  }, on);
  addEventListener('pointerdown', e => { mx = px = e.clientX; my = py = e.clientY; fx.burst(mx, my); kick(); }, on);
  document.documentElement.addEventListener('pointerleave', lift, on);
  addEventListener('pointercancel', lift, on);
  addEventListener('scroll', () => { fx.scroll(scrollY - sy); sy = scrollY; }, on);
  addEventListener('resize', () => { safe(() => fx.resize()); kick(); }, on);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; lift(); safe(() => fx.resize()); } }, on);
  calm.addEventListener('change', () => { if (calm.matches) stop(); }, on);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); }, { signal: off.signal });
}
