// WebGL stage: water-refracted composite of a physics hero scene and a real-time astronaut scene.
import * as THREE from 'three';

const V3 = THREE.Vector3;
const FS_VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;
const NOISE = /* glsl */`
float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * noise(p); p *= 2.03; a *= .5; } return s; }`;

export function createGL(canvas, { mobile, reduce, tier = 'mid' }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
  // a software rasteriser (no GPU) gets the light tier whatever the device reports
  {
    const ctx = renderer.getContext(), dbg = ctx.getExtension('WEBGL_debug_renderer_info');
    const name = dbg ? String(ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    if (/swiftshader|llvmpipe|software|basic render/i.test(name)) tier = 'low';
    // integrated GPUs measured below 60 fps with shadows + dispersion at desktop sizes: cap them at mid
    else if (tier === 'high' && /intel|uhd|iris|mali|adreno|powervr/i.test(name)) tier = 'mid';
  }
  // effect tiers: high = shadows + transmissive glass with dispersion, mid = ceramic / brushed metal /
  // one-pass glass with rim and bounce light, low = the original light materials (no extra render passes)
  const HIGH = tier === 'high', LOW = tier === 'low';
  if (HIGH) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
  const DPR_MAX = Math.min(devicePixelRatio || 1, 1.5), BUDGET = mobile ? 1.1e6 : 2.0e6;
  let quality = 1, dpr = 1;
  const pickDpr = () => { dpr = Math.max(.55, Math.min(DPR_MAX, Math.sqrt(BUDGET / (W * H))) * quality); };
  renderer.toneMapping = THREE.NoToneMapping;
  const BG = new THREE.Color('#eef0f6');
  // the canvas is laid out at the page's client width (a desktop scrollbar is not part of it), so size to that
  const vpW = () => document.documentElement.clientWidth || innerWidth, vpH = () => document.documentElement.clientHeight || innerHeight;
  let W = vpW() || 1280, H = vpH() || 720;

  // ---------- fullscreen helpers ----------
  const fsGeo = new THREE.BufferGeometry();
  fsGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const fsMesh = new THREE.Mesh(fsGeo); fsMesh.frustumCulled = false;
  const fsScene = new THREE.Scene(); fsScene.add(fsMesh);
  const fsCam = new THREE.Camera();
  const fsMat = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
  const pass = (mat, target) => { fsMesh.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); };

  const rtOpts = { type: THREE.HalfFloatType, samples: 2 };
  const rtA = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  const rtB = new THREE.WebGLRenderTarget(1, 1, { ...rtOpts, samples: HIGH ? 4 : 2 });
  const rtC = new THREE.WebGLRenderTarget(1, 1, { ...rtOpts, samples: HIGH ? 4 : 2 }); // astronaut + glass that leave the screen

  // ---------- water surface (height-field waves: drop → step → slope) ----------
  // the composite reads the surface slope from vel[0] and refracts the scenes through it
  const CELL = mobile ? 6 : 5;   // CSS px per simulation cell, the same as the page-wide water layer
  const simOpts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  const mk = () => new THREE.WebGLRenderTarget(1, 1, simOpts);
  const wave = [mk(), mk()], vel = [mk()];
  const texel = new THREE.Vector2();
  const waveStep = fsMat(/* glsl */`uniform sampler2D uW; uniform vec2 uTexel; varying vec2 vUv;
    void main(){ vec4 c = texture2D(uW, vUv);
      float avg = (texture2D(uW, vUv - vec2(uTexel.x, 0.)).r + texture2D(uW, vUv + vec2(uTexel.x, 0.)).r
                 + texture2D(uW, vUv - vec2(0., uTexel.y)).r + texture2D(uW, vUv + vec2(0., uTexel.y)).r) * .25;
      c.g += (avg - c.r) * 1.6; c.g *= .985; c.r += c.g; c.r *= .998; gl_FragColor = c; }`,
    { uW: { value: null }, uTexel: { value: texel } });
  const splat = fsMat(/* glsl */`uniform sampler2D uW; uniform vec2 uA, uB; uniform float uR, uS, uAsp; varying vec2 vUv;
    void main(){ vec4 c = texture2D(uW, vUv); vec2 p = vUv, a = uA, b = uB; p.x *= uAsp; a.x *= uAsp; b.x *= uAsp;
      vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0., 1.);
      float d = max(0., 1. - length(pa - ba * h) / uR); c.r += (.5 - .5 * cos(d * 3.14159265)) * uS; gl_FragColor = c; }`,
    { uW: { value: null }, uA: { value: new THREE.Vector2() }, uB: { value: new THREE.Vector2() }, uR: { value: .02 }, uS: { value: 0 }, uAsp: { value: 1 } });
  const slope = fsMat(/* glsl */`uniform sampler2D uW; uniform vec2 uTexel; varying vec2 vUv;
    void main(){ vec2 g = vec2(texture2D(uW, vUv + vec2(uTexel.x, 0.)).r - texture2D(uW, vUv - vec2(uTexel.x, 0.)).r,
                               texture2D(uW, vUv + vec2(0., uTexel.y)).r - texture2D(uW, vUv - vec2(0., uTexel.y)).r);
      gl_FragColor = vec4(g * 300., 0., 1.); }`,
    { uW: { value: null }, uTexel: { value: texel } });
  const splats = [];
  const swap = a => { const t = a[0]; a[0] = a[1]; a[1] = t; };
  let waveAcc = 0, wakeGap = 0;
  function stepFluid(dt) {
    while (splats.length) {
      const s = splats.shift();
      splat.uniforms.uW.value = wave[0].texture; splat.uniforms.uA.value.set(s.ax, s.ay); splat.uniforms.uB.value.set(s.bx, s.by);
      splat.uniforms.uR.value = s.r; splat.uniforms.uS.value = s.s; pass(splat, wave[1]); swap(wave);
    }
    waveAcc = Math.min(waveAcc + dt, 3 / 60);
    while (waveAcc >= 1 / 60) { waveAcc -= 1 / 60; waveStep.uniforms.uW.value = wave[0].texture; pass(waveStep, wave[1]); swap(wave); }
    slope.uniforms.uW.value = wave[0].texture; pass(slope, vel[0]);
  }

  // ---------- composite ----------
  const composite = fsMat(/* glsl */`
    uniform sampler2D tA, tB, tC, tVel; uniform vec4 uRect; uniform float uRad, uMix, uTime, uDist, uPop, uBend, uFlash, uBz; uniform vec2 uRes; varying vec2 vUv;
    float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 v = texture2D(tVel, vUv).xy * uDist; float l = length(v);
      v *= min(1., .07 / max(l, 1e-5)); l = length(v);
      vec2 uv = vUv - v;
      vec2 px = uv * uRes;
      // the screen bows like a flexible sheet while it changes size
      vec2 lp = (px - uRect.xy) / uRect.zw;
      float bow = uBend * (1. - pow(clamp(2. * lp.x - 1., -1., 1.), 2.));
      vec2 wp = vec2(px.x, uRect.y + ((lp.y - .5) / (1. + bow) + .5) * uRect.w);
      float d = sdBox(wp - (uRect.xy + uRect.zw * .5), uRect.zw * .5, uRad);
      float m = uMix * (1. - smoothstep(-1., 1., d));
      vec2 ca = v * .35, uvB = wp / uRes;
      vec3 a = vec3(texture2D(tA, uv + ca).r, texture2D(tA, uv).g, texture2D(tA, uv - ca).b);
      vec3 c = a;
      if (m > 0.) { vec3 b = vec3(texture2D(tB, uvB + ca).r, texture2D(tB, uvB).g, texture2D(tB, uvB - ca).b); c = mix(a, aces(b * 1.15), m); }
      // monitor bezel drawn here (not in the DOM) so the astronaut can pass in front of it
      if (uBz > 0.) { float bz = uMix * (1. - smoothstep(uBz - 1., uBz + 1., d)) * smoothstep(-1., 1., d); c = mix(c, mix(vec3(.74, .77, .83), vec3(.86, .88, .92), smoothstep(0., uBz, d)), bz); }
      c += vec3(1., .93, .85) * uFlash * uMix * exp(-abs(d) * .05);
      if (uPop > 0.) {
        // the escaping astronaut casts a soft shadow on the page (key light is up and to the left)
        vec2 so = vec2(-.05, .1); float sh = 0.;
        for (int i = 0; i < 8; i++){ float an = float(i) * .785 + .4; sh += texture2D(tC, uv + so + vec2(cos(an) * uRes.y / uRes.x, sin(an)) * .04).a; }
        sh = clamp(sh * .125, 0., 1.); c *= 1. - sh * .34 * (1. - m) * smoothstep(.0, 20., d);
        vec4 q = texture2D(tC, uv); float qa = clamp(q.a, 0., 1.);
        // drawn over the screen as well, so the body has no seam where it crosses the bezel
        c = mix(c, aces(q.rgb / max(q.a, 1e-3) * 1.15), qa * uPop);
      }
      c = srgb(clamp(c, 0., 1.));
      c += (h21(gl_FragCoord.xy + fract(uTime) * 91.7) - .5) * .016;
      gl_FragColor = vec4(c, 1.);
    }`, {
    tA: { value: rtA.texture }, tB: { value: rtB.texture }, tVel: { value: null }, uRect: { value: new THREE.Vector4() }, uRad: { value: 0 },
    uMix: { value: 0 }, uTime: { value: 0 }, uDist: { value: .00022 }, uRes: { value: new THREE.Vector2() },
    tC: { value: null }, uPop: { value: 0 }, uBend: { value: 0 }, uFlash: { value: 0 }, uBz: { value: 0 }
  });

  const pmrem = new THREE.PMREMGenerator(renderer);

  // =====================================================================
  // SCENE A — light studio, glossy physics bodies + cyan ribbon
  // =====================================================================
  const sceneA = new THREE.Scene();
  const camA = new THREE.PerspectiveCamera(30, W / H, .1, 100); camA.position.z = 14;
  const VISH = 2 * 14 * Math.tan(THREE.MathUtils.degToRad(15));
  {
    const env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, .52, .58), side: THREE.BackSide })));
    const panel = (w, h, p, k, col = 0xffffff) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.copy(p); m.lookAt(0, 0, 0); env.add(m);
    };
    panel(9, 3, new V3(0, 7, 3), 5); panel(3, 7, new V3(-7, 1, 4), 3); panel(3, 7, new V3(7, 2, -3), 2.4, '#d7ecff'); panel(7, 2, new V3(0, -6, 5), 1.2, '#ffe0c8');
    sceneA.environment = pmrem.fromScene(env, .03).texture;
  }
  // key from the upper left, a cool rim from behind that draws the contours, a faint warm bounce from below
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(-3, 5, 6); sceneA.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xdff4ff, LOW ? 0 : 1.15); rim.position.set(5, 3.5, -7); sceneA.add(rim, rim.target);
  const bounce = new THREE.DirectionalLight(0xffd9c2, LOW ? 0 : .28); bounce.position.set(1, -6, 3); sceneA.add(bounce, bounce.target);
  sceneA.add(new THREE.AmbientLight(0xe8ecff, .25));
  if (HIGH) {
    // soft contact shadows between the bodies; the shadow camera follows the cluster (see render)
    key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.bias = -.0004; key.shadow.normalBias = .03;
    Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: .5, far: 24 });
  }

  // materials: matte ceramic bodies, lacquered orange, brushed dark metal, and (mid/high) thick glass
  // with real transmission; the low tier keeps the original single-pass materials
  const M = LOW ? {
    white: new THREE.MeshPhysicalMaterial({ color: '#f3f4f8', roughness: .32, clearcoat: .7, clearcoatRoughness: .2 }),
    pearl: new THREE.MeshPhysicalMaterial({ color: '#fbfbff', roughness: .14, metalness: .25, clearcoat: 1 }),
    orange: new THREE.MeshPhysicalMaterial({ color: '#f58a4e', roughness: .24, clearcoat: 1, clearcoatRoughness: .08 }),
    black: new THREE.MeshPhysicalMaterial({ color: '#121318', roughness: .16, metalness: .2, clearcoat: 1 }),
    cyan: new THREE.MeshPhysicalMaterial({ color: '#8fd9d3', roughness: .22, clearcoat: 1 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .04, clearcoat: 1, transparent: true, opacity: .4, envMapIntensity: 1.8, depthWrite: false })
  } : {
    white: new THREE.MeshPhysicalMaterial({ color: '#f1f2f5', roughness: .52, clearcoat: .3, clearcoatRoughness: .42, sheen: .35, sheenRoughness: .8, sheenColor: new THREE.Color('#ffffff') }),
    pearl: new THREE.MeshPhysicalMaterial({ color: '#fbfbff', roughness: .14, metalness: .25, clearcoat: 1 }),
    orange: new THREE.MeshPhysicalMaterial({ color: '#f58a4e', roughness: .3, clearcoat: .85, clearcoatRoughness: .1 }),
    black: new THREE.MeshPhysicalMaterial({ color: '#1b1d23', metalness: .85, roughness: .34, anisotropy: .75, clearcoat: .45, clearcoatRoughness: .22 }),
    cyan: new THREE.MeshPhysicalMaterial({ color: '#8fd9d3', roughness: .4, clearcoat: .6, clearcoatRoughness: .3, sheen: .2, sheenColor: new THREE.Color('#e6fffb') }),
    // real transmission re-renders the scene every frame, so it is high-tier only; mid uses a one-pass
    // glass with a faint thin-film sheen
    glass: HIGH
      ? new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .05, transmission: 1, thickness: 1.1, ior: 1.5, dispersion: .4,
          attenuationColor: new THREE.Color('#e3f6f3'), attenuationDistance: 2.4, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.5, specularIntensity: 1 })
      : new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .04, clearcoat: 1, transparent: true, opacity: .36, envMapIntensity: 1.9, depthWrite: false,
          iridescence: .35, iridescenceIOR: 1.3 })
  };
  const sphere = new THREE.SphereGeometry(1, 48, 32);
  const torus = new THREE.TorusGeometry(.62, .26, 32, 80);
  const capsule = new THREE.CapsuleGeometry(.36, .7, 12, 32);
  const crossArm = new THREE.CapsuleGeometry(.2, .95, 10, 24);
  const defs = mobile
    ? [[.95, 'white'], [.72, 'orange'], [.6, 'black'], [.5, 'glass'], [.44, 'pearl'], [.4, 'cyan'], [0, 'cross:white'], [0, 'cross:orange'], [.6, 'torus'], [.3, 'orange']]
    : [[1.05, 'white'], [.82, 'orange'], [.66, 'black'], [.58, 'glass'], [.52, 'pearl'], [.46, 'cyan'], [.42, 'white'], [.38, 'orange'], [.35, 'black'],
       [.32, 'white'], [.3, 'glass'], [.27, 'white'], [.62, 'torus'], [.56, 'capsule'], [.24, 'orange'], [.5, 'white'],
       [0, 'cross:white'], [0, 'cross:orange'], [0, 'cross:cyan'], [0, 'cross:black']];
  const bodies = defs.map(([r, kind], i) => {
    let mesh;
    if (kind === 'torus') { mesh = new THREE.Mesh(torus, M.orange); r = .88; }
    else if (kind.startsWith('cross')) {
      mesh = new THREE.Group(); const m = M[kind.split(':')[1]];
      for (const rot of [[0, 0, 0], [Math.PI / 2, 0, 0], [0, 0, Math.PI / 2]]) { const c = new THREE.Mesh(crossArm, m); c.rotation.set(...rot); mesh.add(c); }
      r = .74;
    }
    else if (kind === 'capsule') { mesh = new THREE.Mesh(capsule, M.black); r = .72; }
    else { mesh = new THREE.Mesh(sphere, M[kind]); mesh.scale.setScalar(r); }
    // glass transmits the shadow light instead of blocking it
    if (HIGH) mesh.traverse(o => { if (o.isMesh) { o.castShadow = o.material !== M.glass; o.receiveShadow = true; } });
    sceneA.add(mesh);
    // act 1: the parts start scattered and converge into the cluster as the page opens
    const a = i * 2.4, rad = reduce ? .6 + i * .18 : 2.8 + i * .32;
    return { mesh, r, base: mesh.scale.x, p: new V3(Math.cos(a) * rad, Math.sin(a) * rad, (i % 3 - 1) * .6), v: new V3(), av: new V3((i % 5) * .1, .2, 0), delay: i * .06 };
  });
  const cluster = new V3(), par = new THREE.Vector2();
  const KEY_OFF = new V3(-3, 5, 6), RIM_OFF = new V3(5, 3.5, -7), BOUNCE_OFF = new V3(1, -6, 3);
  const mouseW = new V3(99, 99, 0), mouseV = new V3();
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new V3(0, 0, 1), 0), tmp = new V3();

  // ribbon
  const ribbonMat = new THREE.ShaderMaterial({
    uniforms: { uProg: { value: 0 }, uCol: { value: new THREE.Color('#93ddd6') } },
    vertexShader: /* glsl */`varying vec2 vUv; varying vec3 vN, vV;
      void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`varying vec2 vUv; varying vec3 vN, vV; uniform float uProg; uniform vec3 uCol;
      void main(){ if (vUv.x > uProg) discard; vec3 n = normalize(vN), v = normalize(vV);
        float dif = dot(n, normalize(vec3(-.3, .6, .8))) * .5 + .5; float fr = pow(1. - abs(dot(n, v)), 2.);
        gl_FragColor = vec4(uCol * (.62 + .5 * dif) + vec3(.55, 1., 1.) * fr * .3, 1.); }`
  });
  let ribbon = null;
  let layout = { heroH: H, reelTop: H, reelH: H * 3 };
  function buildRibbon() {
    if (ribbon) { ribbon.geometry.dispose(); sceneA.remove(ribbon); }
    const visW = VISH * W / H, ppw = VISH / H, heroH = layout.heroH || H, reelTop = layout.reelTop || H;
    const P = mobile
      ? [[-.7, -.04 * H, 0], [-.2, .07 * H, 1], [.35, .15 * H, -1], [.12, .28 * H, 2], [-.3, .2 * H, -1], [.2, .05 * H, 0], [.75, .2 * H, 0], [.75, heroH * .9, 0], [.6, reelTop + .08 * H, 0], [.2, reelTop + .3 * H, 2], [-.7, reelTop + .5 * H, 0]]
      : [[-.35, -.08 * H, 0], [-.05, .02 * H, 1], [.22, .06 * H, 2], [.44, .14 * H, -1.6], [.38, .4 * H, 2.4], [.14, .44 * H, .6], [.06, .24 * H, -2.2], [.3, .09 * H, 1],
         [.56, .3 * H, -1], [.6, heroH * .92, 1], [.27, reelTop + .14 * H, 0], [.17, reelTop + .42 * H, 1.6], [.36, reelTop + .62 * H, .5], [.62, reelTop + .52 * H, -1], [.78, reelTop + .36 * H, 0]];
    const pts = P.map(([x, y, z]) => new V3(x * visW, -(y - H / 2) * ppw, z));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    ribbon = new THREE.Mesh(new THREE.TubeGeometry(curve, 900, mobile ? .07 : .1, 12, false), ribbonMat);
    sceneA.add(ribbon);
  }

  // =====================================================================
  // SCENE B — space, Earth, sun glare, procedural astronaut
  // =====================================================================
  const sceneB = new THREE.Scene();
  const SPACE = new THREE.Color(0, 0, 0); sceneB.background = SPACE;
  const camB = new THREE.PerspectiveCamera(34, 1.4, .1, 200);
  const SUN = new V3(.25, .62, .5).normalize();
  {
    const env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: { uSun: { value: SUN } },
      vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */`varying vec3 vP; uniform vec3 uSun; void main(){ vec3 d = normalize(vP); vec3 c = vec3(.002, .003, .008);
        c = mix(c, vec3(.03, .14, .42), smoothstep(-.02, -.35, d.y));
        c += vec3(.25, .55, 1.) * exp(-abs(d.y + .04) * 22.) * .9;
        float s = max(dot(d, normalize(vec3(.05, .55, -.8))), 0.); c += vec3(1., .95, .85) * (pow(s, 600.) * 60. + pow(s, 12.) * .25);
        float k = max(dot(d, uSun), 0.); c += vec3(1., .97, .92) * pow(k, 80.) * 6.;
        gl_FragColor = vec4(c, 1.); }`
    })));
    sceneB.environment = pmrem.fromScene(env, .01).texture;
  }
  sceneB.add(new THREE.HemisphereLight(0x0b0d18, 0x2c62b8, 1.1));
  const keyB = new THREE.DirectionalLight(0xfff3e6, 2.6); keyB.position.set(-2, 3, 5); sceneB.add(keyB);
  const rimB = new THREE.DirectionalLight(0xdfe9ff, 3.2); rimB.position.set(1.2, 3, -4); sceneB.add(rimB);
  sceneB.children.forEach(o => o.isLight && o.layers.enable(1));
  const camC = new THREE.PerspectiveCamera(); camC.layers.set(1);

  // wormhole tunnel the astronaut travels through
  const tunnelMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: { uT: { value: 0 }, uK: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vZ = w.z; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`varying vec2 vUv; varying float vZ; uniform float uT, uK;
      void main(){
        float v = vZ, u = vUv.x * 6.2831;
        float rings = pow(.5 + .5 * sin(v * 1.6 + uT * 7.), 22.);
        float streak = pow(.5 + .5 * sin(u * 12. + sin(v * .2 + uT) * 2.), 34.) * (.5 + .5 * sin(v * .5 - uT * 10.));
        vec3 col = mix(vec3(1., .42, .12), vec3(.12, .9, .88), .5 + .5 * sin(u * 2. + uT * .7));
        col = col * (rings * 2.6 + streak * 2.) + mix(vec3(.4, .3, 1.), vec3(.1, .6, .7), .5 + .5 * sin(v * .05)) * .1;
        col += vec3(1., .9, .8) * pow(1. - smoothstep(-70., -12., vZ), 3.) * 1.4;
        gl_FragColor = vec4(col, uK);
      }`
  });
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 84, 72, 1, true), tunnelMat);
  tunnel.rotation.x = Math.PI / 2; tunnel.position.z = -34; tunnel.visible = false; sceneB.add(tunnel);

  // glass of the screen, shattered when the astronaut breaks out
  const SH = mobile ? 70 : 150;
  const shardGeo = new THREE.BufferGeometry();
  shardGeo.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.4, 0, .55, -.3, 0, -.05, .55, 0], 3)); shardGeo.computeVertexNormals();
  const shardMat = new THREE.MeshPhysicalMaterial({ color: '#e9f8ff', metalness: .15, roughness: .04, clearcoat: 1, transparent: true, opacity: .6, side: THREE.DoubleSide, envMapIntensity: 2.6 });
  const shards = new THREE.InstancedMesh(shardGeo, shardMat, SH); shards.layers.enable(1); shards.visible = false; shards.frustumCulled = false; sceneB.add(shards);
  const shardData = Array.from({ length: SH }, () => ({ u: Math.random() * 2 - 1, v: Math.random() * 2 - 1, s: .06 + Math.random() * .3,
    ax: new V3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(), sp: .6 + Math.random() * 1.5, r0: Math.random() * 6.28 }));
  const dummy = new THREE.Object3D();

  // stars
  {
    const N = mobile ? 1400 : 2600, pos = new Float32Array(N * 3), sz = new Float32Array(N), ph = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = 70, s = Math.sqrt(1 - u * u);
      pos.set([Math.cos(a) * s * r, u * r * .8 + 10, -Math.abs(Math.sin(a) * s * r) - 10], i * 3);
      sz[i] = Math.pow(Math.random(), 6) * 3 + .6; ph[i] = Math.random() * 6.28;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.BufferAttribute(sz, 1)); g.setAttribute('aP', new THREE.BufferAttribute(ph, 1));
    var starMat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uPx: { value: dpr } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aS, aP; uniform float uT, uPx; varying float vA; void main(){ vA = .55 + .45 * sin(uT * 1.7 + aP * 7.); gl_PointSize = aS * uPx * 1.6; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .97, .92) * vA * smoothstep(.5, 0., d) * 1.4, 1.); }`
    });
    sceneB.add(new THREE.Points(g, starMat));
  }

  // earth
  const earth = new THREE.Mesh(new THREE.SphereGeometry(11.5, 128, 96), new THREE.ShaderMaterial({
    uniforms: { uSun: { value: SUN }, uT: { value: 0 } },
    vertexShader: `varying vec3 vO, vN, vV; void main(){ vO = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: NOISE + /* glsl */`
      varying vec3 vO, vN, vV; uniform vec3 uSun; uniform float uT;
      void main(){
        vec3 p = normalize(vO), N = normalize(vN), V = normalize(vV);
        float n = fbm(p * 2.4 + 3.1); float land = smoothstep(.53, .57, n);
        vec3 ocean = mix(vec3(.002, .02, .09), vec3(.006, .07, .24), fbm(p * 7.));
        vec3 ground = mix(vec3(.05, .1, .035), vec3(.3, .23, .12), fbm(p * 9. + 1.));
        vec3 c = mix(ocean, ground, land);
        c = mix(c, vec3(.9), smoothstep(.8, .92, abs(p.y)));
        float cl = smoothstep(.56, .82, fbm(p * 4.3 + vec3(uT * .012, 0., uT * .006)));
        c = mix(c, vec3(.85, .88, .92), cl * .78);
        float dif = max(dot(N, uSun), 0.);
        float spec = pow(max(dot(reflect(-uSun, N), V), 0.), 60.) * (1. - land) * (1. - cl);
        float fr = pow(1. - max(dot(N, V), 0.), 7.);
        vec3 col = c * (dif * 1.05 + .01) + vec3(1., .9, .75) * spec * .8 + vec3(.2, .5, 1.) * fr * (.25 + dif) * 1.3;
        gl_FragColor = vec4(col, 1.);
      }`
  }));
  const earthTilt = new THREE.Group(); earthTilt.position.set(0, -12.9, -4.5); earthTilt.rotation.set(1.15, 0, .35);
  earthTilt.add(earth); sceneB.add(earthTilt);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(11.5 * 1.035, 96, 64), new THREE.ShaderMaterial({
    uniforms: { uSun: { value: SUN } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
    vertexShader: `varying vec3 vN, vV; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vN, vV; uniform vec3 uSun; void main(){ float r = dot(-vN, vV); float g = pow(smoothstep(0., .35, r), 1.5) * smoothstep(.55, .1, r); float l = .35 + max(dot(-vN, uSun), 0.); gl_FragColor = vec4(vec3(.3, .6, 1.) * g * l * 2.2, 1.); }`
  }));
  atmo.position.copy(earthTilt.position); sceneB.add(atmo);

  // sun glare sprite
  const glare = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
    let g = x.createRadialGradient(256, 256, 0, 256, 256, 256);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.06, 'rgba(255,250,240,.9)'); g.addColorStop(.2, 'rgba(255,230,200,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    x.globalCompositeOperation = 'lighter';
    for (const [w, h, a] of [[512, 6, .7], [8, 300, .35], [360, 2, .5]]) {
      g = x.createRadialGradient(256, 256, 0, 256, 256, Math.max(w, h) / 2); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(256 - w / 2, 256 - h / 2, w, h);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    s.material.color.setScalar(3); s.position.set(.3, 2.7, -16); s.scale.setScalar(10); sceneB.add(s); return s;
  })();

  // ---- astronaut ----
  const astro = new THREE.Group();
  const spin = new THREE.Group(); astro.add(spin);
  sceneB.add(astro);
  const mat = {
    suit: new THREE.MeshStandardMaterial({ color: '#f2f0eb', roughness: .66, envMapIntensity: .7 }),
    soft: new THREE.MeshStandardMaterial({ color: '#dcdad5', roughness: .8, envMapIntensity: .6 }),
    dark: new THREE.MeshStandardMaterial({ color: '#2a2c33', roughness: .45, metalness: .3 }),
    metal: new THREE.MeshStandardMaterial({ color: '#b8bcc6', roughness: .25, metalness: 1 }),
    visor: new THREE.MeshPhysicalMaterial({ color: '#2a1e08', metalness: 1, roughness: .04, clearcoat: 1, envMapIntensity: 2.2, iridescence: LOW ? 0 : .6, iridescenceIOR: 1.7, iridescenceThicknessRange: [160, 520] }),
    acc: new THREE.MeshStandardMaterial({ color: '#ff8a3d', roughness: .4, emissive: '#ff6a1a', emissiveIntensity: .35 }),
    cy: new THREE.MeshStandardMaterial({ color: '#a6e4de', emissive: '#5cc8c0', emissiveIntensity: .45 })
  };
  if (!LOW) {
    const N = 256, hgt = new Float32Array(N * N), rnd = new Float32Array(64 * 64).map(() => Math.random());
    const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), at = (a, b) => rnd[((b & 63) << 6) | (a & 63)];
      return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const weave = Math.sin(x * Math.PI / 2) * Math.sin(y * Math.PI / 2) * .12;
      const crease = Math.pow(Math.abs(Math.sin((y / N * 6 + vn(x / 32, y / 32) * 1.6) * Math.PI)), 8) * .5;
      hgt[y * N + x] = weave - crease + vn(x / 8, y / 8) * .25;
    }
    const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), img = x.createImageData(N, N);
    const h = (a, b) => hgt[((b + N) % N) * N + ((a + N) % N)];
    for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) {
      const nx = (h(xx - 1, y) - h(xx + 1, y)) * 2.2, ny = (h(xx, y - 1) - h(xx, y + 1)) * 2.2, l = Math.hypot(nx, ny, 1);
      const i = (y * N + xx) * 4; img.data[i] = (nx / l * .5 + .5) * 255; img.data[i + 1] = (ny / l * .5 + .5) * 255; img.data[i + 2] = (1 / l * .5 + .5) * 255; img.data[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.anisotropy = 4;
    for (const m of [mat.suit, mat.soft]) { m.normalMap = t; m.normalScale.set(.22, .22); }
  }
  const mesh = (geo, m, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const capsuleG = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 24);
  const torso = new THREE.Group(); spin.add(torso);
  mesh(capsuleG(.36, .46), mat.suit, torso).scale.set(1, 1, .8);
  mesh(new THREE.TorusGeometry(.32, .05, 12, 40), mat.soft, torso, 0, -.36, 0).rotation.x = Math.PI / 2;
  const chest = mesh(new THREE.BoxGeometry(.4, .24, .1), mat.dark, torso, 0, .08, .27);
  [[-.12, mat.acc], [-.04, mat.cy], [.04, mat.metal], [.12, mat.acc]].forEach(([x, m]) => mesh(new THREE.CylinderGeometry(.022, .022, .03, 16), m, chest, x, .04, .05).rotation.x = Math.PI / 2);
  mesh(new THREE.BoxGeometry(.26, .04, .02), mat.cy, chest, 0, -.06, .05);
  {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#ff8a3d'; x.beginPath(); x.roundRect(0, 0, 128, 128, 32); x.fill();
    x.strokeStyle = '#120a04'; x.lineWidth = 11; x.lineCap = 'round';
    x.beginPath(); x.moveTo(29, 51); x.lineTo(99, 51); x.moveTo(64, 26); x.lineTo(64, 102); x.moveTo(64, 54); x.lineTo(34, 91); x.moveTo(64, 54); x.lineTo(94, 91); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const patch = mesh(new THREE.PlaneGeometry(.12, .12), new THREE.MeshStandardMaterial({ map: t, roughness: .5 }), torso, .25, .26, .2);
    patch.rotation.y = .55;
  }
  const pack = mesh(new THREE.BoxGeometry(.62, .76, .3), mat.suit, torso, 0, .06, -.38);
  mesh(new THREE.BoxGeometry(.5, .12, .02), mat.dark, pack, 0, .22, -.16);
  const nozzles = [-.18, .18].map(x => { const n = mesh(new THREE.CylinderGeometry(.05, .075, .1, 16), mat.metal, pack, x, -.42, -.04); return n; });
  [-.33, .33].forEach(x => mesh(new THREE.CylinderGeometry(.05, .05, .6, 12), mat.soft, pack, x, 0, 0));

  const head = new THREE.Group(); head.position.y = .62; torso.add(head);
  mesh(new THREE.SphereGeometry(.34, 48, 32), mat.suit, head);
  const visor = mesh(new THREE.SphereGeometry(.315, 48, 32, Math.PI / 2 - 1.05, 2.1, .62, 1.3), mat.visor, head, 0, -.01, .045);
  visor.scale.set(1, 1, 1.04);
  {
    // gasket: a tube traced along the visor's edge, so the glass sits in a frame instead of ending in a cut
    const r = .322, p0 = Math.PI / 2 - 1.05, p1 = p0 + 2.1, t0 = .62, t1 = .62 + 1.3, pts = [];
    const at = (ph, th) => new V3(-r * Math.cos(ph) * Math.sin(th), r * Math.cos(th) - .01, r * Math.sin(ph) * Math.sin(th) * 1.04 + .045);
    for (let i = 0; i < 24; i++) pts.push(at(p0 + (p1 - p0) * i / 24, t0));
    for (let i = 0; i < 12; i++) pts.push(at(p1, t0 + (t1 - t0) * i / 12));
    for (let i = 0; i < 24; i++) pts.push(at(p1 - (p1 - p0) * i / 24, t1));
    for (let i = 0; i < 12; i++) pts.push(at(p0, t1 - (t1 - t0) * i / 12));
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'centripetal'), 180, .017, 8, true), mat.metal, head);
  }
  // helmet lamps: two small lights above the visor that pulse, and flare when the thrusters fire
  const lampTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,214,170,.55)'); g.addColorStop(1, 'rgba(255,160,90,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const lamps = [-1, 1].map(s => {
    const d = new V3(s * .42, .62, .66).normalize().multiplyScalar(.335);
    mesh(new THREE.SphereGeometry(.026, 16, 12), new THREE.MeshStandardMaterial({ color: '#fff4e6', emissive: '#ffd2a0', emissiveIntensity: 2 }), head, d.x, d.y, d.z);
    const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    g.position.copy(d).multiplyScalar(1.06); g.scale.setScalar(.16); head.add(g); return g;
  });
  mesh(new THREE.TorusGeometry(.225, .045, 12, 40), mat.metal, head, 0, -.28, 0).rotation.x = Math.PI / 2;
  [-1, 1].forEach(s => { mesh(new THREE.BoxGeometry(.06, .09, .12), mat.dark, head, s * .32, .08, .05); mesh(new THREE.CircleGeometry(.025, 16), mat.cy, head, s * .353, .08, .08).rotation.y = s * Math.PI / 2; });
  const limbs = {};
  [-1, 1].forEach(s => {
    const sh = new THREE.Group(); sh.position.set(s * .44, .24, 0); torso.add(sh);
    mesh(new THREE.SphereGeometry(.16, 24, 16), mat.suit, sh);
    mesh(capsuleG(.115, .26), mat.suit, sh, 0, -.2, 0);
    const el = new THREE.Group(); el.position.y = -.42; sh.add(el);
    mesh(new THREE.SphereGeometry(.11, 20, 14), mat.soft, el);
    mesh(capsuleG(.105, .24), mat.suit, el, 0, -.18, 0);
    mesh(new THREE.TorusGeometry(.1, .028, 10, 30), mat.dark, el, 0, -.36, 0).rotation.x = Math.PI / 2;
    const hand = new THREE.Group(); hand.position.y = -.46; el.add(hand);
    mesh(new THREE.SphereGeometry(.105, 20, 14), mat.soft, hand).scale.set(1, 1.2, .8);
    mesh(capsuleG(.035, .06), mat.soft, hand, s * -.08, .02, .03).rotation.z = s * .6;
    const hip = new THREE.Group(); hip.position.set(s * .17, -.44, 0); torso.add(hip);
    mesh(capsuleG(.145, .32), mat.suit, hip, 0, -.24, 0);
    const kn = new THREE.Group(); kn.position.y = -.5; hip.add(kn);
    mesh(new THREE.SphereGeometry(.14, 20, 14), mat.soft, kn);
    mesh(capsuleG(.125, .3), mat.suit, kn, 0, -.22, 0);
    const boot = mesh(new THREE.BoxGeometry(.24, .16, .34), mat.soft, kn, 0, -.48, .05);
    mesh(new THREE.BoxGeometry(.25, .04, .35), mat.dark, boot, 0, -.08, 0);
    limbs[s] = { sh, el, hip, kn, hand };
  });
  const astroMeshes = []; astro.traverse(o => { o.layers.enable(1); if (o.isMesh) astroMeshes.push(o); });
  astro.position.set(0, -.25, 0);

  // thruster particles
  const PN = 500, pPos = new Float32Array(PN * 3), pVel = new Float32Array(PN * 3), pLife = new Float32Array(PN);
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('aL', new THREE.BufferAttribute(pLife, 1));
  const pMat = new THREE.ShaderMaterial({
    uniforms: { uPx: { value: dpr * H } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aL; uniform float uPx; varying float vL; void main(){ vL = aL; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = aL > 0. ? mix(.01, .09, aL) * uPx / -mv.z : 0.; gl_Position = projectionMatrix * mv; }`,
    // brand colours along the jet: white-hot core, orange body, a mint tail as the particles cool
    fragmentShader: `varying float vL; void main(){ float d = length(gl_PointCoord - .5);
      vec3 c = mix(vec3(.42, .86, .8), mix(vec3(1., .46, .16), vec3(1., .95, .88), smoothstep(.7, 1., vL)), smoothstep(.12, .5, vL));
      gl_FragColor = vec4(c * smoothstep(.5, 0., d) * vL * 2.4, 1.); }`
  });
  const parts = new THREE.Points(pGeo, pMat); parts.frustumCulled = false; parts.layers.enable(1); sceneB.add(parts);
  // a brief warm light from the backpack while the thrusters fire (always in the scene, so no recompile)
  const jetLight = new THREE.PointLight(0xff9a5c, 0, 3.2, 1.6); jetLight.position.set(0, -.5, -.35); pack.add(jetLight);
  const curLight = new THREE.PointLight(0xfff1e2, 0, 5, 2); curLight.layers.enable(1); sceneB.add(curLight);
  const shock = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 96), new THREE.MeshBasicMaterial({ color: '#ffb27a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  shock.layers.enable(1); shock.visible = false; sceneB.add(shock); let shockT = 9;
  const dustMat = (() => {
    const N = mobile ? 50 : 120, pos = new Float32Array(N * 3), ph = new Float32Array(N);
    for (let i = 0; i < N; i++) { pos.set([(Math.random() - .5) * 6, (Math.random() - .5) * 4, Math.random() * 5], i * 3); ph[i] = Math.random() * 6.28; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aP', new THREE.BufferAttribute(ph, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uZ: { value: 0 }, uT: { value: 0 }, uPx: { value: 1 }, uK: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aP; uniform float uZ, uT, uPx, uK; varying float vA;
        void main(){ vec3 p = position; p.z = mod(p.z + uZ, 5.) - 1.2; p.x += sin(uT * .3 + aP) * .15; p.y += cos(uT * .23 + aP * 1.3) * .12;
          vec4 mv = modelViewMatrix * vec4(p, 1.); float z = -mv.z;
          vA = smoothstep(.3, 1.4, z) * (1. - smoothstep(4., 6., z)) * (.25 + .75 * uK);
          gl_PointSize = uPx * (1.5 + 30. * (1. + uK) / max(z, .3)); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .9, .8) * smoothstep(.5, .15, d) * vA * .15, 1.); }`
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; sceneB.add(pts); return m;
  })();

  // ---- the orbit. Act 2: a mint ring (the colour of the hero's light band) circles the astronaut.
  // Act 3: the camera pulls back, the ring turns to face the viewer and its nodes become the tutorial
  // categories (one node per category, labelled in the page by app.js from the real catalog)
  const orbit = new THREE.Group(); orbit.position.set(0, -.25, 0); orbit.visible = false; sceneB.add(orbit);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#93ddd6', transparent: true, opacity: 0, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .007, 6, 256), ringMat); orbit.add(ring);
  const nodeGeo = new THREE.SphereGeometry(1, 24, 16);
  const nodeMats = ['#f58a4e', '#8fd9d3', '#f1f2f5', '#1b1d23'].map((c, i) => new THREE.MeshStandardMaterial({ color: c, roughness: i === 3 ? .3 : .45, metalness: i === 3 ? .8 : 0 }));
  let nodes = [];
  const nodeOut = [], nodeV = new V3();
  function setCategories(n) {
    nodes.forEach(m => orbit.remove(m));
    nodes = Array.from({ length: Math.max(1, n) }, (_, i) => { const m = new THREE.Mesh(nodeGeo, nodeMats[i % nodeMats.length]); orbit.add(m); return m; });
    nodeOut.length = 0; nodes.forEach(() => nodeOut.push({ x: 0, y: 0 }));
  }
  setCategories(6);
  let pHead = 0;
  const nozW = new V3(), dirW = new V3(), q = new THREE.Quaternion();
  function emit(n, power) {
    for (const nz of nozzles) {
      nz.getWorldPosition(nozW); nz.getWorldQuaternion(q);
      for (let i = 0; i < n; i++) {
        const k = pHead++ % PN;
        dirW.set((Math.random() - .5) * .5, -1, -.4 - Math.random() * .4).applyQuaternion(q).normalize().multiplyScalar(power * (1.2 + Math.random() * 2));
        pPos.set([nozW.x, nozW.y, nozW.z], k * 3); pVel.set([dirW.x, dirW.y, dirW.z], k * 3); pLife[k] = 1;
      }
    }
  }

  // astronaut interaction state
  const A = { rotX: 0, rotY: 0, vX: 0, vY: 0, dragging: false, look: new THREE.Vector2(), lookT: new THREE.Vector2(), hover: false, wave: 0,
    boostV: new V3(), boostP: new V3(), thrust: 0, inside: false, lean: 0 };

  // ---------- sizing ----------
  function resize() {
    // a hidden tab can report a 0×0 viewport; keep the last good size instead of producing NaN geometry
    if (vpW() > 0 && vpH() > 0) { W = vpW(); H = vpH(); }
    applySize();
    buildRibbon();
  }
  // resolution-only changes (adaptive quality) resize buffers but never rebuild geometry
  function applySize() {
    pickDpr(); renderer.setPixelRatio(dpr); starMat.uniforms.uPx.value = dpr;
    renderer.setSize(W, H, false);
    const w = Math.floor(W * dpr), h = Math.floor(H * dpr);
    rtA.setSize(w, h); rtB.setSize(w, h); rtC.setSize(w, h);
    const sw = Math.max(16, Math.round(W / CELL)), sh = Math.max(16, Math.round(H / CELL));
    if (wave[0].width !== sw || wave[0].height !== sh) [...wave, ...vel].forEach(r => r.setSize(sw, sh));
    texel.set(1 / sw, 1 / sh);
    splat.uniforms.uAsp.value = W / H;
    composite.uniforms.uRes.value.set(w, h); composite.uniforms.tC.value = rtC.texture;
    camA.aspect = W / H; camA.updateProjectionMatrix();
    pMat.uniforms.uPx.value = dpr * H;
  }

  // ---------- per-frame ----------
  let t = 0, intro = 0, lastHover = 0, act3 = 0;
  const lastRect = { w: 0, h: 0 };
  let qAcc = 0, qN = 0, qHold = 2;
  function adapt(dt) {
    qAcc += dt; qN++; qHold -= dt;
    if (qAcc < 1.2) return;
    const avg = qAcc / qN; qAcc = 0; qN = 0;
    if (qHold > 0) return;
    // step down quickly, step up slowly, so the resolution does not oscillate
    if (avg > 1 / 52 && quality > .5) { quality = Math.max(.5, quality * .85); qHold = 3; applySize(); }
    else if (avg < 1 / 58 && quality < 1) { quality = Math.min(1, quality * 1.1); qHold = 10; applySize(); }
  }
  function render(dt, s) {
    t += dt;
    adapt(dt);
    if (s.started) intro = Math.min(1, intro + dt / 2.4);
    const ppw = VISH / H, visW = VISH * W / H;

    // water input: small drops dotted along the pointer's path (same spacing as the page-wide water layer)
    const sp = Math.hypot(s.dmx, s.dmy) / Math.max(dt, 1e-3);
    if (s.mouseMoved && !reduce && sp > 8) {
      const st = -(.14 + .26 * Math.min(1, sp / 2200)), len = Math.hypot(s.dmx, s.dmy), STRIDE = mobile ? 56 : 44;
      let d = STRIDE - wakeGap;
      for (; d <= len; d += STRIDE) {
        const f = 1 - d / len, px = s.mx - s.dmx * f, py = s.my - s.dmy * f;
        splats.push({ ax: px / W, ay: 1 - py / H, bx: px / W, by: 1 - py / H, r: (mobile ? 18 : 14) / H, s: st });
      }
      wakeGap = len - (d - STRIDE);
    } else wakeGap = 0;
    stepFluid(Math.min(dt, 1 / 20));

    // ----- scene A
    if (s.renderA) {
      // damped parallax: the camera eases toward the pointer, so near bodies shift more than the ribbon behind
      const ptx = reduce || !s.hasMouse ? 0 : (s.mx / W - .5) * .45, pty = reduce || !s.hasMouse ? 0 : (s.my / H - .5) * -.3;
      par.x += (ptx - par.x) * (1 - Math.exp(-dt * 3)); par.y += (pty - par.y) * (1 - Math.exp(-dt * 3));
      camA.position.set(par.x, -s.scrollY * ppw + par.y, 14);
      camA.lookAt(par.x * .45, -s.scrollY * ppw + par.y * .45, 0);
      ribbonMat.uniforms.uProg.value = reduce ? 1 : Math.max(ease(intro) * .34, clamp((s.scrollY + H * .6) / (layout.reelTop + H * .9), 0, 1));
      // the cluster lives in the empty stage cell next to the copy, scaled to fit it, so it never sits on text
      const sp = layout.space;
      let fit = mobile ? .52 : 1;
      if (sp && sp.w > 0) {
        cluster.set((sp.cx / W - .5) * visW, -(sp.cy - H / 2) * ppw, 0);
        fit = clamp(Math.min(sp.w * .5, sp.h * .62) * ppw / (mobile ? 2.2 : 2.9), .28, 1);
      } else cluster.set(mobile ? visW * .12 : -visW * .06, mobile ? VISH * .3 : VISH * .14, 0);
      // lights (and the shadow frustum) travel with the cluster, so light and shadow stay consistent as it moves
      key.position.copy(cluster).add(KEY_OFF); key.target.position.copy(cluster);
      rim.position.copy(cluster).add(RIM_OFF); rim.target.position.copy(cluster);
      bounce.position.copy(cluster).add(BOUNCE_OFF); bounce.target.position.copy(cluster);
      // mouse → world
      ndc.set(s.mx / W * 2 - 1, -(s.my / H) * 2 + 1);
      ray.setFromCamera(ndc, camA);
      if (s.hasMouse && ray.ray.intersectPlane(plane, tmp)) { mouseV.copy(tmp).sub(mouseW).divideScalar(Math.max(dt, 1e-3)); mouseW.copy(tmp); }
      const sc = fit, mR = .6 + fit * .4;
      const step = Math.min(dt, 1 / 30);
      for (const b of bodies) {
        const k = clamp((intro * 2.4 - b.delay) / 1, 0, 1), e = ease(k);
        b.mesh.scale.setScalar(b.base * sc * e);
        const R = b.r * sc;
        tmp.copy(cluster).sub(b.p); b.v.addScaledVector(tmp, step * 2.2);
        b.v.z += -b.p.z * step * 3;
        b.v.y += Math.sin(t * .7 + b.delay * 20) * step * .3;
        tmp.copy(b.p).sub(mouseW); tmp.z *= .4; const d = tmp.length();
        if (d < R + mR && d > 1e-4) { tmp.divideScalar(d); b.v.addScaledVector(tmp, (R + mR - d) * 40 * step); b.v.addScaledVector(mouseV, step * .9); }
        b.v.multiplyScalar(Math.exp(-step * 2.6));
      }
      for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i], b = bodies[j], ra = a.r * sc, rb = b.r * sc;
        tmp.copy(b.p).sub(a.p); const d = tmp.length(), min = ra + rb;
        if (d < min && d > 1e-4) {
          tmp.divideScalar(d); const o = (min - d) * .5;
          a.p.addScaledVector(tmp, -o); b.p.addScaledVector(tmp, o);
          const rv = tmp.dot(dirW.copy(b.v).sub(a.v));
          if (rv < 0) { a.v.addScaledVector(tmp, rv * .5); b.v.addScaledVector(tmp, -rv * .5); }
        }
      }
      for (const b of bodies) {
        b.p.addScaledVector(b.v, step);
        b.mesh.position.copy(b.p);
        b.mesh.rotation.x += (b.v.y * .6 + b.av.x) * step; b.mesh.rotation.y += (b.v.x * .6 + b.av.y) * step;
      }
      renderer.setClearColor(BG, 1);
      renderer.setRenderTarget(rtA); renderer.render(sceneA, camA);
    }

    // ----- scene B
    const R = s.rect;
    if (s.renderB && R.w > 2 && R.h > 2) {
      const asp = R.w / R.h;
      if (Math.abs(asp - camB.aspect) > 1e-3) { camB.aspect = asp; camB.updateProjectionMatrix(); }
      const P = s.reelP;
      const appr = ss(.22, .4, P) * (1 - ss(.46, .56, P));   // astronaut drifts up to the lens
      const tun = ss(.44, .58, P) * (1 - ss(.6, .7, P));     // dive through the wormhole, then back out to open space
      const a2 = ss(.1, .2, P) * (1 - ss(.26, .32, P));      // act 2: the orbit circles the astronaut (before the statement)
      const a3 = ss(.6, .7, P) * (1 - ss(.77, .83, P));      // act 3: the camera opens onto the category map
      const brk = ss(.8, .97, P);                            // break out of the monitor
      const sb = clamp((brk - .28) / .72, 0, 1), pop = brk > .22;
      const dist = 4.5 * Math.max(1, 1.05 / asp) * (1 + .75 * a3);
      const lx = A.inside ? A.look.x : 0, ly = A.inside ? A.look.y : 0;
      // authored camera beats: a slow arc around the astronaut in chapter 1, a low hero angle as it drifts to
      // the lens, a lift over the category map in chapter 3, and a short lens breath when the thrusters fire
      const arc = reduce ? 0 : Math.sin(ss(.04, .34, P) * Math.PI) * .34 * (1 - tun);
      const cy = .15 + ly * .12 - appr * .2 + a3 * .32;
      camB.position.set(Math.sin(arc) * dist + lx * .25, cy, Math.cos(arc) * dist);
      camB.lookAt(0, -.12 + appr * .1 - a3 * .06, 0);
      const fov = 34 - appr * 2.5 + A.thrust * 2.2;
      if (Math.abs(camB.fov - fov) > .01) { camB.fov = fov; camB.updateProjectionMatrix(); }
      // rim-light beat: brighter edge on the approach, cooler teal over the map, a flare with every boost
      rimB.intensity = 3.2 + appr * 2.4 + a3 * 1.2 + A.thrust * 2.5;
      rimB.color.setRGB(.87 - a3 * .35, .91 - a3 * .02, 1 - a3 * .08);
      keyB.intensity = 2.6 - tun * 1.1 + appr * .5;
      if (A.thrust > .2 && !reduce) { camB.position.x += (Math.random() - .5) * .025 * A.thrust; camB.position.y += (Math.random() - .5) * .025 * A.thrust; }
      earth.rotation.y = t * .02 + P * .5;
      const space = tun < .985; earth.visible = atmo.visible = glare.visible = space;
      earthTilt.position.y = atmo.position.y = -12.9 - tun * 14;
      tunnel.visible = tun > .005; tunnelMat.uniforms.uK.value = tun; tunnelMat.uniforms.uT.value += dt * (1 + tun * 2.5);
      starMat.uniforms.uT.value = t;
      glare.material.rotation = Math.sin(t * .2) * .05;
      glare.scale.setScalar(10 + Math.sin(t * 1.3) * .3 + A.thrust * 2);
      glare.material.opacity = 1 - ss(.1, .6, tun);
      curLight.position.set(lx * 2.4, .1 + ly * 1.7, 2.3);
      curLight.intensity += ((A.inside ? 3.2 : 0) - curLight.intensity) * (1 - Math.exp(-dt * 4));
      lamps.forEach((g, i) => { const k = .75 + .25 * Math.sin(t * 2.2 + i * 1.7) + A.thrust * 1.2; g.material.opacity = Math.min(1, k); g.scale.setScalar(.12 + .06 * k); });
      dustMat.uniforms.uZ.value += dt * (.05 + tun * 7 + A.thrust * .6); dustMat.uniforms.uT.value = t; dustMat.uniforms.uPx.value = dpr; dustMat.uniforms.uK.value = tun;
      shockT += dt; shock.visible = shockT < .7;
      if (shock.visible) { shock.scale.setScalar(.25 + shockT * 3.2); shock.material.opacity = .9 * (1 - shockT / .7) ** 2; shock.lookAt(camB.position); }

      // hover ray every few frames
      A.lookT.set(s.bx, s.by);
      A.look.lerp(A.inside ? A.lookT : A.lookT.set(0, 0), 1 - Math.exp(-dt * 4));
      if (A.inside && t - lastHover > .08) {
        lastHover = t; ndc.set(s.bx, s.by); ray.setFromCamera(ndc, camB);
        A.hover = ray.intersectObjects(astroMeshes, false).length > 0;
      } else if (!A.inside) A.hover = false;
      A.wave += ((A.hover && !A.dragging ? 1 : 0) - A.wave) * (1 - Math.exp(-dt * 5));

      // body dynamics
      if (!A.dragging) {
        A.vY *= Math.exp(-dt * 1.4); A.vX *= Math.exp(-dt * 2.2);
        const homeY = Math.round(A.rotY / (Math.PI * 2)) * Math.PI * 2;
        if (Math.abs(A.vY) < 1.2) A.vY += (homeY - A.rotY) * dt * 2.2;
        A.vX += -A.rotX * dt * 6;
      }
      A.rotY += A.vY * dt; A.rotX += A.vX * dt;
      A.boostV.addScaledVector(A.boostP, -dt * 5); A.boostV.multiplyScalar(Math.exp(-dt * 2.5)); A.boostP.addScaledVector(A.boostV, dt);
      A.thrust *= Math.exp(-dt * 3);
      // after a drag release the body banks into its spin and settles back level as the spin dies down
      A.lean += (clamp(-A.vY * .035, -.32, .32) - A.lean) * (1 - Math.exp(-dt * 6));
      spin.rotation.set(A.rotX + Math.sin(t * .5) * .05 - appr * .25, A.rotY + Math.sin(t * .23) * .25 + appr * .9 - brk * .5, Math.sin(t * .37) * .06 + tun * Math.sin(t * .8) * .3 + A.lean);
      astro.position.set(A.boostP.x, -.25 + Math.sin(t * .8) * .06 + A.boostP.y + brk * .06, A.boostP.z + appr * 1.8 + brk * 2.7);
      astro.scale.setScalar((1 - .3 * a3) * (1 - .1 * brk));
      const ov = Math.max(a2, a3);
      orbit.visible = ov > .01;
      if (orbit.visible) {
        const R0 = THREE.MathUtils.lerp(1.65, camB.aspect < 1 ? 1.6 : 1.95, a3), n = nodes.length;
        ringMat.opacity = .6 * ov; ring.scale.setScalar(R0);
        orbit.rotation.set(THREE.MathUtils.lerp(1.2, .1, a3), 0, .2 + t * .08 * (1 - a3));
        nodes.forEach((m, i) => {
          const ang = i / n * Math.PI * 2 + 1.2 + t * .06 * (1 - a3);
          m.position.set(Math.cos(ang) * R0, Math.sin(ang) * R0, 0); m.scale.setScalar((.05 + .07 * a3) * ov);
        });
      }
      // pose
      head.rotation.y += ((lx * .75) - head.rotation.y) * (1 - Math.exp(-dt * 5));
      head.rotation.x += ((-ly * .4) - head.rotation.x) * (1 - Math.exp(-dt * 5));
      torso.rotation.x = -ly * .08 + Math.sin(t * .6) * .03;
      const L = limbs[-1], Rl = limbs[1], br = Math.sin(t * .9);
      L.sh.rotation.set(-.95 + br * .06 - A.thrust * .4, .2, -.18 - br * .04);
      L.el.rotation.x = -1.15 + br * .05;
      Rl.sh.rotation.set(THREE.MathUtils.lerp(-.95 - br * .06, -.2, A.wave) - A.thrust * .4, THREE.MathUtils.lerp(-.2, 0, A.wave), THREE.MathUtils.lerp(.18 + br * .04, 2.5, A.wave));
      Rl.el.rotation.x = THREE.MathUtils.lerp(-1.15, -.3, A.wave);
      Rl.el.rotation.z = A.wave * Math.sin(t * 9) * .5;
      for (const s2 of [-1, 1]) {
        const lg = limbs[s2], ph = Math.sin(t * .7 + s2);
        lg.hip.rotation.set(-.35 + ph * .08 + A.thrust * .3, 0, s2 * .1);
        lg.kn.rotation.x = .7 - ph * .1 - A.thrust * .3;
      }
      // particles
      if (A.thrust > .05) emit(Math.ceil(A.thrust * 4), 1 + A.thrust);
      jetLight.intensity = A.thrust * 9;
      for (let i = 0; i < PN; i++) {
        if (pLife[i] <= 0) continue;
        pLife[i] -= dt * 1.4;
        pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
        pVel[i * 3] *= .985; pVel[i * 3 + 1] *= .985; pVel[i * 3 + 2] *= .985;
      }
      pGeo.attributes.position.needsUpdate = true; pGeo.attributes.aL.needsUpdate = true;

      const x = Math.round(R.x * dpr), y = Math.round((H - R.y - R.h) * dpr), w = Math.round(R.w * dpr), h = Math.round(R.h * dpr);
      rtB.viewport.set(x, y, w, h); rtB.scissor.set(x, y, w, h); rtB.scissorTest = true;
      renderer.setClearColor(0x000000, 1);
      // shards
      shards.visible = sb > 0 && sb < 1;
      if (shards.visible) {
        const D = camB.position.z - 1.2, hh = Math.tan(THREE.MathUtils.degToRad(camB.fov / 2)) * D, hw = hh * camB.aspect;
        shardData.forEach((d, i) => {
          tmp.set(d.u, d.v, 1.3).normalize().multiplyScalar(d.sp * sb * 6);
          dummy.position.set(d.u * hw + tmp.x, d.v * hh - .12 + tmp.y - sb * sb * 1.4, 1.2 + tmp.z);
          dummy.quaternion.setFromAxisAngle(d.ax, d.r0 + sb * 9 * d.sp);
          dummy.scale.setScalar(d.s * (1 - sb * .3)); dummy.updateMatrix(); shards.setMatrixAt(i, dummy.matrix);
        });
        shards.instanceMatrix.needsUpdate = true; shardMat.opacity = .62 * (1 - ss(.7, 1, sb));
      }
      act3 = a3;
      if (orbit.visible) {
        camB.updateMatrixWorld(); orbit.updateMatrixWorld();
        nodes.forEach((m, i) => { nodeV.setFromMatrixPosition(m.matrixWorld).project(camB); nodeOut[i].x = R.x + (nodeV.x * .5 + .5) * R.w; nodeOut[i].y = R.y + (.5 - nodeV.y * .5) * R.h; });
      }
      renderer.setRenderTarget(rtB); renderer.render(sceneB, camB);
      // everything on layer 1 rendered again with a frustum extended to the whole viewport,
      // so the astronaut and the glass can leave the screen and fly over the page
      composite.uniforms.uPop.value = pop ? 1 : 0;
      if (pop) {
        camC.position.copy(camB.position); camC.quaternion.copy(camB.quaternion); camC.updateMatrixWorld();
        const near = camB.near, top = near * Math.tan(THREE.MathUtils.degToRad(camB.fov / 2)), right = top * camB.aspect, k = 2 * right / R.w;
        const l = -right - R.x * k, T = top + R.y * k;
        camC.near = near; camC.far = camB.far;
        camC.projectionMatrix.makePerspective(l, l + W * k, T, T - H * k, near, camB.far);
        camC.projectionMatrixInverse.copy(camC.projectionMatrix).invert();
        sceneB.background = null; renderer.setClearColor(0x000000, 0);
        renderer.setRenderTarget(rtC); renderer.clear(); renderer.render(sceneB, camC);
        sceneB.background = SPACE;
      }
      composite.uniforms.uFlash.value = Math.exp(-Math.pow((brk - .3) / .06, 2)) * 1.6;
      composite.uniforms.uBend.value = s.bend || 0;
      composite.uniforms.uBz.value = (s.bezel || 0) * dpr;
      composite.uniforms.uRect.value.set(R.x * dpr, (H - R.y - R.h) * dpr, R.w * dpr, R.h * dpr);
      composite.uniforms.uRad.value = R.r * dpr;
      composite.uniforms.uMix.value = 1;
    } else { composite.uniforms.uMix.value = 0; composite.uniforms.uPop.value = 0; act3 = 0; }

    composite.uniforms.tVel.value = vel[0].texture;
    composite.uniforms.uTime.value = t;
    pass(composite, null);
    return { act3, nodes: nodeOut };
  }

  resize();

  // Compile every shader for the target it is really drawn into (render targets use linear output,
  // the screen does not, so they are different programs), including objects that start hidden,
  // then draw each path once. Run while the loader is up, so nothing compiles mid-scroll.
  async function warm() {
    const hidden = [tunnel, shards].filter(o => !o.visible);
    hidden.forEach(o => { o.visible = true; });
    try {
      for (const [rt, sc, cam] of [[rtA, sceneA, camA], [rtB, sceneB, camB]]) {
        renderer.setRenderTarget(rt);
        if (renderer.compileAsync) await renderer.compileAsync(sc, cam); else renderer.compile(sc, cam);
      }
      renderer.setClearColor(BG, 1); renderer.setRenderTarget(rtA); renderer.render(sceneA, camA);
      renderer.setClearColor(0x000000, 1); renderer.setRenderTarget(rtB); renderer.render(sceneB, camB);
      camC.position.copy(camB.position); camC.quaternion.copy(camB.quaternion); camC.updateMatrixWorld();
      camC.projectionMatrix.copy(camB.projectionMatrix); camC.projectionMatrixInverse.copy(camB.projectionMatrixInverse);
      sceneB.background = null; renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(rtC); renderer.clear(); renderer.render(sceneB, camC);
      sceneB.background = SPACE;
      splats.push({ ax: .5, ay: .5, bx: .5, by: .5, r: .001, s: 0 }); // compiles the drop shader too
      stepFluid(1 / 60);
      composite.uniforms.tVel.value = vel[0].texture; composite.uniforms.uMix.value = 1; composite.uniforms.uPop.value = 1;
      pass(composite, null);
      composite.uniforms.uMix.value = 0; composite.uniforms.uPop.value = 0;
    } finally {
      hidden.forEach(o => { o.visible = false; });
      renderer.setRenderTarget(null);
    }
  }

  return {
    tier,
    setCategories,
    resize,
    warm,
    setLayout(l) { layout = l; buildRibbon(); },
    render,
    astro: A,
    drag(dx, dy, dtm) {
      const k = Math.max(dtm, .008);
      A.rotY += dx * .012; A.rotX = clamp(A.rotX + dy * .006, -.9, .9);
      A.vY = clamp(dx * .012 / k, -14, 14); A.vX = clamp(dy * .006 / k, -4, 4);
    },
    boost(cx, cy) {
      A.thrust = 1; A.boostV.set((Math.random() - .5) * .6, 1.3, .9);
      emit(40, 1.6);
      pack.getWorldPosition(shock.position); shockT = 0;
      splats.push({ ax: cx / W, ay: 1 - cy / H, bx: cx / W, by: 1 - cy / H, r: 30 / H, s: -.9 });
    },
    // a stone dropped into the water at a screen point (clicks anywhere on the page)
    drop(cx, cy) { if (!reduce) splats.push({ ax: cx / W, ay: 1 - cy / H, bx: cx / W, by: 1 - cy / H, r: 30 / H, s: -.9 }); },
    get hovering() { return A.hover; }
  };
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = x => 1 - Math.pow(1 - x, 3);
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
