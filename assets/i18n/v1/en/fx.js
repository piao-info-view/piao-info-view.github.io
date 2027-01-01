/* 木智利 v3 — field shader, scramble, magnetic, tilt, terminal, scrolly. No dependencies. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const SMALL = innerWidth < 760;

  /* ---------- WebGL dither field ---------- */
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision mediump float;
uniform vec2 R;uniform float T;uniform vec2 M;uniform float I;uniform float CS;uniform vec2 C;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.02+vec2(1.7,9.2);a*=.5;}return v;}
float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
void main(){
  vec2 cell=floor(gl_FragCoord.xy/CS);vec2 cc=(cell+.5)*CS;vec2 q=(cc-.5*R)/R.y;
  vec2 mm=(M-.5*R)/R.y;float d=length(q-mm);
  vec2 w=q*1.5;w+=.45*vec2(fbm(w+vec2(0.,T*.05)),fbm(w+vec2(5.2,1.3)-T*.04));
  float f=fbm(w*1.3+vec2(T*.025,-T*.01));
  f=smoothstep(.28,.82,f);
  float rip=exp(-d*d*5.)*(.55+.45*sin(d*34.-T*2.6));
  f+=.55*rip*I;
  f*=smoothstep(1.25,.05,length((q-C)*vec2(.8,1.)));
  f=clamp(f*I,0.,1.);
  float on=step(b4(cell),f*f*1.35);
  vec2 lp=fract(gl_FragCoord.xy/CS)-.5;float dt=smoothstep(.40,.22,length(lp));
  vec3 a1=vec3(.62,.24,.05),a2=vec3(1.,.55,.18),a3=vec3(1.,.86,.66);
  vec3 col=mix(a1,a2,smoothstep(.2,.6,f));col=mix(col,a3,smoothstep(.72,1.,f));
  float lum=on*dt;
  vec3 bg=vec3(.039,.039,.043)+vec3(.05,.025,.01)*f;
  gl_FragColor=vec4(mix(bg,col,lum*.92),1.);
}`;
  function field(cv) {
    let gl;
    try { gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); } catch (e) {}
    if (!gl) { cv.classList.add('nogl'); return; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.classList.add('nogl'); return; }
    gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = k => gl.getUniformLocation(pr, k);
    const uR = U('R'), uT = U('T'), uM = U('M'), uI = U('I'), uCS = U('CS'), uC = U('C');
    const inten = +(cv.dataset.int || 1), cx = +(cv.dataset.cx || .45), cy = +(cv.dataset.cy || 0);
    const dpr = Math.min(devicePixelRatio || 1, SMALL ? 1.5 : 1.25);
    let W = 0, H = 0, vis = false, raf = 0, t0 = performance.now(), mx = -9999, my = -9999, tx = -9999, ty = -9999, last = 0;
    function size() { const r = cv.getBoundingClientRect(); W = Math.max(1, Math.round(r.width * dpr)); H = Math.max(1, Math.round(r.height * dpr)); cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
    function frame(now) {
      raf = 0; if (!vis) return;
      if (now - last > 30) {
        last = now;
        mx += (tx - mx) * .08; my += (ty - my) * .08;
        gl.uniform2f(uR, W, H); gl.uniform1f(uT, RM ? 12 : (now - t0) / 1000); gl.uniform2f(uM, mx, my);
        gl.uniform1f(uI, inten); gl.uniform1f(uCS, Math.round((SMALL ? 6 : 7) * dpr)); gl.uniform2f(uC, cx, cy);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        cv.classList.add('live');
      }
      if (!RM) raf = requestAnimationFrame(frame);
    }
    const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
    new ResizeObserver(() => { size(); go(); }).observe(cv);
    new IntersectionObserver(es => { vis = es[0].isIntersecting && !document.hidden; if (vis) go(); }, { rootMargin: '80px' }).observe(cv);
    document.addEventListener('visibilitychange', () => { if (document.hidden) vis = false; else { vis = true; go(); } });
    const host = cv.parentElement;
    if (FINE) host.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); tx = (e.clientX - r.left) * dpr; ty = (r.bottom - e.clientY) * dpr; if (mx < -999) { mx = tx; my = ty; } if (RM) go(); }, { passive: true });
    else { tx = W * .7; ty = H * .5; }
  }
  const startFields = () => {}; // the dithered dot field is retired (paper theme)
  if ('requestIdleCallback' in window) requestIdleCallback(startFields, { timeout: 600 }); else setTimeout(startFields, 120);

  /* ---------- text scramble / decode ---------- */
  const GL = '░▒▓█<>/\\|=+*#%01ABCDEFXYZ';
  function scramble(el) {
    if (el.dataset.sc) return; el.dataset.sc = 1; if (RM) return;
    const tn = []; const walk = n => n.childNodes.forEach(c => c.nodeType === 3 ? tn.push(c) : walk(c)); walk(el);
    const spans = [];
    tn.forEach(n => { const f = document.createDocumentFragment(); for (const ch of n.textContent) { if (/\s/.test(ch)) { f.appendChild(document.createTextNode(ch)); continue; } const s = document.createElement('span'); s.className = 'ch g'; s.textContent = ch; s.dataset.g = GL[(Math.random() * GL.length) | 0]; f.appendChild(s); spans.push(s); } n.replaceWith(f); });
    const N = spans.length, dur = Math.min(1500, 520 + N * 30), t0 = performance.now(); let fr = 0;
    const tick = now => {
      const k = Math.min(1, (now - t0) / dur); fr++;
      spans.forEach((s, i) => { const th = i / N * .8; if (k >= th + .2) { if (s.classList.contains('g')) s.classList.remove('g'); } else if (k >= th && fr % 2 === 0) s.dataset.g = GL[(Math.random() * GL.length) | 0]; s.classList.toggle('w', k < th); });
      if (k < 1) requestAnimationFrame(tick); else spans.forEach(s => s.className = 'ch');
    };
    requestAnimationFrame(tick);
  }
  const sio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { scramble(e.target); sio.unobserve(e.target); } }), { threshold: .3 });
  // headings are no longer scrambled; they rise in with CSS (paper theme)

  /* ---------- magnetic buttons ---------- */
  if (FINE && !RM) $$('.mag').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; b.style.transform = `translate(${x * .22}px,${y * .3}px)`; });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });

  /* ---------- tilt + light ---------- */
  if (FINE) $$('[data-tilt]').forEach(c => {
    const amt = +(c.dataset.tilt || 6); let raf = 0, ex = 0, ey = 0;
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); ex = (e.clientX - r.left) / r.width; ey = (e.clientY - r.top) / r.height; if (!raf) raf = requestAnimationFrame(() => { raf = 0; c.style.setProperty('--lx', (ex * 100).toFixed(1) + '%'); c.style.setProperty('--ly', (ey * 100).toFixed(1) + '%'); if (!RM) c.style.setProperty('--rx', ((.5 - ey) * amt).toFixed(2) + 'deg'), c.style.setProperty('--ry', ((ex - .5) * amt).toFixed(2) + 'deg'); c.classList.add('lit'); }); }, { passive: true });
    c.addEventListener('pointerleave', () => { c.classList.remove('lit'); c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });

  /* ---------- terminal typing ---------- */
  $$('[data-term]').forEach(box => {
    const lines = JSON.parse(box.dataset.term); const body = $('.term-body', box); let started = false;
    const run = async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      for (;;) {
        body.innerHTML = '';
        for (const [kind, txt, extra] of lines) {
          const row = document.createElement('div'); row.className = 'tl ' + kind; body.appendChild(row);
          if (kind === 'cmd') {
            row.innerHTML = "<span class=\"ps\">~/MUZHILI $</span> <span class=\"tx\"></span><i class=\"caret\"></i>"; const tx = $('.tx', row);
            for (const ch of txt) { tx.textContent += ch; await sleep(RM ? 0 : 38 + Math.random() * 40); }
            await sleep(RM ? 0 : 260); $('.caret', row).remove();
          } else if (kind === 'prog') {
            row.innerHTML = `<span class="tx">${txt}</span><span class="bar"><i></i></span><span class="pc">0%</span>`; const i = $('i', row), pc = $('.pc', row);
            for (let k = 0; k <= 20; k++) { i.style.width = k * 5 + '%'; pc.textContent = k * 5 + '%'; await sleep(RM ? 0 : 28); }
            pc.textContent = extra || 'ok';
          } else { row.innerHTML = txt; await sleep(RM ? 0 : 180); }
          body.scrollTop = body.scrollHeight;
        }
        if (RM) return; await sleep(4200);
      }
    };
    new IntersectionObserver(es => { if (es[0].isIntersecting && !started) { started = true; run(); } }, { threshold: .2 }).observe(box);
  });

  /* ---------- tick numbers ---------- */
  const tio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; tio.unobserve(e.target); const el = e.target, t = +el.dataset.tick; if (RM) { el.textContent = t; return; }
    const t0 = performance.now(); const st = now => { const k = Math.min(1, (now - t0) / 1400); const v = Math.round(t * (1 - Math.pow(1 - k, 4))); el.textContent = String(v).padStart(String(t).length, '0'); if (k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st);
  }), { threshold: .5 });
  $$('[data-tick]').forEach(el => tio.observe(el));

  /* ---------- scrollytelling ---------- */
  const story = $('.story');
  if (story) {
    const vis = $('.story-vis', story), blocks = $$('.story-step', story);
    const so = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const i = e.target.dataset.i; vis.dataset.stage = i; blocks.forEach(b => b.classList.toggle('on', b === e.target)); } }), { rootMargin: '-45% 0px -45% 0px' });
    blocks.forEach(b => so.observe(b));
  }

  /* ---------- demo: copy ---------- */
  $$('.demo-copy').forEach(b => b.addEventListener('click', () => {
    const t = b.dataset.copy; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).catch(() => {});
    b.classList.add('ok'); const s = $('span', b); const o = s.textContent; s.textContent = "Copied"; setTimeout(() => { b.classList.remove('ok'); s.textContent = o; }, 1500);
  }));

  /* ---------- header state ---------- */
  const tb = $('.topbar'); const hs = () => tb && tb.classList.toggle('stuck', scrollY > 8); addEventListener('scroll', hs, { passive: true }); hs();
})();

/* water surface under the pointer, the same one as on the homepage */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) import('/assets/lusion/fx.js?v=lx43').then(m => m.autoRipple()).catch(() => {});
