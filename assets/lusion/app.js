// MUZHILI motion edition — interface, scroll choreography and the render loop.
import { initFigs } from './figs.js?v=lx82';
import { createPal, palSVG } from './pal.js?v=lx63';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeIO = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const coarse = matchMedia('(pointer: coarse)').matches;
const narrow = () => innerWidth <= 820;
const mobile = coarse || narrow();
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
root.classList.add('motion'); // enables the hidden starting states of the reveal animations (see app.css)
// per-language strings (translated pages inject window.MZL_T) and the URL prefix of the current language
const T = Object.assign({ copied: 'Copied', copy: 'Copy', drag: 'DRAG', hello: 'HELLO', spin: 'SPIN', panel: ['CONTENTS', 'SCREENSHOT', 'FIXES'],
  pal: { hi: ["Hi, I'm Claude!", 'Hello there!'], tap: ['Hehe!', 'Again? Again!', 'Boing!', 'I can jump higher!', 'Reading anything good?', 'Every step has a picture, promise.'], flip: ['Ta-da!'],
    pet: ["That's nice...", 'Purr...'], grab: ['Put me down~', 'Whoa, heights!'], throw: ['Wheeee!'], dizzy: ['The room is spinning...'], wake: ["I wasn't sleeping!"],
    cards: ['Pick one and start at step one!'], astro: ['The astronaut found the guides!'], end: ['You read to the very end!'], scroll: ['Slow down!'], bye: ['See you!'], back: ["I'm back!"] },
  palUi: { hide: 'Hide', show: 'Show Claude' } }, window.MZL_T || {});
const LP = root.lang && root.lang !== 'en' ? '/' + root.lang : '';
// Chinese / Japanese runs have no spaces: animate and wrap them per character (punctuation stays with its character)
const HAN = /[\u3040-\u30ff\u3400-\u9fff]/;
const HAN_TOK = /[\u3040-\u30ff\u3400-\u9fff][\u3000-\u303f\uff01-\uff65]*|[^\u3040-\u30ff\u3400-\u9fff]+/g;
const pieces = word => HAN.test(word) ? word.match(HAN_TOK) : [word];
// interface strings for the new controls: English defaults now, the page's own language once strings.js loads
const U = { chapters: ['Meet', 'Explore', 'Choose'], chapNav: 'Astronaut chapters', filterNav: 'Filter guides by category', all: 'All',
  showing: 'Showing {n} of {t} guides', showingAll: 'Showing all {t} guides',
  screenHelp: 'Interactive astronaut. Drag or use the arrow keys to rotate; press Enter to fire the thrusters.',
  catJump: 'Show {name} guides', skip: 'Skip to the guides' };
const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
const relabels = [];
import('./strings.js?v=lx4').then(m => {
  const pack = m.S && (m.S[root.lang] || m.S[(root.lang || '').split('-')[0]]);
  if (pack) { Object.assign(U, pack); relabels.forEach(f => f()); }
}).catch(() => { /* English defaults stay */ });
// split and rolled text is read by screen readers once, as a whole, from a visually hidden copy
const SR = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0';
function srCopy(el, text) { const s = document.createElement('span'); s.className = 'sr-only'; s.style.cssText = SR; s.textContent = text; el.prepend(s); }

// ---------------------------------------------------------------- split text
$$('[data-split]').forEach(el => {
  const full = el.innerText.replace(/\s+/g, ' ').trim() || el.textContent.replace(/\s+/g, ' ').trim();
  let i = 0;
  const walk = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(' '); return; }
        for (const piece of pieces(part)) {
          const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
          const wi = document.createElement('span'); wi.className = 'wi'; wi.style.setProperty('--i', i++); wi.textContent = piece;
          w.append(wi); frag.append(w);
        }
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
  });
  walk(el);
  if (full) srCopy(el, full);
});

// ---------------------------------------------------------------- count up
function countUp(el) {
  const to = +el.dataset.count, t0 = performance.now();
  if (!to || reduce) return;
  const tick = now => { const p = clamp((now - t0) / 1400, 0, 1); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}

// ---------------------------------------------------------------- reveal on view
function startReveals() {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target; el.classList.add('in'); io.unobserve(el);
    if (el.matches('.stats')) $$('[data-count]', el).forEach(countUp);
  }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  $$('[data-split]:not([data-manual]),.fade,[data-scramble],.stats').forEach(el => io.observe(el));
}

// ---------------------------------------------------------------- smooth wheel scroll
const scroller = {
  target: scrollY, cur: scrollY, active: false,
  max: () => document.documentElement.scrollHeight - innerHeight,
  to(y, instant) { this.target = clamp(y, 0, this.max()); if (instant || reduce) { this.cur = this.target; scrollTo(0, this.target); this.active = false; } else { this.cur = scrollY; this.active = true; } },
  tick(dt) {
    if (!this.active) return;
    this.cur = lerp(this.cur, this.target, damp(9, dt));
    if (Math.abs(this.target - this.cur) < .5) { this.cur = this.target; this.active = false; }
    scrollTo(0, this.cur);
  }
};
if (!coarse && !reduce) {
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.defaultPrevented || root.classList.contains('menu-open')) return;
    if (e.target.closest && e.target.closest('pre,[data-native-scroll]')) return;
    e.preventDefault();
    const k = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1;
    if (!scroller.active) scroller.target = scroller.cur = scrollY;
    scroller.target = clamp(scroller.target + e.deltaY * k, 0, scroller.max());
    scroller.active = true;
  }, { passive: false });
  addEventListener('scroll', () => { if (!scroller.active) scroller.target = scroller.cur = scrollY; }, { passive: true });
  addEventListener('keydown', () => { scroller.active = false; });
}
function goTo(hash) {
  if (hash === '#' || hash === '#top') return scroller.to(0);
  const el = document.getElementById(hash.slice(1)); if (!el) return;
  scroller.to(el.getBoundingClientRect().top + scrollY - (hash === '#guides' ? 0 : 20));
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]'); if (!a) return;
  const href = a.getAttribute('href');
  const m = href.match(/^([^#]*)(#.*)$/), hash = m && (m[1] === '' || m[1] === location.pathname) ? m[2] : null;
  if (!hash) return;
  e.preventDefault(); closeMenu(); goTo(hash);
  if (hash.length > 1) history.replaceState(null, '', hash);
});

// ---------------------------------------------------------------- menu
const menuBtn = $('#menuBtn');
function closeMenu() { root.classList.remove('menu-open'); menuBtn.setAttribute('aria-expanded', 'false'); }
menuBtn.addEventListener('click', e => { e.stopPropagation(); const o = root.classList.toggle('menu-open'); menuBtn.setAttribute('aria-expanded', String(o)); blip(o ? 880 : 520); });
document.addEventListener('click', e => { if (!e.target.closest('#menu,#menuBtn')) closeMenu(); });
addEventListener('keydown', e => { if (e.key === 'Escape') { closeMenu(); closeLightbox(); } });

// ---------------------------------------------------------------- sound (synthesised, no files)
let ac, master, lp, soundOn = false;
function initAudio() {
  ac = new (window.AudioContext || window.webkitAudioContext)();
  master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
  lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 5; lp.connect(master);
  [55, 82.41, 110.3, 164.8, 220.6].forEach((f, i) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = (i - 2) * 5; g.gain.value = .14 / (i + 1);
    o.connect(g).connect(lp); o.start();
  });
  const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .06; lg.gain.value = 260; lfo.connect(lg).connect(lp.frequency); lfo.start();
}
function blip(freq = 660, len = .12, vol = .05) {
  if (!soundOn || !ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = 'sine'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 1.5, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .02);
}
function whoosh() {
  if (!soundOn || !ac) return;
  const len = .9, buf = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
  s.buffer = buf; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2400, t + .5);
  g.gain.value = .22; s.connect(f).connect(g).connect(ac.destination); s.start();
}
$('#soundBtn').addEventListener('click', () => {
  if (!ac) initAudio();
  ac.resume(); soundOn = !soundOn;
  master.gain.setTargetAtTime(soundOn ? .32 : 0, ac.currentTime, .5);
  root.classList.toggle('sound-on', soundOn); $('#soundBtn').setAttribute('aria-pressed', String(soundOn));
  blip(soundOn ? 990 : 440);
});

