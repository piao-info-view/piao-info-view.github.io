/* Static, first-party language routes. This script performs no translation or external requests. */
(() => {
  'use strict';
  const languages = ['en', 'zh-CN'];
  const prefixes = languages.filter(language => language !== 'en');

  function basePath(pathname) {
    for (const prefix of prefixes) {
      if (pathname === '/' + prefix) return '/';
      if (pathname.startsWith('/' + prefix + '/')) return pathname.slice(prefix.length + 1);
    }
    return pathname.startsWith('/') ? pathname : '/' + pathname;
  }

  function setup() {
    const select = document.getElementById('site-language');
    if (!select || select.dataset.languageReady === 'true') return;
    select.dataset.languageReady = 'true';

    const sync = () => {
      const current = document.documentElement.lang;
      if (languages.includes(current)) select.value = current;
    };
    sync();
    // Browsers can restore a form's old selection when navigating back.
    window.addEventListener('pageshow', sync);

    select.addEventListener('change', () => {
      const language = select.value;
      if (!languages.includes(language)) { sync(); return; }
      try { localStorage.setItem('mzl-language', language); } catch (_) {}
      const destination = new URL(window.location.href);
      const route = basePath(destination.pathname);
      destination.pathname = language === 'en' ? route : '/' + language + route;
      // Using the current URL preserves the query string and section anchor.
      if (destination.href !== window.location.href) window.location.assign(destination.href);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, { once: true });
  else setup();
})();
