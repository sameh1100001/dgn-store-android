(function () {
  'use strict';

  function fixFloatingBotSpacing() {
    const styleId = 'dgn-ui-polish-style';
    if (document.getElementById(styleId)) return;

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      /* إبعاد المحتوى السفلي عن زر الروبوت العائم وشريط التنقل */
      body {
        padding-bottom: 88px !important;
      }
      /* تصغير أو إزاحة الروبوت العائم قليلاً لعدم تغطية النصوص */
      [class*="bot"], [id*="bot"], .fab-bot, .ai-fab {
        bottom: 76px !important;
        left: 12px !important;
        transform: scale(0.86);
        transform-origin: bottom left;
        z-index: 40 !important;
      }
      /* تحسين تمرير شريط الكوبونات العلوي على الشاشات الضيقة */
      .top-coupons, .coupon-bar, .promo-strip {
        overflow-x: auto !important;
        white-space: nowrap !important;
        scrollbar-width: none;
        gap: 6px !important;
      }
      .top-coupons::-webkit-scrollbar,
      .coupon-bar::-webkit-scrollbar,
      .promo-strip::-webkit-scrollbar {
        display: none;
      }
      /* توحيد عرض أزرار عجلة الحظ وهدية اليوم */
      .hero-actions, .perk-btns {
        display: flex !important;
        flex-wrap: wrap !important;
        gap: 8px !important;
      }
    `;
    document.head.appendChild(style);
  }

  function syncCountsAndSanity() {
    const list = Array.isArray(window.ALL) ? window.ALL : [];
    if (!list.length) return;

    // تصحيح تصنيف واضح في الصور (إيقاف تشغيل السيارات -> سيارات)
    list.forEach((item) => {
      if (!item || !item.title) return;
      if (item.title.includes('السيارات') && item.cat === 'الرياضة') {
        item.cat = 'سيارات وإكسسوارات';
      }
    });

    // توحيد نص عدد العروض لو كان هناك فرق ظاهر
    const total = list.length;
    document.querySelectorAll('*').forEach((el) => {
      if (el.children.length === 0 && /الترند والعروض \(\d+\s*عرض\)/.test(el.textContent || '')) {
        el.textContent = `🔥 الترند والعروض (${total} عرض)`;
      }
    });
  }

  function boot() {
    fixFloatingBotSpacing();
    syncCountsAndSanity();

    const obs = new MutationObserver(() => {
      syncCountsAndSanity();
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    setTimeout(boot, 300);
  }
})();