// ---------------------------------------------------------------- pointer state
const P = { x: innerWidth / 2, y: innerHeight / 2, dx: 0, dy: 0, moved: false, has: false };
addEventListener('pointermove', e => { if (!P.has) { P.x = e.clientX; P.y = e.clientY; } P.dx += e.clientX - P.x; P.dy += e.clientY - P.y; P.x = e.clientX; P.y = e.clientY; P.moved = true; P.has = true; }, { passive: true });
document.addEventListener('pointerleave', () => { P.has = false; });
// a finger lands somewhere new: no stroke across the page from where the last touch ended
addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { P.x = e.clientX; P.y = e.clientY; P.dx = P.dy = 0; } }, { passive: true });
addEventListener('pointercancel', () => { P.has = false; P.dx = P.dy = 0; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { P.has = false; P.dx = P.dy = 0; try { ink?.resize(); } catch (err) { ink = null; } } });

// magnetic buttons + card tilt (both eased in the loop)
// letter roll (each letter stacked twice, rolls on hover) — the hover type treatment used across lusion.co
function rollify(el) {
  const node = [...el.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
  if (!node) return;
  const text = node.textContent.trim(); let i = 0;
  const wrap = document.createElement('span'); wrap.className = 'rwrap'; wrap.setAttribute('aria-hidden', 'true');
  text.split(/\s+/).forEach((word, wi) => {
    if (wi) wrap.append(' ');
    for (const piece of pieces(word)) {
      const w = document.createElement('span'); w.className = 'rw';
      for (const ch of piece) {
        const l = document.createElement('span'); l.className = 'rl'; l.style.setProperty('--i', i++);
        l.innerHTML = '<span></span><span aria-hidden="true"></span>'; l.firstChild.textContent = ch; l.lastChild.textContent = ch;
        w.append(l);
      }
      wrap.append(w);
    }
  });
  node.replaceWith(wrap);
  srCopy(wrap.parentNode, text);
}
$$('.pill .lbl, #menu nav a, .card h3, .brand-name, .btn, .footer-col a').forEach(rollify);
$$('.card h3').forEach(h => h.insertAdjacentHTML('afterbegin', '<span class="arw" aria-hidden="true">→&nbsp;</span>'));

const magnets = $$('.mag').map(el => ({ el, x: 0, y: 0, tx: 0, ty: 0 }));
magnets.forEach(m => {
  m.el.addEventListener('pointermove', e => { const r = m.el.getBoundingClientRect(); m.tx = clamp((e.clientX - r.left - r.width / 2) * .28, -6, 6); m.ty = clamp((e.clientY - r.top - r.height / 2) * .35, -6, 6); });
  m.el.addEventListener('pointerleave', () => { m.tx = m.ty = 0; });
  m.el.addEventListener('pointerenter', () => blip(720, .08, .03));
});
// cards: tilt within ±3.5°, a 4px lift, an edge light that follows the pointer (--mx/--my) and a small
// depth offset between cover and text (--rx/--ry); keyboard focus gets the same lift and light
const tilts = coarse ? [] : $$('.card').map(el => ({ el, x: 0, y: 0, tx: 0, ty: 0, z: 0, tz: 0 }));
tilts.forEach(m => {
  m.el.addEventListener('pointermove', e => {
    const r = m.el.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
    m.tx = (v - .5) * -7; m.ty = (u - .5) * 7; m.tz = 1;
    m.el.style.setProperty('--mx', (u * 100).toFixed(1) + '%'); m.el.style.setProperty('--my', (v * 100).toFixed(1) + '%');
  });
  m.el.addEventListener('pointerleave', () => { m.tx = m.ty = 0; m.tz = 0; });
  m.el.addEventListener('focus', () => { m.tz = 1; m.el.style.setProperty('--mx', '50%'); m.el.style.setProperty('--my', '0%'); });
  m.el.addEventListener('blur', () => { m.tz = 0; });
  m.el.addEventListener('pointerenter', () => blip(560, .1, .025));
});

// card → article: name the clicked card's cover and title just before the page is swapped, so the
// cross-document view transition morphs them into the article's cover and heading (see app.css);
// browsers without the API simply navigate
addEventListener('pageswap', e => {
  const url = e.activation?.entry?.url;
  if (!e.viewTransition || !url) return;
  const card = $$('a.card').find(a => a.href === url);
  if (!card) return;
  card.querySelector('.fig').style.viewTransitionName = 'guide-cover';
  card.querySelector('h3').style.viewTransitionName = 'guide-title';
});
addEventListener('pageshow', () => $$('a.card .fig, a.card h3').forEach(el => { el.style.viewTransitionName = ''; }));

// cursor bubble
const cursor = $('#cursor'), cursorLbl = $('#cursor span');
const ring = $('#ring'), dot = $('#dot'), R2 = { x: P.x, y: P.y, s: 0, a: 0, hot: false };
document.addEventListener('pointerover', e => { R2.hot = !!e.target.closest('a,button,select,.spy li,.phone span,#screenHit'); ring.classList.toggle('hot', R2.hot); });
addEventListener('pointerdown', e => { ink?.burst(e.clientX, e.clientY); gl?.drop(e.clientX, e.clientY); });
const C = { x: P.x, y: P.y, label: '' };
let hoverLabel = '';
document.addEventListener('pointerover', e => { const t = e.target.closest('[data-cursor]'); hoverLabel = t ? t.dataset.cursor : ''; });

// ---------------------------------------------------------------- marquee
const rows = $$('.mq-row').map(el => { el.innerHTML += el.innerHTML; return { el, x: 0, dir: +el.dataset.dir, w: 0 }; });
const measureRows = () => rows.forEach(r => r.w = r.el.scrollWidth / 2);
let mqDir = 1;

// ---------------------------------------------------------------- how-it-works
const hsteps = $$('.hstep'), panes = $$('.hv-pane'), hvRoll = $('#hvRoll'), hvLbl = $('#hvLbl');
const LBL = T.panel;
const howIO = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const i = +e.target.dataset.step;
  hsteps.forEach((s, j) => s.classList.toggle('on', i === j));
  panes.forEach((s, j) => s.classList.toggle('on', i === j));
  hvRoll.style.transform = `translateY(${-i}em)`; hvLbl.textContent = LBL[i];
}), { rootMargin: '-45% 0px -45% 0px' });
hsteps.forEach(s => howIO.observe(s));
// demo loops run only while their demo is on screen and the tab is visible; never under reduced motion
function demoLoop(el, ms, fn) {
  if (reduce || !el) return;
  let on = false, id = 0;
  const sync = () => { const run = on && !document.hidden; if (run && !id) id = setInterval(fn, ms); else if (!run && id) { clearInterval(id); id = 0; } };
  new IntersectionObserver(es => { on = es[es.length - 1].isIntersecting; sync(); }).observe(el);
  document.addEventListener('visibilitychange', sync);
}
// spy items and phone steps are buttons for keyboard users too
function pressable(el, fn) {
  el.setAttribute('role', 'button'); el.tabIndex = 0;
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
}
const toc = $$('#hvToc li'); let tocI = 0;
demoLoop($('#hvToc'), 1500, () => { tocI = (tocI + 1) % toc.length; toc.forEach((l, j) => l.classList.toggle('on', j === tocI)); });

