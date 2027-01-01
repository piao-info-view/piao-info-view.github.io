/* MUZHILI: "New tutorial" notice. Reads /assets/data/latest-tutorial.json, shows a small dismissible
   pop-up for the newest tutorial on every page (once per tutorial, for 30 days after it goes live). */
(function () {
  'use strict';
  var KEY = 'mz-new-tutorial-seen';
  var LANGS = ['zh-CN'];
  function seen() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function mark(slug) { try { localStorage.setItem(KEY, slug); } catch (e) {} }
  function pick(map, lang) { return (map && (map[lang] || map.en)) || ''; }

  var stamp = Math.floor(Date.now() / 600000); // refresh at most every 10 minutes
  fetch('/assets/data/latest-tutorial.json?t=' + stamp, { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { if (d && d.slug) show(d); })
    .catch(function () {});

  function show(d) {
    if (seen() === d.slug) return;
    var age = (Date.now() - Date.parse(d.date + 'T00:00:00Z')) / 864e5;
    if (!(age >= -1 && age <= (d.days || 30))) return;
    if (location.pathname.indexOf('/guides/' + d.slug + '/') !== -1) { mark(d.slug); return; }

    var htmlLang = (document.documentElement.getAttribute('lang') || 'en');
    var lang = LANGS.indexOf(htmlLang) !== -1 ? htmlLang : (LANGS.filter(function (l) { return htmlLang.indexOf(l.slice(0, 2)) === 0; })[0] || 'en');
    var prefix = location.pathname.indexOf('/' + lang + '/') === 0 ? '/' + lang : '';
    var href = prefix + '/guides/' + d.slug + '/';
    var ui = (d.ui && (d.ui[lang] || d.ui.en)) || {};
    var title = pick(d.title, lang);
    if (!title) return;

    var css = '.mz-new{position:fixed;left:20px;bottom:20px;z-index:2147480000;display:flex;align-items:center;gap:14px;' +
      'max-width:380px;padding:12px 40px 12px 12px;border-radius:16px;background:#fbfaf6;color:#14161a;' +
      'border:1px solid rgba(20,22,26,.12);box-shadow:0 18px 48px rgba(20,22,26,.18),0 2px 6px rgba(20,22,26,.08);' +
      'font:14px/1.4 "Inter var",Inter,-apple-system,"Segoe UI","Hiragino Sans","Apple SD Gothic Neo","Microsoft YaHei",sans-serif;' +
      'opacity:0;transform:translateY(16px);transition:opacity .45s cubic-bezier(.22,1,.36,1),transform .45s cubic-bezier(.22,1,.36,1)}' +
      '.mz-new.on{opacity:1;transform:none}' +
      '.mz-new img{flex:0 0 auto;width:88px;height:55px;object-fit:cover;border-radius:9px;border:1px solid rgba(20,22,26,.08);background:#eee}' +
      '.mz-new-b{min-width:0;display:flex;flex-direction:column;gap:3px}' +
      '.mz-new-l{display:inline-flex;align-items:center;gap:6px;font:600 10.5px/1.2 "Geist Mono",ui-monospace,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase;color:#c2541a}' +
      '.mz-new-l i{width:7px;height:7px;border-radius:50%;background:#ff8a3d;box-shadow:0 0 0 0 rgba(255,138,61,.6);animation:mzp 1.8s infinite}' +
      '.mz-new-t{font-weight:600;color:#14161a;text-decoration:none;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
      '.mz-new-t:hover{text-decoration:underline}' +
      '.mz-new-go{font-size:12.5px;font-weight:600;color:#2a7f86;text-decoration:none}' +
      '.mz-new-go:hover{text-decoration:underline}' +
      '.mz-new-x{position:absolute;top:8px;right:8px;width:28px;height:28px;border:0;border-radius:50%;background:transparent;color:#5c6068;font-size:18px;line-height:1;cursor:pointer}' +
      '.mz-new-x:hover,.mz-new-x:focus-visible{background:rgba(20,22,26,.07);color:#14161a;outline:none}' +
      '@keyframes mzp{0%{box-shadow:0 0 0 0 rgba(255,138,61,.6)}70%{box-shadow:0 0 0 7px rgba(255,138,61,0)}100%{box-shadow:0 0 0 0 rgba(255,138,61,0)}}' +
      '@media (max-width:560px){.mz-new{left:12px;right:12px;bottom:12px;max-width:none}.mz-new img{width:72px;height:45px}}' +
      /* on the homepage Claude lives along the bottom-left: keep clear of it (bottom-right; on phones just under the header) */
      '.mz-new.mz-pal{left:auto;right:20px}' +
      '@media (max-width:560px){.mz-new.mz-pal{left:12px;right:12px;bottom:auto;top:calc(env(safe-area-inset-top,0px) + 66px);transform:translateY(-16px)}.mz-new.mz-pal.on{transform:none}}' +
      '@media (prefers-reduced-motion:reduce){.mz-new{transition:none}.mz-new-l i{animation:none}}';
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'mz-new'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite');
    function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
    if (d.thumb) { var im = el('img'); im.src = d.thumb; im.alt = ''; im.loading = 'lazy'; box.appendChild(im); }
    var b = el('div', 'mz-new-b');
    var l = el('span', 'mz-new-l'); l.appendChild(el('i')); l.appendChild(document.createTextNode(ui.label || 'New tutorial'));
    var t = el('a', 'mz-new-t', title); t.href = href;
    var go = el('a', 'mz-new-go', (ui.read || 'Read it now') + ' →'); go.href = href;
    b.appendChild(l); b.appendChild(t); b.appendChild(go); box.appendChild(b);
    var x = el('button', 'mz-new-x', '×'); x.type = 'button'; x.setAttribute('aria-label', ui.dismiss || 'Dismiss');
    box.appendChild(x);
    function close() { mark(d.slug); box.classList.remove('on'); setTimeout(function () { box.remove(); }, 500); }
    x.addEventListener('click', close);
    t.addEventListener('click', function () { mark(d.slug); });
    go.addEventListener('click', function () { mark(d.slug); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.isConnected) close(); });

    // wait until the opening (video, dragon flight) is over, then slide in
    var tries = 0;
    (function wait() {
      if (++tries < 80 && document.querySelector('#loader,.dragon-cv,.dragon-rider')) return setTimeout(wait, 400);
      setTimeout(function () {
        if (document.querySelector('.pal')) box.classList.add('mz-pal');
        document.body.appendChild(box);
        requestAnimationFrame(function () { requestAnimationFrame(function () { box.classList.add('on'); }); });
      }, tries > 1 ? 900 : 1400);
    })();
  }
})();
