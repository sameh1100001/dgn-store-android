(function () {
  if (window.__DGN_LABS_ENTRY_LOADED__) return;
  window.__DGN_LABS_ENTRY_LOADED__ = true;

  const LABS_URL = './labs/';
  const LABEL = '🧪 مختبر DGN المجتمعي';

  function injectStyle() {
    if (document.getElementById('dgn-labs-entry-style')) return;
    const style = document.createElement('style');
    style.id = 'dgn-labs-entry-style';
    style.textContent = `
      .dgn-labs-link {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 11px 14px;
        margin: 6px 0;
        border-radius: 10px;
        background: linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(59, 130, 246, 0.16));
        border: 1px solid rgba(245, 158, 11, 0.55);
        color: #f8fafc;
        text-decoration: none;
        font-weight: 700;
        font-size: 0.92rem;
      }
      .dgn-labs-link::after {
        content: '←';
        font-size: 0.9rem;
        opacity: 0.9;
      }
    `;
    document.head.appendChild(style);
  }

  function findMenuContainer() {
    const candidates = Array.from(document.querySelectorAll('nav, aside, ul, div'));
    for (const el of candidates) {
      const text = (el.textContent || '').trim();
      if (!text.includes('بوابة V54 وفحص الصفحات')) continue;
      if (text.length > 2500) continue;
      const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      if (rect && rect.height === 0 && !el.closest('[hidden]')) continue;
      if (el.querySelector('button, a')) return el;
    }
    return null;
  }

  function injectLink() {
    if (document.querySelector('a[data-dgn-labs-entry="1"]')) return true;
    const container = findMenuContainer();
    if (!container) return false;

    const link = document.createElement('a');
    link.href = LABS_URL;
    link.textContent = LABEL;
    link.className = 'dgn-labs-link';
    link.setAttribute('data-dgn-labs-entry', '1');

    container.insertBefore(link, container.firstChild);
    return true;
  }

  function init() {
    injectStyle();
    if (injectLink()) return;

    const observer = new MutationObserver(() => {
      if (injectLink()) observer.disconnect();
    });
    observer.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true
    });

    setTimeout(() => observer.disconnect(), 15000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