// ---------------------------------------------------------------- details demos
const toast = $('#toast'); let toastT;
function say(msg) { toast.textContent = msg; toast.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('show'), 1800); }
async function copyText(txt) { try { await navigator.clipboard.writeText(txt); return true; } catch { const ta = document.createElement('textarea'); ta.value = txt; document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } }
{ const code = $('.copy-demo code'); if (code) code.textContent = location.host + LP + '/guides/openmausbot/'; }
$('#copyDemo').addEventListener('click', async e => { const url = location.origin + LP + '/guides/openmausbot/'; if (await copyText(url)) { e.target.textContent = T.copied; say(T.copied + ' · ' + url); blip(1200); setTimeout(() => e.target.textContent = T.copy, 1600); } });
$$('[data-copy-pre]').forEach(b => b.addEventListener('click', async () => { const pre = b.closest('.code').querySelector('pre'); if (await copyText(pre.innerText)) { b.classList.add('done'); blip(1200); setTimeout(() => b.classList.remove('done'), 1600); } }));
const spy = $('#spy'), spyItems = $$('li', spy), spyHl = $('.hl', spy); let spyI = 0, spyHold = false;
function setSpy(i) { spyI = i; spyItems.forEach((l, j) => l.classList.toggle('on', j === i)); const li = spyItems[i]; spyHl.style.transform = `translateY(${li.offsetTop}px)`; spyHl.style.height = li.offsetHeight + 'px'; }
spyItems.forEach((l, i) => { const go = () => { setSpy(i); blip(800); }; l.addEventListener('click', go); pressable(l, go); });
// pointer or keyboard focus inside the list pauses the auto-advance
spy.addEventListener('pointerenter', () => spyHold = true); spy.addEventListener('pointerleave', () => spyHold = spy.contains(document.activeElement));
spy.addEventListener('focusin', () => spyHold = true); spy.addEventListener('focusout', e => { if (!spy.contains(e.relatedTarget)) spyHold = false; });
demoLoop(spy, 1600, () => { if (!spyHold) setSpy((spyI + 1) % spyItems.length); });
const phone = $$('#phoneSteps span'); let phI = 0, phHold = false;
const setPh = i => { phI = i; phone.forEach((s, j) => { s.classList.toggle('on', j === i); s.setAttribute('aria-pressed', String(j === i)); }); $('#phoneSteps').style.transform = `translateX(${-Math.max(0, i - 2) * 28}px)`; };
phone.forEach((s, i) => { const go = () => { setPh(i); blip(760, .08, .03); }; s.addEventListener('click', go); pressable(s, go); });
$('#phoneSteps').addEventListener('focusin', () => phHold = true); $('#phoneSteps').addEventListener('focusout', () => phHold = false);
setPh(0);
demoLoop($('#phoneSteps'), 1300, () => { if (!phHold) setPh((phI + 1) % phone.length); });
const lb = $('#lightbox'); let lbReturn = null;
$('#zoomDemo').addEventListener('click', () => {
  $('#lbStage').innerHTML = $('#zoomDemo .zi').innerHTML; lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false');
  lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
  lbReturn = document.activeElement; $('.lb-close', lb).focus({ preventScroll: true }); blip(500);
});
// focus stays on the close button while the image is open, and returns to the tile afterwards
lb.addEventListener('keydown', e => { if (e.key === 'Tab' && lb.classList.contains('open')) { e.preventDefault(); $('.lb-close', lb).focus(); } });
function closeLightbox() {
  if (!lb.classList.contains('open')) return;
  lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true');
  if (lbReturn && document.contains(lbReturn)) lbReturn.focus({ preventScroll: true }); lbReturn = null;
}
lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('.lb-close')) closeLightbox(); });

// footer wordmark — variable weight follows the cursor
const wm = $('#wordmark'); wm.innerHTML = [...wm.textContent].map(c => `<span>${c}</span>`).join('');
const wmL = $$('span', wm).map(el => ({ el, w: 600, cx: 0, cy: 0 }));
const wmBox = { top: 0, bottom: 0 };
let hitT = 0;
function measureWordmark() {
  const b = wm.getBoundingClientRect(); wmBox.top = b.top + scrollY; wmBox.bottom = b.bottom + scrollY;
  for (const l of wmL) { const r = l.el.getBoundingClientRect(); l.cx = r.left + r.width / 2; l.cy = r.top + scrollY + r.height / 2; }
}

// ---------------------------------------------------------------- reel / tablet choreography
const reel = $('#reel'), pin = $('#reelPin'), tablet = $('#tablet'), hit = $('#screenHit'), copy = $('#reelCopy'), over = $('#reelOver'), tag = $('#reelTag');
const boostBtn = $('#boostBtn');
const stand = $('#stand'), split = $('#reelSplit'), splitL = $('.rs-l'), splitR = $('.rs-r'), state = $('#reelState p');
const hdr = $('#hdr');
let L = { heroH: innerHeight, reelTop: innerHeight, reelH: innerHeight * 3 };
function measure() {
  const s = $('#heroSpace').getBoundingClientRect();
  L = { heroH: $('#top').offsetHeight, reelTop: reel.offsetTop, reelH: reel.offsetHeight,
        space: { cx: s.left + s.width / 2, cy: s.top + scrollY + s.height / 2, w: s.width, h: s.height } };
  measureRows(); setSpy(spyI); measureWordmark();
}
function tabletFrame() {
  const vw = innerWidth, vh = innerHeight, pr = pin.getBoundingClientRect(), rr = reel.getBoundingClientRect();
  const p = clamp(-rr.top / Math.max(1, rr.height - vh), 0, 1);
  const e = easeIO(clamp(p / .2, 0, 1));              // tablet → full screen
  const e2 = easeIO(clamp((p - .64) / .14, 0, 1));    // full screen → monitor, before the break-out
  const n = narrow(), gut = clamp(vw * .04, 16, 64);
  let sx, sy, sw, sh;
  if (n) { sw = vw - gut * 2; sh = Math.min(vh * .48, sw * 1.05); sx = gut; sy = vh * .1; }
  else { sw = Math.min(vw * .52, vh * .74 * 1.42); sh = sw / 1.42; sx = vw * .05; sy = (vh - sh) / 2 + vh * .02; }
  const mw = n ? vw - gut * 2 : Math.min(vw * .58, vh * .6 * 1.6), mh = n ? Math.min(vh * .5, mw * 1.2) : mw / 1.6;
  const mx = (vw - mw) / 2, my = (vh - mh) / 2 - vh * .05;
  const x = lerp(lerp(sx, 0, e), mx, e2), y = lerp(lerp(sy, 0, e), my, e2), w = lerp(lerp(sw, vw, e), mw, e2), h = lerp(lerp(sh, vh, e), mh, e2);
  const bz = lerp(lerp(n ? 10 : 18, 0, e), n ? 8 : 14, e2), rad = lerp(lerp(n ? 28 : 44, 0, e), n ? 22 : 30, e2);
  tablet.classList.toggle('monitor', e2 > .02);
  // the stand appears only once the screen has become the monitor, so it never shows through the screen
  stand.style.opacity = clamp((e2 - .85) / .15, 0, 1) * (1 - clamp((p - .83) / .04, 0, 1)); stand.style.left = mx + mw / 2 + 'px'; stand.style.top = my + mh + 'px';
  const ts = tablet.style;
  ts.left = x + 'px'; ts.top = y + 'px'; ts.width = w + 'px'; ts.height = h + 'px'; ts.borderWidth = bz + 'px'; ts.borderRadius = rad + 'px';
  const sh2 = Math.max(1 - e, e2 * (1 - clamp((p - .83) / .04, 0, 1)));
  ts.boxShadow = `0 ${40 * sh2}px ${90 * sh2}px rgba(20,24,48,${.22 * sh2})`;
  const hs = hit.style; hs.left = x + bz + 'px'; hs.top = y + bz + 'px'; hs.width = w - bz * 2 + 'px'; hs.height = h - bz * 2 + 'px';
  // the intro copy is gone before the split words arrive, so the two never overlap
  const ce = clamp(e * 4, 0, 1);
  copy.style.opacity = 1 - ce; copy.style.transform = n ? `translateY(${ce * 40}px)` : `translateY(calc(-38% + ${ce * -60}px))`;
  copy.style.pointerEvents = ce > .5 ? 'none' : '';
  const full = e > .985 && e2 < .015;
  // "PLAY · REEL" style split words that part as the screen opens
  const so = clamp((p - .06) / .04, 0, 1) * (1 - clamp((p - .24) / .05, 0, 1));
  split.style.opacity = so; split.style.pointerEvents = so > .5 ? '' : 'none';
  const boostOn = so > .5;
  if (boostOn !== split._on) { split._on = boostOn; boostBtn.tabIndex = boostOn ? 0 : -1; split.setAttribute('aria-hidden', String(!boostOn)); }
  const sp = n ? 0 : e * vw * .16;
  splitL.style.transform = `translateX(${-sp}px)`; splitR.style.transform = `translateX(${sp}px)`;
  // statement over the astronaut as it drifts toward the lens
  state.classList.toggle('in', p > .32 && p < .47);
  over.classList.toggle('show', p > .47 && p < .58); tag.classList.toggle('show', e > .9 && p < .8);
  return {
    rect: { x: pr.left + x + bz, y: pr.top + y + bz, w: w - bz * 2, h: h - bz * 2, r: Math.max(rad - bz, 0) },
    p, e, full: full && pr.top <= .5 && pr.bottom >= vh - .5, visible: pr.bottom > 0 && pr.top < vh,
    bend: Math.sin(e * Math.PI) * .07 + Math.sin(e2 * Math.PI) * .05, bezel: e2 > .02 ? bz : 0
  };
}

