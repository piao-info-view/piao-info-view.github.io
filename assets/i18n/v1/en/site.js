(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* toast */
  const toastEl = $('#toast'); let tt;
  const toast = msg => { if (!toastEl) return; toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('show'), 2200); };
  window.siteToast = toast;

  /* menu */
  const mb = $('.menu-btn'), nav = $('#topnav');
  if (mb && nav) mb.addEventListener('click', () => { const o = mb.getAttribute('aria-expanded') !== 'true'; mb.setAttribute('aria-expanded', String(o)); mb.setAttribute('aria-label', o ? "Close navigation" : "Open navigation"); nav.classList.toggle('open', o); });

  /* copy */
  async function copyText(text, btn) {
    try { await navigator.clipboard.writeText(text); }
    catch (_) { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); }
    if (btn) { btn.classList.add('ok'); const s = btn.querySelector('span'); const old = s ? s.textContent : ''; if (s) s.textContent = "Copied"; setTimeout(() => { btn.classList.remove('ok'); if (s) s.textContent = old; }, 1600); }
    toast("Copied to clipboard");
  }
  $$('pre').forEach(pre => {
    if (pre.closest('.pre-wrap')) return;
    const w = document.createElement('div'); w.className = 'pre-wrap'; pre.parentNode.insertBefore(w, pre); w.appendChild(pre);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'copy-btn'; b.innerHTML = '<span></span>'; b.firstChild.textContent = pre.dataset.copyLabel || "Copy this content";
    b.addEventListener('click', () => copyText((pre.querySelector('code') || pre).innerText.replace(/\n$/, ''), b)); w.appendChild(b);
  });
  $$('[data-copy]').forEach(b => b.addEventListener('click', () => copyText(b.dataset.copy, b)));

  /* tabs + choice cards */
  function setTab(box, i) {
    $$(':scope > .vtabs-bar > .vtab', box).forEach(t => { const on = t.dataset.i === String(i); t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)); });
    $$(':scope > .vpanel', box).forEach(p => { p.hidden = p.dataset.i !== String(i); });
  }
  $$('.vtabs').forEach(box => $$(':scope > .vtabs-bar > .vtab', box).forEach(t => t.addEventListener('click', () => setTab(box, t.dataset.i))));
  $$('.choice-cards').forEach(cc => $$('.choice', cc).forEach(c => c.addEventListener('click', () => {
    $$('.choice', cc).forEach(x => x.classList.toggle('on', x === c));
    const box = cc.dataset.for && document.getElementById(cc.dataset.for);
    if (box) setTab(box, c.dataset.i);
  })));

  /* migration route filter */
  const picker = $('#route-picker');
  if (picker) {
    const apply = () => {
      const src = ($('input[name=m-src]:checked') || {}).value || 'code';
      const os = ($('input[name=m-os]:checked') || {}).value || 'windows';
      $('#m-os-field').hidden = src === 'files';
      $$('[data-src]').forEach(el => { el.hidden = el.dataset.src !== src; });
      $$('[data-os]').forEach(el => { el.hidden = el.dataset.os !== os; });
    };
    $$('input', picker).forEach(i => i.addEventListener('change', apply)); apply();
  }

  /* lightbox */
  const lb = $('#lightbox'), stage = $('#lb-stage'), cap = $('#lb-cap');
  let lastFocus = null;
  function openLB(el) {
    const media = el.querySelector('img, svg');
    if (!media || !lb) return;
    stage.innerHTML = ''; const c = media.cloneNode(true); c.removeAttribute('loading'); stage.appendChild(c);
    const fig = el.closest('figure'); const fc = fig && fig.querySelector('figcaption');
    cap.textContent = fc ? (fc.querySelector('strong') || fc).textContent.trim() : (media.getAttribute('alt') || media.getAttribute('aria-label') || '');
    lastFocus = document.activeElement; lb.hidden = false; document.body.style.overflow = 'hidden'; $('.lb-close', lb).focus();
  }
  function closeLB() { if (!lb || lb.hidden) return; lb.hidden = true; stage.innerHTML = ''; document.body.style.overflow = ''; lastFocus && lastFocus.focus(); }
  $$('[data-zoom]').forEach(z => { z.addEventListener('click', () => openLB(z)); z.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLB(z); } }); });
  $$('.prose figure img').forEach(img => { if (img.closest('[data-zoom]')) return; img.style.cursor = 'zoom-in'; img.addEventListener('click', () => openLB(img.parentElement)); });
  if (lb) { lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('.lb-close')) closeLB(); }); document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLB(); }); }

  /* reveal */
  const rv = $$('.reveal');
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add('in'));
  setTimeout(() => rv.forEach(el => el.classList.add('in')), 4000);

  /* spotlight + cursor glow */
  if (!reduced && matchMedia('(hover:hover)').matches) {
    const glow = $('.cursor-glow');
    let raf = 0, mx = 0, my = 0;
    document.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (glow) { glow.style.setProperty('--x', mx + 'px'); glow.style.setProperty('--y', my + 'px'); } }); }, { passive: true });
    $$('.spot').forEach(c => c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }, { passive: true }));
  }

  /* scroll spy + progress */
  const steps = $$('.step[data-step]');
  const links = $$('.side-nav a[data-step]');
  const rp = $('.read-progress i'), sb = $('.side-bar i'), cur = $('.side-count .cur');
  let ticking = false;
  function onScroll() {
    ticking = false;
    const h = document.documentElement; const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    if (rp) rp.style.setProperty('--p', Math.min(1, p).toFixed(4));
    if (!steps.length) return;
    let idx = 0; const y = innerHeight * 0.3;
    steps.forEach((s, i) => { if (s.getBoundingClientRect().top <= y) idx = i; });
    links.forEach((a, i) => { a.classList.toggle('on', i === idx); a.classList.toggle('done', i < idx); });
    if (sb) sb.parentElement.style.setProperty('--sp', ((idx + 1) / steps.length).toFixed(4)), sb.style.setProperty('--sp', ((idx + 1) / steps.length).toFixed(4));
    if (cur) cur.textContent = idx + 1;
    const act = links[idx];
    if (act && act.dataset.idx !== 'x') {
      const navEl = act.closest('.side-nav');
      if (navEl && navEl.scrollWidth > navEl.clientWidth) { const l = act.parentElement.offsetLeft - 16; if (Math.abs(navEl.scrollLeft - l) > 40) navEl.scrollTo({ left: l, behavior: reduced ? 'auto' : 'smooth' }); }
    }
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* count-up */
  $$('[data-count]').forEach(el => {
    const t = +el.dataset.count; if (reduced || !t) return; let s = null;
    const step = ts => { s = s || ts; const k = Math.min(1, (ts - s) / 1200); el.textContent = Math.round(t * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    el.textContent = '0'; requestAnimationFrame(step);
  });
})();
