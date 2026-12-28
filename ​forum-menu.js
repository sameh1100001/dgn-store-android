/* DGN STORE V54 - Independent Forum Menu (⋮) - Root Ready */
(function () {
  const MENU_SECTIONS = [
    { label: '🛍️ المتجر والرئيسية', path: 'index.html' },
    { label: '🔥 عروض وأكواد اليوم', path: 'deals.html' },
    { label: '🔎 البحث الذكي', path: 'search.html' },
    { label: '💰 أقل سعر والمقارنات', path: 'lowest-price.html' },
    { label: '📦 الموردون', path: 'suppliers.html' },
    { divider: true },
    { label: '🎁 المكافآت اليومية', path: 'rewards.html', accent: true },
    { label: '🎮 الألعاب والتحديات', path: 'games.html' },
    { label: '👛 المحفظة', path: 'wallet.html' },
    { label: '👤 حسابي والرتبة', path: 'profile.html' },
    { label: '💬 المنتدى وحرية التعبير', path: 'community.html' },
    { label: '🎵 أغنية البداية', path: 'music.html' },
    { divider: true },
    { label: '❓ الدعم والمساعدة', path: 'support.html' },
    { label: '🔐 تسجيل الدخول', path: 'login.html' },
    { label: '🛡️ لوحة الإدارة', path: 'admin.html', accent: true }
  ];

  function injectStyles() {
    if (document.getElementById('dgn-forum-menu-css')) return;
    const style = document.createElement('style');
    style.id = 'dgn-forum-menu-css';
    style.textContent = `
      .dgn-menu-wrap { position: relative; display: inline-flex; align-items: center; }
      .dgn-dots-btn {
        background: transparent; border: 1px solid #334155; color: #f8fafc;
        font-size: 1.4rem; padding: 2px 10px; border-radius: 8px; cursor: pointer; line-height: 1.1;
      }
      .dgn-forum-dropdown {
        position: absolute; left: 0; top: 42px; width: 245px;
        background: #1e293b; border: 1px solid #334155;
        border-radius: 12px; padding: 8px; z-index: 9999;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.45);
      }
      .dgn-forum-dropdown a {
        display: block; padding: 10px 12px; color: #f8fafc;
        text-decoration: none; border-radius: 8px; font-size: 0.9rem;
      }
      .dgn-forum-dropdown a:hover { background: #334155; color: #f59e0b; }
      .dgn-forum-dropdown hr { border: none; border-top: 1px solid #334155; margin: 6px 0; }
    `;
    document.head.appendChild(style);
  }

  function mountMenu() {
    injectStyles();
    const mountPoint = document.getElementById('dgn-menu-slot') || document.querySelector('.topbar') || document.body;
    if (!mountPoint || document.getElementById('dgn-menu-wrap')) return;

    const wrap = document.createElement('div');
    wrap.id = 'dgn-menu-wrap';
    wrap.className = 'dgn-menu-wrap';

    const btn = document.createElement('button');
    btn.className = 'dgn-dots-btn';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'أقسام المنتدى');
    btn.textContent = '⋮';

    const dropdown = document.createElement('div');
    dropdown.id = 'dgn-forum-dropdown';
    dropdown.className = 'dgn-forum-dropdown';
    dropdown.hidden = true;

    dropdown.innerHTML = MENU_SECTIONS.map(item => {
      if (item.divider) return '<hr>';
      const colorStyle = item.accent ? 'style="color:#f59e0b;"' : '';
      return `<a href="${encodeURI(item.path)}" ${colorStyle}>${item.label}</a>`;
    }).join('');

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.hidden = !dropdown.hidden;
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#dgn-menu-wrap')) {
        dropdown.hidden = true;
      }
    });

    wrap.appendChild(btn);
    wrap.appendChild(dropdown);
    mountPoint.appendChild(wrap);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountMenu);
  } else {
    mountMenu();
  }
})();