// act 3 category map: one label per real catalog category (names come from the localized cards), placed
// on the 3D orbit's nodes each frame; a click scrolls to that category's first card and focuses it
const cats = [];
$$('a.card').forEach(a => {
  const name = a.querySelector('.cat')?.textContent.trim();
  if (!name) return;
  let c = cats.find(x => x.name === name);
  if (!c) cats.push(c = { name, n: 0, first: a });
  c.n++;
});
const catMap = document.createElement('div');
catMap.className = 'cat-map'; catMap.id = 'catMap';
catMap.innerHTML = cats.map((c, i) => `<button class="cat-node" type="button" data-i="${i}" tabindex="-1"><span>${c.name}</span><b>${c.n}</b></button>`).join('');
pin.appendChild(catMap);
const catEls = $$('.cat-node', catMap);
// a category on the map filters the guide list to that category and takes the reader there
catEls.forEach(el => el.addEventListener('click', () => {
  const c = cats[+el.dataset.i];
  applyFilter(c.name, true);
  goTo('#guides'); blip(940);
}));
const relabelCats = () => catEls.forEach((el, i) => el.setAttribute('aria-label', fmt(U.catJump, { name: cats[i].name }) + ' (' + cats[i].n + ')'));
relabelCats(); relabels.push(relabelCats);

// ---------------------------------------------------------------- guide filter
// one chip per real category (plus All); the list re-flows with a FLIP animation, the count is announced
const cards = $$('#guides a.card'), grid = $('#guides .grid');
let activeCat = '';
const gfilter = document.createElement('div');
gfilter.className = 'gfilter'; gfilter.setAttribute('role', 'toolbar');
gfilter.innerHTML = `<button class="gf" type="button" aria-pressed="true" data-cat=""><span class="gf-l"></span><b>${cards.length}</b></button>` +
  cats.map(c => `<button class="gf" type="button" aria-pressed="false" data-cat="${c.name.replace(/"/g, '&quot;')}"><span class="gf-l">${c.name}</span><b>${c.n}</b></button>`).join('') +
  '<span class="gf-count" aria-live="polite"></span>';
