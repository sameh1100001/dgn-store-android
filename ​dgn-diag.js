(function () {
  'use strict';

  function runCheck() {
    const modules = {
      loader: Boolean(window.DGN_LOADER),
      base: Boolean(window.DGN_BASE),
      sentinel: Boolean(window.DGN_SENTINEL),
      studio: Boolean(window.DGN_STUDIO),
      aiEngine: Boolean(window.DGN_AI_ENGINE),
      bridge: Boolean(window.DGN_BRIDGE)
    };

    const dom = {
      hasHeader: Boolean(document.querySelector('header.topbar .tb, header .tb')),
      hasBrand: Boolean(document.querySelector('.brand')),
      hasLabsBtn: Boolean(document.getElementById('dgnLabsBaseBtn')),
      hasMoreMenu: Boolean(document.getElementById('moreMenu')),
      hasDisclosure: Boolean(document.getElementById('dgnLoaderDisclosure'))
    };

    const catalogCount = Array.isArray(window.ALL) ? window.ALL.length : 0;
    const missingModules = Object.keys(modules).filter((k) => !modules[k]);

    const sentinelReport =
      window.DGN_SENTINEL && typeof window.DGN_SENTINEL.getReport === 'function'
        ? window.DGN_SENTINEL.getReport()
        : null;

    return {
      ok: missingModules.length === 0 && dom.hasHeader && catalogCount > 0,
      checkedAt: new Date().toISOString(),
      catalogCount,
      modules,
      missingModules,
      dom,
      sentinelFixes: sentinelReport ? sentinelReport.fixesCount : 0,
      sentinelWarnings: sentinelReport ? sentinelReport.warningsCount : 0
    };
  }

  function toTextReport() {
    const r = runCheck();
    const lines = [
      `DGN Diag — الحالة: ${r.ok ? 'سليم ✅' : 'يحتاج مراجعة ⚠️'}`,
      `العروض: ${r.catalogCount}`,
      `الطبقات الناقصة: ${r.missingModules.length ? r.missingModules.join(', ') : 'لا يوجد'}`,
      `إصلاحات الحارس: ${r.sentinelFixes} | تنبيهات: ${r.sentinelWarnings}`,
      `الهيدر: ${r.dom.hasHeader ? 'OK' : 'NO'} | زر المختبر: ${r.dom.hasLabsBtn ? 'OK' : 'NO'} | الإفصاح: ${r.dom.hasDisclosure ? 'OK' : 'NO'}`
    ];
    return lines.join('\n');
  }

  function copyReport() {
    const text = toTextReport();
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    if (typeof window.toast === 'function') window.toast('تم نسخ تقرير التشخيص 📋');
    return text;
  }

  function injectMenuButton() {
    const menu = document.getElementById('moreMenu');
    if (!menu || document.getElementById('dgnDiagMenuBtn')) return;

    const btn = document.createElement('button');
    btn.id = 'dgnDiagMenuBtn';
    btn.className = 'ditem';
    btn.type = 'button';
    btn.textContent = '🩺 نسخ تقرير التشخيص';
    btn.addEventListener('click', () => {
      if (typeof window.closeMoreMenu === 'function') window.closeMoreMenu();
      copyReport();
    });
    menu.appendChild(btn);
  }

  window.DGN_DIAG = {
    version: '1.0.0',
    run: runCheck,
    text: toTextReport,
    copy: copyReport
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      [700, 1800, 3200].forEach((d) => setTimeout(injectMenuButton, d));
    });
  } else {
    [700, 1800, 3200].forEach((d) => setTimeout(injectMenuButton, d));
  }
})();
