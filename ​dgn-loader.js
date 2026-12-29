(function () {
  'use strict';

  const SCRIPTS = [
    './dgn-base.js',
    './dgn-sentinel.js',
    './dgn-studio.js',
    './dgn-ai-engine.js'
  ];

  const DISCLOSURE_TEXT =
    'إفصاح العمولة: قد يحصل DGN Store على عمولة عند الشراء عبر روابط الشركاء (أمازون dgnstore06-21، جوميا JForce، وأكواد نون FTFTU / WOZXS / OMKJP) دون زيادة على السعر المعلن. يُحفظ التفاعل محلياً على جهازك.';

  function ensureFooterDisclosure() {
    if (document.getElementById('dgnLoaderDisclosure')) return;

    const target =
      document.querySelector('footer') ||
      document.querySelector('.footer') ||
      document.body;
    if (!target) return;

    const box = document.createElement('div');
    box.id = 'dgnLoaderDisclosure';
    box.setAttribute('role', 'note');
    box.style.cssText =
      'margin:12px auto 18px;max-width:960px;padding:10px 14px;border-radius:12px;' +
      'background:rgba(21,12,43,.88);border:1px solid rgba(255,215,0,.35);' +
      'color:#e2e8f0;font-size:11.5px;line-height:1.6;text-align:center;direction:rtl';
    box.textContent = DISCLOSURE_TEXT;

    if (target === document.body) {
      document.body.appendChild(box);
    } else {
      target.appendChild(box);
    }
  }

  function loadScriptSequentially(index) {
    if (index >= SCRIPTS.length) {
      ensureFooterDisclosure();
      syncAll();
      return;
    }

    const src = SCRIPTS[index];
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      loadScriptSequentially(index + 1);
      return;
    }

    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    s.onload = () => loadScriptSequentially(index + 1);
    s.onerror = () => loadScriptSequentially(index + 1);
    document.body.appendChild(s);
  }

  function syncAll() {
    if (window.DGN_BASE && typeof window.DGN_BASE.sync === 'function') {
      try {
        window.DGN_BASE.sync();
      } catch (_) {}
    }
    if (window.DGN_SENTINEL && typeof window.DGN_SENTINEL.tour === 'function') {
      try {
        window.DGN_SENTINEL.tour();
      } catch (_) {}
    }
  }

  window.DGN_LOADER = {
    version: '1.0.0',
    scripts: SCRIPTS.slice(),
    disclosure: DISCLOSURE_TEXT,
    sync: syncAll
  };

  function boot() {
    ensureFooterDisclosure();
    loadScriptSequentially(0);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