$('#guides .sec-head')?.after(gfilter);
const gfBtns = $$('.gf', gfilter), gfCount = $('.gf-count', gfilter);
function countText() {
  const n = cards.filter(c => !c.hidden).length;
  gfCount.textContent = activeCat ? fmt(U.showing, { n, t: cards.length }) : fmt(U.showingAll, { t: cards.length });
}
const relabelFilter = () => { gfilter.setAttribute('aria-label', U.filterNav); $('.gf-l', gfBtns[0]).textContent = U.all; countText(); };
relabelFilter(); relabels.push(relabelFilter);
function applyFilter(name, fromMap) {
  if (name === activeCat && !fromMap) name = '';
  const before = new Map(cards.filter(c => !c.hidden).map(c => [c, c.getBoundingClientRect()]));
  activeCat = name;
  cards.forEach(c => { c.hidden = !!name && c.querySelector('.cat')?.textContent.trim() !== name; if (!c.hidden) c.classList.add('in'); });
  grid.classList.toggle('filtered', !!name);
  gfBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === name)));
  catEls.forEach((el, i) => el.classList.toggle('on', cats[i].name === name));
  catMap.classList.toggle('has-on', !!name);
  countText();
  // card art is sized to its card: re-fit it (and the page measurements) once the layout has changed
  requestAnimationFrame(() => dispatchEvent(new Event('resize')));
  if (reduce) return;
  // FLIP: cards that stay glide from their old place, cards that arrive rise in
  cards.forEach(c => {
    if (c.hidden) return;
    const a = before.get(c), b = c.getBoundingClientRect();
    if (a) {
      const dx = a.left - b.left, dy = a.top - b.top, sx = a.width / b.width, sy = a.height / b.height;
      if (Math.abs(dx) + Math.abs(dy) + Math.abs(1 - sx) + Math.abs(1 - sy) > .5)
        c.animate([{ transformOrigin: '0 0', transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
    } else c.animate([{ opacity: 0, transform: 'translateY(24px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 60, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
  });
}
gfBtns.forEach(b => b.addEventListener('click', () => { applyFilter(b.dataset.cat); blip(820, .08, .03); }));

// ---------------------------------------------------------------- chapter rail
// three chapters of the astronaut show; the rail tracks progress and jumps to a chapter on click
const CH = [{ a: 0, b: .32, go: .2 }, { a: .32, b: .6, go: .4 }, { a: .6, b: .83, go: .7 }];
const rail = document.createElement('nav');
rail.className = 'chap-rail'; rail.id = 'chapRail';
rail.innerHTML = CH.map((c, i) => `<button class="chap" type="button" data-c="${i}" tabindex="-1"><b>0${i + 1}</b><span></span></button>`).join('') + '<i class="chap-prog"><i></i></i>';
pin.appendChild(rail);
const chapEls = $$('.chap', rail);
const relabelRail = () => { rail.setAttribute('aria-label', U.chapNav); chapEls.forEach((el, i) => { $('span', el).textContent = U.chapters[i] || ''; }); };
relabelRail(); relabels.push(relabelRail);
const reelTo = p => scroller.to(L.reelTop + p * Math.max(0, L.reelH - innerHeight));
chapEls.forEach((el, i) => el.addEventListener('click', () => { reelTo(CH[i].go); blip(700 + i * 120); }));
let railOn = false, chapOn = -1;
function railFrame(tb) {
  const show = tb.visible && tb.e > .9 && tb.p < .8;
  if (show !== railOn) {
    railOn = show; rail.classList.toggle('show', show); root.classList.toggle('in-reel', show);
    chapEls.forEach(el => { el.tabIndex = show ? 0 : -1; });
  }
  if (!show) return;
  rail.style.setProperty('--cp', clamp(tb.p / .8, 0, 1).toFixed(3));
  const c = CH.findIndex(x => tb.p >= x.a && tb.p < x.b), ci = c < 0 ? 2 : c;
  if (ci !== chapOn) { chapOn = ci; chapEls.forEach((el, i) => { el.classList.toggle('on', i === ci); if (i === ci) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current'); }); }
}

// category labels: no overlaps, kept inside the stage; a wrapped chip row on narrow screens
let catCompact = null;
function placeCats(out) {
  const compact = innerWidth <= 720;
  if (compact !== catCompact) { catCompact = compact; catMap.classList.toggle('compact', compact); if (compact) catEls.forEach(el => { el.style.transform = ''; }); }
  if (compact || !out) return;
  const boxes = catEls.map((el, i) => {
    const q = out.nodes[i] || { x: innerWidth / 2, y: innerHeight / 2 }, w = el.offsetWidth, h = el.offsetHeight;
    return { el, w, h, x: clamp(q.x, w / 2 + 12, innerWidth - w / 2 - 12), y: q.y + 16 };
  });
  const top = innerWidth <= 820 ? 142 : 76, bot = innerHeight - 96;
  for (let it = 0; it < 4; it++) {
    boxes.sort((a, b) => a.y - b.y);
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      const ox = (a.w + b.w) / 2 + 8 - Math.abs(a.x - b.x), oy = a.h + 6 - (b.y - a.y);
      if (ox > 0 && oy > 0) { a.y -= oy / 2; b.y += oy / 2; }
    }
    for (const b of boxes) b.y = clamp(b.y, top, bot - b.h);
  }
  for (const b of boxes) b.el.style.transform = `translate3d(${(b.x - b.w / 2).toFixed(1)}px,${b.y.toFixed(1)}px,0)`;
}
// a direct way past the show: the hero's own (already translated) "all guides" button, repeated in the reel
{
  const src = $('.hero .btn-primary');
  if (src) {
    const skip = src.cloneNode(true);
    skip.classList.remove('mag'); skip.classList.add('reel-skip');
    pin.appendChild(skip);
  }
}

// astronaut pointer interaction
const drag = { on: false, x: 0, y: 0, sx: 0, sy: 0, t: 0, moved: 0 };
let gl = null, ink = null, reelS = 0;
hit.addEventListener('pointerdown', e => { drag.on = true; drag.x = drag.sx = e.clientX; drag.y = drag.sy = e.clientY; drag.t = performance.now(); drag.moved = 0; hit.setPointerCapture(e.pointerId); if (gl) gl.astro.dragging = true; });
hit.addEventListener('pointermove', e => {
  if (!drag.on || !gl) return;
  const now = performance.now(), dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
  gl.drag(dx, dy, (now - drag.t) / 1000); drag.t = now;
});
const endDrag = e => {
  if (!drag.on) return; drag.on = false;
  if (gl) { gl.astro.dragging = false; if (drag.moved < 6 && e.type === 'pointerup') { gl.boost(e.clientX, e.clientY); whoosh(); } }
};
hit.addEventListener('pointerup', endDrag); hit.addEventListener('pointercancel', endDrag);
boostBtn.addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(); gl?.boost(r.left + r.width / 2, r.top + r.height / 2); whoosh(); });
// the astronaut by keyboard: arrows spin and tilt it, Enter or Space fires the thrusters
hit.tabIndex = 0; hit.setAttribute('role', 'button');
const relabelHit = () => hit.setAttribute('aria-label', U.screenHelp);
relabelHit(); relabels.push(relabelHit);
hit.addEventListener('keydown', e => {
  if (!gl) return;
  const A = gl.astro, k = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -1.6], ArrowDown: [0, 1.6] }[e.key];
  if (k) { e.preventDefault(); A.vY = clamp(A.vY + k[0], -14, 14); A.vX = clamp(A.vX + k[1], -4, 4); return; }
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    const r = hit.getBoundingClientRect(); gl.boost(r.left + r.width / 2, r.top + r.height * .55); whoosh();
  }
});
{ const skip = $('.reel-skip'); if (skip) { const f = () => skip.setAttribute('aria-label', U.skip); f(); relabels.push(f); } }

// end of the page: the bar fills as the last screen is scrolled through, then the next guide is offered —
// the reader decides; nothing navigates on its own
const next = $('#next'), nextBar = $('#nextBar'), nextNum = $('#nextNum');
let nextReady = false;
function nextFrame() {
  const r = next.getBoundingClientRect();
  if (r.top > innerHeight) { if (nextReady) { nextReady = false; next.classList.remove('ready'); } return; }
  const k = clamp((innerHeight - r.top) / r.height, 0, 1);
  nextBar.style.transform = `scaleX(${k})`;
  if (nextNum) nextNum.textContent = String(Math.round(k * 100)).padStart(3, '0');
  const ready = k > .98;
  if (ready !== nextReady) { nextReady = ready; next.classList.toggle('ready', ready); if (ready) blip(1040, .14, .04); }
}

// ---------------------------------------------------------------- intro film + GL boot
// The film itself is CSS (app.css, "intro film"); here it gets the brand name, Claude, the loading hairline,
// a minimum running time (shorter on a second visit this session), skip-on-click once loaded, and the point
// its closing iris shrinks to: the spot where Claude will stand on the page.
const loader = $('#loader'), ldBar = $('.fl-line i');
let filmSeen = false;
try { filmSeen = !!sessionStorage.getItem('mzl-film'); } catch (e) { /* no storage: full film */ }
const FILM_MS = reduce ? 300 : filmSeen ? 1100 : 2900;
// the header's name has already been split for its roll effect (every letter twice): read one copy
const brandText = $$('.rl > span:first-child', $('.brand-name')).map(s => s.textContent).join('') || 'MUZHILI';
$('.fl-word').append(...[...brandText].map((c, i) => { const b = document.createElement('b'); b.textContent = c; b.style.setProperty('--i', i); return b; }));
$('.fl-pal').innerHTML = palSVG('palFilm');
let skipFilm = false;
loader.addEventListener('pointerdown', () => { skipFilm = true; });
// a key skips the intro, except keys used on the Sound / Skip pills (Tab to reach them, Enter or Space to press them)
const keySkip = e => { if (e.target?.closest?.('.op-ui') || /^(Tab|Shift|Control|Alt|Meta)$/.test(e.key)) return; skipFilm = true; removeEventListener('keydown', keySkip); };
addEventListener('keydown', keySkip);
const palSize = coarse ? 66 : 86;
// ---- opening video (first visit in a tab, or ?intro=1): the inline script in index.html adds .vid when it should play.
// The homepage's first script fetches the clip in 64 KB parts over six mirror hosts; here they are streamed into the player,
// which starts only when the rest will arrive in time, so it never stalls mid-way.
const forceIntro = /[?&]intro=1/.test(location.search);
const vidMode = !reduce && loader.classList.contains('vid');
const flyDragon = !reduce && (!filmSeen || forceIntro);
const dragonMod = flyDragon ? import('./lovebirds.js?v=lx70').catch(err => { console.warn('[muzhili] dragon unavailable', err); return null; }) : null;
let vidDone = !vidMode, vidURL = '', tFilm = performance.now();
// the 3D scene's heavy setup waits until the clip is playing (at most 2.5 s), so it never holds up the clip's start
let vidGo; const vidGate = new Promise(r => { vidGo = r; if (!vidMode) r(); });
// heavy scene building freezes the page briefly; the clip waits for it, but never past 4 s after the page started loading
// (on a slow line the scripts arrive late, and a clip already in memory should not sit waiting for them)
let warmDone; const warmGate = new Promise(r => { warmDone = r; setTimeout(r, Math.max(0, 4000 - performance.now())); });
const OPU = ({ 'zh-CN': ['跳过', '声音'], ja: ['スキップ', 'サウンド'], ko: ['건너뛰기', '소리'], de: ['Überspringen', 'Ton'], fr: ['Passer', 'Son'], it: ['Salta', 'Audio'] })[root.lang] || ['Skip', 'Sound'];
// the homepage's first scripts may already have the player running (see index.html); then it is adopted as is.
// They report in within a few hundred ms (a quick codec check comes first); a cached app.js may get here sooner, so it waits for that
if (vidMode) Promise.race([window.__opvReady, new Promise(r => setTimeout(r, 400))]).then(() => {
  if (vidDone) return;
  const early = window.__opv?.v || null;
  const v = early || document.createElement('video');
  v.className = 'op-vid'; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
  const shade = document.createElement('div'); shade.className = 'op-shade';
  const ui = document.createElement('div'); ui.className = 'op-ui';
  ui.innerHTML = `<button type="button" class="op-snd" aria-pressed="false" aria-label="${OPU[1]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path class="op-w" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path class="op-m" d="M16.5 9.5l5 5m0-5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button><button type="button" class="op-skip">${OPU[0]}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l7 6-7 6M13 6l7 6-7 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  loader.removeAttribute('aria-hidden');
  // the clip plays clean; over its last moments a veil rises and the MUZHILI title card writes itself in
  const card = document.createElement('div'); card.className = 'op-card';
  const tag = ($('.fl-tag', loader)?.textContent || 'MUZHILI · ILLUSTRATED GUIDES').trim();
  card.innerHTML = `<div class="op-word">${[...'MUZHILI'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</div><i class="op-rule"></i><div class="op-tag"></div>`;
  $('.op-tag', card).textContent = tag;
  const veil = document.createElement('div'); veil.className = 'op-veil';
  if (early) v.after(shade, veil, card); else loader.prepend(v, shade, veil, card);
  loader.append(ui);
  ui.addEventListener('pointerdown', e => e.stopPropagation());
  const snd = $('.op-snd', ui);
  snd.addEventListener('click', () => { v.muted = !v.muted; snd.setAttribute('aria-pressed', String(!v.muted)); if (!v.muted && v.paused) v.play().catch(() => {}); });
  $('.op-skip', ui).addEventListener('click', () => { vidDone = true; skipFilm = true; });
  const showCard = () => loader.classList.add('end');
  v.addEventListener('timeupdate', () => { if (v.duration && v.currentTime > v.duration - 1.6) showCard(); });
  // hold the title card on the last frame for a moment, then go
  const ended = () => { showCard(); setTimeout(() => { vidDone = true; }, 1300); };
  v.addEventListener('ended', ended);
  if (early?.ended) ended();
  // the homepage's first script already started the download (six parts at once, same file, same quality);
  // an older cached page without it fetches the whole clip here
  const vw = mobile ? 854 : 1280, vh = mobile ? 480 : 720;
  const av1 = () => !navigator.mediaCapabilities || !v.canPlayType('video/mp4; codecs="av01.0.05M.08"') ? Promise.resolve(false)
    : Promise.race([navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType: 'video/mp4; codecs="av01.0.05M.08"', width: vw, height: vh, bitrate: 2500000, framerate: 24 } })
      .then(i => !!(i.supported && i.smooth && i.powerEfficient)).catch(() => false), new Promise(r => setTimeout(() => r(false), 300))]);
  const own = () => { const t = performance.now(), o = { got: 0, total: 0, t0: t, last: t, c: new AbortController() };
    o.p = av1().then(a => fetch('/assets/video/opening' + (mobile ? '-480' : '') + (a ? '-av1' : '') + '.mp4?v=3', { signal: o.c.signal }))
      .then(r => { if (!r.ok) throw new Error('video ' + r.status); o.total = +r.headers.get('content-length') || 0; return r.blob(); })
      .then(b => { o.got = o.total = b.size; o.last = performance.now(); return b.type === 'video/mp4' ? b : new Blob([b], { type: 'video/mp4' }); });
    return o; };
  const dl = window.__opv || own();
  const prog = document.createElement('i'); prog.className = 'op-prog'; loader.append(prog);
  let stream = null, fellBack = false;
  // wait while the download keeps moving; a stalled one gives up, and a line too slow to start smoothly within 10 s
  // lets the page go on (the parts keep downloading into the browser cache, so the next visit plays at once)
  const watch = setInterval(() => {
    if (vidDone || loader.classList.contains('play')) return clearInterval(watch);
    const now = performance.now(), el = now - dl.t0;
    if (dl.total) prog.style.transform = `scaleX(${Math.min(dl.got / dl.total, 1).toFixed(3)})`;
    stream?.check();
    if (dl.got >= dl.total && dl.total) return;
    if (now - dl.last > 8000) { clearInterval(watch); dl.c.abort(); vidFail(); }
    else if (el > 10000) { clearInterval(watch); vidFail(); }
  }, 250);
  const playing = t => { vidGo(); if (!vidDone) { loader.classList.add('play'); tFilm = t || performance.now(); } };
  // no picture 5 s after asking it to play (a stalled decoder): carry on with the brand film
  const noPic = () => setTimeout(() => { if (!vidDone && !loader.classList.contains('play')) vidFail(); }, 5000);
  // whole-file playback, for browsers without Media Source Extensions (and older cached pages)
  const wholeFile = () => dl.p
    .then(b => warmGate.then(() => b))
    .then(b => { if (vidDone) return; prog.style.transform = 'scaleX(1)'; vidURL = URL.createObjectURL(b); v.src = vidURL; noPic(); return v.play(); })
    .then(playing)
    .catch(err => { clearInterval(watch); console.warn('[muzhili] opening video skipped', err); vidFail(); });
  if (early) {
    // started early: follow its state; if the media source breaks, play the whole file in the same element
    const lost = err => { if (fellBack || vidDone) return; fellBack = true; stream = null;
      console.warn('[muzhili] streaming unavailable, playing the whole file', err); wholeFile(); };
    stream = { check: () => dl.check?.() };
    dl.onfail = lost; dl.onplay = () => playing(dl.tp);
    if (dl.state === 'play') playing(dl.tp);
    else if (dl.state === 'fail') lost(dl.err);
    else if (dl.state === 'asked') noPic();
  } else if (dl.parts && window.MediaSource && MediaSource.isTypeSupported(dl.mime)) {
    // streaming: the parts arrive roughly in order over twelve connections and are fed to the player as they come;
    // it starts once 1.25 s is ready and, at three quarters of the rate so far, the rest arrives before it is needed
    const ms = new MediaSource(), dur = dl.dur || 5.035;
    vidURL = URL.createObjectURL(ms); v.src = vidURL;
    let sb = null, k = 0, asked = false;
    const fallback = err => {
      if (fellBack || vidDone) return; fellBack = true; stream = null; dl.on = null;
      console.warn('[muzhili] streaming unavailable, playing the whole file', err);
      v.removeAttribute('src'); v.load(); URL.revokeObjectURL(vidURL); vidURL = ''; wholeFile();
    };
    const pump = () => {
      if (fellBack || !sb || sb.updating || ms.readyState !== 'open') return;
      if (k < dl.count && dl.parts[k]) { try { sb.appendBuffer(dl.parts[k]); k++; } catch (err) { fallback(err); } }
      else if (k >= dl.count) { try { ms.endOfStream(); } catch (err) { /* already ended */ } }
    };
    const check = () => {
      if (asked || vidDone || fellBack || !sb) return;
      const b = v.buffered, ahead = b.length ? b.end(b.length - 1) - v.currentTime : 0;
      const el = Math.max((performance.now() - dl.t0) / 1000, .5), rate = dl.got / el;
      const eta = rate ? (dl.total - dl.got) / (rate * .75) : Infinity;
      if (k >= dl.count && b.length || (ahead >= 1.25 && eta <= dur - .75)) {
        asked = true; noPic();
        v.play().then(playing).catch(err => { clearInterval(watch); console.warn('[muzhili] opening video skipped', err); vidFail(); });
      }
    };
    stream = { check };
    ms.addEventListener('sourceopen', () => {
      try { sb = ms.addSourceBuffer(dl.mime); ms.duration = dur; } catch (err) { return fallback(err); }
      sb.addEventListener('updateend', () => { pump(); check(); });
      sb.addEventListener('error', () => fallback(new Error('source buffer error')));
      dl.on = pump; pump();
    }, { once: true });
  } else wholeFile();
}).catch(err => { console.warn('[muzhili] opening video skipped', err); vidFail(); });
function vidFail() {
  if (!loader.classList.contains('vid')) return;
  if (window.__opv) { window.__opv.on = null; window.__opv.onplay = window.__opv.onfail = null; window.__opv.stop?.(); }
  vidDone = true; tFilm = performance.now(); vidGo?.();
  loader.classList.remove('vid', 'play');
  $$('.op-vid,.op-shade,.op-veil,.op-card,.op-ui,.op-prog', loader).forEach(n => n.remove());
  loader.setAttribute('aria-hidden', 'true');
  if (vidURL) { URL.revokeObjectURL(vidURL); vidURL = ''; }
}
loader.style.setProperty('--hx', palSize * .9 + 'px');
loader.style.setProperty('--hy', `calc(100% - ${(coarse ? 8 : 10) + palSize * .45}px)`);
// Claude: the ink trail answers its landings (a splash) and its steps (faint footprints)
const pal = createPal({
  lines: T.pal, labels: T.palUi, reduce, coarse,
  splash: (x, y) => ink?.burst(x, y),
  step: (x, y) => ink?.drip(x, y, .1)
});
let loadShown = 0, loadTarget = .12, started = false;
const tBoot = performance.now();
const figsTick = initFigs();

async function boot() {
  document.fonts?.ready.then(() => { loadTarget = Math.max(loadTarget, .45); measure(); gl?.setLayout(L); });
  try {
    const { createGL } = await import('./gl.js?v=lx34');
    await Promise.race([vidGate, wait(2500)]);
    loadTarget = Math.max(loadTarget, .6);
    await new Promise(r => setTimeout(r, 30));
    // effect tier from device capability; gl.js drops to low by itself on a software renderer
    const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8;
    const auto = reduce ? 'low' : mobile ? (cores >= 8 && mem >= 6 ? 'mid' : 'low') : (cores >= 8 && mem >= 8 ? 'high' : 'mid');
    const forced = new URLSearchParams(location.search).get('fx');   // ?fx=low|mid|high, for testing and support
    const tier = ['low', 'mid', 'high'].includes(forced) ? forced : auto;
    gl = createGL($('#gl'), { mobile, reduce, tier });
    root.dataset.fxTier = gl.tier || tier;
    gl.setCategories(cats.length);
    measure(); gl.setLayout(L);
    loadTarget = Math.max(loadTarget, .7);
    // compile and draw every scene behind the loader; a slow GPU may not hold the loader longer than 6 s
    await Promise.race([gl.warm().catch(err => console.warn('[muzhili] warm-up incomplete', err)), wait(6000)]);
  } catch (err) {
    console.warn('[muzhili] WebGL unavailable, using static stage', err);
    gl = null; root.classList.add('no-gl');
  }
  loadTarget = Math.max(loadTarget, .9);
  try {
    const { createInk } = await import('./fx.js?v=lx43');
    if (!reduce) { ink = createInk($('#ink'), { mobile }); ink.warm(); }
  } catch (err) {
    console.warn('[muzhili] ink layer disabled', err);
    ink = null;
  }
  // if the graphics driver resets, carry on without the effect instead of freezing on a dead canvas
  $('#gl').addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; root.classList.add('no-gl'); });
  $('#ink').addEventListener('webglcontextlost', e => { e.preventDefault(); ink = null; $('#ink').style.visibility = 'hidden'; });

  loadTarget = 1;
  warmDone();
}
const wait = ms => new Promise(r => setTimeout(r, ms));
function finishLoad() {
  started = true;
  try { sessionStorage.setItem('mzl-film', '1'); } catch (e) { /* no storage */ }
  const wasVid = loader.classList.contains('vid');
  loader.classList.add('out');
  $('.op-vid', loader)?.pause();
  if (flyDragon && !pal.hidden) {
    // first visit: two lovebirds draw a heart, then carry Claude down to its spot; Claude hops off there
    setTimeout(() => dragonMod.then(m => {
      if (!m) return pal.enter();
      const rider = document.createElement('div');
      rider.className = 'dragon-rider'; rider.style.setProperty('--s', palSize + 'px'); rider.innerHTML = palSVG('palRide');
      document.body.append(rider);
      try { m.createDragon({ rider, size: palSize, coarse, onDrop: pt => pal.enter(pt || undefined) }).fly(); }
      catch (err) { console.warn('[muzhili] dragon failed', err); rider.remove(); pal.enter(); }
    }), wasVid ? 350 : 450);
  } else {
    // the iris closes onto Claude's spot; Claude hops out of it
    setTimeout(() => pal.enter(), reduce ? 0 : 700);
  }
  setTimeout(() => { loader.remove(); if (vidURL) URL.revokeObjectURL(vidURL); }, wasVid ? 1100 : 1300);
  startReveals();
}

// ---------------------------------------------------------------- resize
let rzT, lastW = innerWidth, lastH = innerHeight;
addEventListener('resize', () => {
  clearTimeout(rzT);
  rzT = setTimeout(() => {
    if (coarse && innerWidth === lastW && Math.abs(innerHeight - lastH) < 140) return;
    lastW = innerWidth; lastH = innerHeight;
    measure(); gl?.resize(); gl?.setLayout(L); try { ink?.resize(); } catch (err) { ink = null; $('#ink').style.visibility = 'hidden'; }
  }, 160);
});
measure();

// ---------------------------------------------------------------- main loop
let last = performance.now(), lastSY = scrollY, sVel = 0, hdrHidden = false;
// one error in a frame must never stop the loop: that would freeze the loader and every animation for good
function frame(now) {
  try { frameBody(now); } catch (err) { console.error('[muzhili] frame error', err); P.dx = P.dy = 0; P.moved = false; }
  requestAnimationFrame(frame);
}
function frameBody(now) {
  const dt = Math.min((now - last) / 1000, .1); last = now;

  // loader progress
  if (!started) {
    loadShown = lerp(loadShown, loadTarget, damp(loadTarget >= 1 ? 6 : 2.5, dt));
    ldBar.style.transform = `scaleX(${loadShown.toFixed(3)})`;
    // the film runs its course (or is skipped with a click) once everything is ready; never longer than 10 s
    const ready = loadShown > .995;
    if (vidMode && loader.classList.contains('vid')) {
      // the opening clip plays to its end (or Skip / a click): at most 9 s once playing; the download watchdog gives up on a stalled line
      if ((ready && (vidDone || skipFilm)) || (loader.classList.contains('play') ? now - tFilm > 9000 : now - tBoot > 45000)) finishLoad();
    } else if ((ready && (now - tFilm > FILM_MS || skipFilm)) || now - tBoot > 10000 + (tFilm - tBoot)) finishLoad();
  }

  scroller.tick(dt);
  const sy = scrollY;
  const dS = sy - lastSY;
  sVel = lerp(sVel, dS / Math.max(dt, 1e-3), damp(8, dt)); lastSY = sy;
  if (Math.abs(sVel) > 30) mqDir = sVel > 0 ? 1 : -1;

  const tb = tabletFrame();
  railFrame(tb);

  // header: hide on scroll down, reveal on scroll up; tint on dark regions
  const goingDown = sVel > 40 && sy > 90, goingUp = sVel < -60;
  if (goingDown && !hdrHidden && !root.classList.contains('menu-open')) { hdrHidden = true; hdr.classList.add('hide'); }
  else if ((goingUp || sy < 50) && hdrHidden) { hdrHidden = false; hdr.classList.remove('hide'); }
  let dark = tb.visible && tb.e > .9;
  root.classList.toggle('on-dark', dark);

  // marquee
  for (const r of rows) {
    if (!r.w || reduce) continue;
    r.x -= r.dir * mqDir * (70 + Math.min(Math.abs(sVel) * .5, 900)) * dt;
    r.x = ((r.x % r.w) - r.w) % r.w;
    r.el.style.transform = `translate3d(${r.x}px,0,0) skewX(${clamp(-sVel * .004, -10, 10) * r.dir}deg)`;
  }

  // magnets / tilt
  for (const m of magnets) { m.x = lerp(m.x, m.tx, damp(10, dt)); m.y = lerp(m.y, m.ty, damp(10, dt)); m.el.style.transform = Math.abs(m.x) + Math.abs(m.y) > .05 ? `translate3d(${m.x}px,${m.y}px,0)` : ''; }
  for (const m of tilts) {
    m.x = lerp(m.x, m.tx, damp(8, dt)); m.y = lerp(m.y, m.ty, damp(8, dt)); m.z = lerp(m.z, m.tz, damp(8, dt));
    if (!m.el.classList.contains('in')) continue;
    const on = Math.abs(m.x) + Math.abs(m.y) + m.z > .02;
    m.el.style.transform = on ? `perspective(1000px) translate3d(0,${(-4 * m.z).toFixed(2)}px,0) rotateX(${m.x.toFixed(3)}deg) rotateY(${m.y.toFixed(3)}deg)` : '';
    m.el.style.setProperty('--rx', m.x.toFixed(3)); m.el.style.setProperty('--ry', m.y.toFixed(3));
  }

  // astronaut pointer → normalized coordinates in the screen rect
  const R = tb.rect, bx = (P.x - R.x) / R.w * 2 - 1, by = -((P.y - R.y) / R.h * 2 - 1);
  const inside = tb.visible && P.has && Math.abs(bx) <= 1 && Math.abs(by) <= 1 && !root.classList.contains('menu-open');
  if (gl) gl.astro.inside = inside;

  // page-wide ink trail + velocity-stretched ring; the ink travels with the page as it scrolls
  if (ink) { if (dS) ink.scroll(dS); if (P.moved && P.has) ink.move(P.x, P.y, P.dx, P.dy, dt); ink.render(dt); }
  R2.x = lerp(R2.x, P.x, damp(16, dt)); R2.y = lerp(R2.y, P.y, damp(16, dt));
  const rvx = (P.x - R2.x), rvy = (P.y - R2.y), rsp = Math.hypot(rvx, rvy);
  R2.s = lerp(R2.s, Math.min(rsp / 60, .9), damp(10, dt)); if (rsp > .5) R2.a = Math.atan2(rvy, rvx);
  ring.style.transform = `translate3d(${R2.x}px,${R2.y}px,0) rotate(${R2.a}rad) scale(${1 + R2.s},${1 - R2.s * .35}) scale(${R2.hot ? 1.5 : 1})`;
  dot.style.transform = `translate3d(${P.x}px,${P.y}px,0)`;
  // cursor bubble — re-test what is under the pointer while the page scrolls beneath it
  if (Math.abs(sVel) > 5 && P.has && now - hitT > 120) { hitT = now; const el = document.elementFromPoint(P.x, P.y); const t = el && el.closest('[data-cursor]'); hoverLabel = t ? t.dataset.cursor : ''; }
  let label = P.has ? hoverLabel : '';
  if (inside) label = gl && gl.hovering ? T.hello : T.drag;
  if (drag.on) label = T.spin;
  C.x = lerp(C.x, P.x, damp(14, dt)); C.y = lerp(C.y, P.y, damp(14, dt));
  cursor.style.left = C.x + 'px'; cursor.style.top = C.y + 'px';
  ring.classList.toggle('hide', !!label || !P.has); dot.style.opacity = P.has ? '' : '0';
  if (label !== C.label) { C.label = label; if (label) cursorLbl.textContent = label; cursor.classList.toggle('show', !!label); }

  // wordmark weight
  // letter centres are measured once (measure()), so no layout is forced here every frame
  if (wmBox.top - sy < innerHeight && wmBox.bottom - sy > 0) for (const l of wmL) {
    const d = Math.hypot(P.x - l.cx, P.y - (l.cy - sy));
    const tw = 480 + 420 * Math.exp(-d * d / (2 * Math.pow(innerWidth * .09, 2)));
    l.w = lerp(l.w, tw, damp(8, dt)); l.el.style.fontWeight = Math.round(l.w); l.el.style.color = l.w > 780 ? 'var(--acc)' : '';
  }

  figsTick(reduce ? 0 : dt);
  nextFrame();
  if (ac && soundOn) lp.frequency.setTargetAtTime(420 + Math.min(Math.abs(sVel), 3000) * .5, ac.currentTime, .2);

  // WebGL stage
  if (gl) {
    const renderA = sy < L.reelTop + L.reelH && !tb.full;
    const renderB = tb.visible;
    // the 3D scene follows a damped copy of the reel progress: fast scrolling and reversing never jump
    reelS += (tb.p - reelS) * damp(7, dt);
    if (renderA || renderB) {
      const out = gl.render(dt, {
        started, scrollY: sy, mx: P.x, my: P.y, dmx: P.dx, dmy: P.dy, mouseMoved: P.moved && P.has, hasMouse: P.has,
        renderA, renderB, rect: R, reelP: reelS, bend: tb.bend, bezel: tb.bezel, bx: clamp(bx, -1.5, 1.5), by: clamp(by, -1.5, 1.5)
      });
      const mapOn = !!out && renderB && out.act3 > .55;
      if (mapOn !== catMap.classList.contains('show')) {
        catMap.classList.toggle('show', mapOn);
        if (mapOn && !palSaid.astro) palSaid.astro = pal.say('astro');
        catEls.forEach(el => { el.tabIndex = mapOn ? 0 : -1; });
      }
      // labels sit under their nodes, pushed apart where they would collide, inside the stage
      if (out && out.act3 > .02) placeCats(out);
    }
  }
  P.dx = P.dy = 0; P.moved = false;
}
requestAnimationFrame(frame);
boot();

// Claude comments on the page once per visit: the guide list, the end of the page
const palSaid = {};
for (const [sel, key, threshold] of [['#guides', 'cards', .25], ['#footer', 'end', .6]]) {
  new IntersectionObserver((es, io) => es.forEach(e => {
    if (!e.isIntersecting || !started || palSaid[key]) return;
    // if Claude is busy talking, the remark waits for the next time the section comes into view
    if ((palSaid[key] = pal.say(key))) io.disconnect();
  }), { threshold }).observe($(sel));
}
