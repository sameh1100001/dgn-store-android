(function () {
  'use strict';

  const KEYS = [
    'dgn_base_comments_v1',
    'dgn_base_video_views_v1',
    'dgn_base_custom_products_v1',
    'dgn_sentinel_report_v1',
    'dgn_studio_ideas_v1',
    'dgn_studio_views_v1',
    'dgn_ai_engine_history_v1'
  ];

  function exportBackup() {
    const payload = {
      app: 'DGN Store',
      exportedAt: new Date().toISOString(),
      data: {}
    };

    KEYS.forEach((k) => {
      try {
        const raw = localStorage.getItem(k);
        if (raw !== null) payload.data[k] = JSON.parse(raw);
      } catch (_) {}
    });

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dgn-backup-${Date.now()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (typeof window.toast === 'function') window.toast('تم تصدير النسخة الاحتياطية 📦');
    return payload;
  }

  function importBackup(jsonText) {
    const parsed = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
    if (!parsed || !parsed.data || typeof parsed.data !== 'object') {
      throw new Error('ملف نسخة احتياطية غير صالح');
    }

    Object.keys(parsed.data).forEach((k) => {
      if (!KEYS.includes(k)) return;
      try {
        localStorage.setItem(k, JSON.stringify(parsed.data[k]));
      } catch (_) {}
    });

    if (window.DGN_LOADER && typeof window.DGN_LOADER.sync === 'function') {
      window.DGN_LOADER.sync();
    } else if (window.DGN_BASE && typeof window.DGN_BASE.sync === 'function') {
      window.DGN_BASE.sync();
    }

    if (typeof window.toast === 'function') window.toast('تمت استعادة النسخة الاحتياطية ✅');
    return true;
  }

  function status() {
    return {
      loader: Boolean(window.DGN_LOADER),
      base: Boolean(window.DGN_BASE),
      sentinel: Boolean(window.DGN_SENTINEL),
      studio: Boolean(window.DGN_STUDIO),
      aiEngine: Boolean(window.DGN_AI_ENGINE),
      catalogCount: Array.isArray(window.ALL) ? window.ALL.length : 0,
      sentinelReport:
        window.DGN_SENTINEL && typeof window.DGN_SENTINEL.getReport === 'function'
          ? window.DGN_SENTINEL.getReport()
          : null
    };
  }

  function injectMenuButton() {
    const menu = document.getElementById('moreMenu');
    if (!menu || document.getElementById('dgnBackupMenuBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'dgnBackupMenuBtn';
    btn.className = 'ditem';
    btn.type = 'button';
    btn.textContent = '📦 تصدير نسخة احتياطية (JSON)';
    btn.addEventListener('click', () => {
      if (typeof window.closeMoreMenu === 'function') window.closeMoreMenu();
      exportBackup();
    });
    menu.appendChild(btn);
  }

  window.DGN_BRIDGE = {
    version: '1.0.0',
    status,
    exportBackup,
    importBackup
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(injectMenuButton, 600));
  } else {
    setTimeout(injectMenuButton, 600);
  }
})();
