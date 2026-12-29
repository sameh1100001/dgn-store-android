(function () {
  'use strict';

  const STORAGE_KEY = 'dgn_sentinel_report_v1';
  const AMAZON_TAG = 'dgnstore06-21';
  const JFORCE_URL = 'https://jforce.jumia.com.eg/';

  const state = {
    version: '1.0.0',
    lastScanAt: null,
    toursCount: 0,
    fixes: [],
    warnings: [],
    legalChecklist: []
  };

  function safeReadReport() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function saveReport() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          lastScanAt: state.lastScanAt,
          toursCount: state.toursCount,
          fixesCount: state.fixes.length,
          warningsCount: state.warnings.length,
          legalChecklist: state.legalChecklist
        })
      );
    } catch (_) {}
  }

  function logFix(type, detail) {
    state.fixes.push({ type, detail, at: new Date().toISOString() });
  }

  function logWarning(type, detail) {
    state.warnings.push({ type, detail, at: new Date().toISOString() });
  }

  // 1) التجول وفحص الصور وإصلاح المكسور منها
  function patrolImages() {
    const imgs = Array.from(document.querySelectorAll('img'));
    imgs.forEach((img, idx) => {
      const isBroken = img.complete && img.naturalWidth === 0;
      if (isBroken || !img.getAttribute('src')) {
        const card = img.closest('.card, .tcard, .reel-card');
        const id = (card && card.dataset && card.dataset.id) || `img_${idx}`;
        const cat = (card && card.querySelector('.ctag') && card.querySelector('.ctag').textContent.trim()) || 'عروض عامة';

        let replacement = '';
        if (window.DGN_SMART_HUB && typeof window.DGN_SMART_HUB.pickImage === 'function') {
          replacement = window.DGN_SMART_HUB.pickImage(cat, id, '');
        } else if (typeof window.fallbackImg === 'function') {
          replacement = window.fallbackImg(cat, id);
        }

        if (replacement && img.src !== replacement) {
          img.src = replacement;
          logFix('image_repair', `تم إصلاح صورة مكسورة (${id})`);
        } else {
          logWarning('image_broken', `صورة تعذر إصلاحها (${id})`);
        }
      }

      if (!img.getAttribute('loading')) {
        img.setAttribute('loading', 'lazy');
      }
    });
  }

  // 2) التجول وفحص روابط العمولة والصفحات
  function patrolLinks() {
    const anchors = Array.from(document.querySelectorAll('a[href]'));
    anchors.forEach((a) => {
      const href = (a.getAttribute('href') || '').trim();
      if (!href || href === '#' || href.toLowerCase().startsWith('javascript:')) {
        a.setAttribute('href', JFORCE_URL);
        logFix('link_repair', 'تحويل رابط فارغ إلى JForce');
        return;
      }

      if (href.includes('jumia.com.eg/ar/')) {
        const title = (a.closest('.card')?.querySelector('.title')?.textContent || '').trim();
        const fallback = title
          ? `https://www.amazon.eg/s?k=${encodeURIComponent(title)}&tag=${AMAZON_TAG}`
          : JFORCE_URL;
        a.setAttribute('href', fallback);
        logFix('affiliate_link', 'استبدال رابط جوميا غير المباشر برابط آمن');
      }

      if (/^https?:\/\//i.test(href) && a.getAttribute('target') === '_blank') {
        const rel = a.getAttribute('rel') || '';
        if (!rel.includes('noopener') || !rel.includes('noreferrer')) {
          a.setAttribute('rel', 'noopener noreferrer sponsored');
          logFix('link_rel', 'إضافة noopener noreferrer sponsored');
        }
      }
    });
  }

  // 3) التأكد من وجود أساس المتجر وزر المختبر والمزامنة
  function patrolBaseIntegration() {
    if (window.DGN_BASE && typeof window.DGN_BASE.sync === 'function') {
      try {
        window.DGN_BASE.sync();
      } catch (_) {}
    } else if (!document.getElementById('dgnLabsBaseBtn')) {
      logWarning('missing_labs_btn', 'زر مختبر DGN المجتمعي غير ظاهر بعد');
    }

    if (typeof window.hydrateV55Catalog === 'function') {
      try {
        window.hydrateV55Catalog();
      } catch (_) {}
    }
  }

  // 4) فحص جاهزية الإجراءات/الإقرارات القانونية (تنبيه + مسودة للمراجعة)
  function auditLegalReadiness() {
    const hasPrivacyLink = Boolean(document.querySelector('a[href*="privacy"], a[href*="خصوصية"]'));
    const hasTermsLink = Boolean(document.querySelector('a[href*="terms"], a[href*="شروط"]'));
    const hasDisclosureText = /عمولة|affiliate|إعلان|sponsored|dgnstore06-21/i.test(document.body.innerText || '');
    const hasStorageNotice = Boolean(localStorage.getItem('dgn_v55') || localStorage.getItem('dgn_base_comments_v1'));

    state.legalChecklist = [
      {
        item: 'إفصاح العمولة والإعلانات (Amazon / Jumia / Noon)',
        ok: hasDisclosureText,
        note: hasDisclosureText ? 'موجود في الصفحة' : 'أضف نص إفصاح واضح عن روابط العمولة'
      },
      {
        item: 'رابط أو صفحة سياسة الخصوصية',
        ok: hasPrivacyLink,
        note: hasPrivacyLink ? 'موجود' : 'أضف صفحة/رابط سياسة الخصوصية'
      },
      {
        item: 'رابط أو صفحة الشروط والأحكام',
        ok: hasTermsLink,
        note: hasTermsLink ? 'موجود' : 'أضف صفحة/رابط الشروط والأحكام'
      },
      {
        item: 'إشعار التخزين المحلي (localStorage / IndexedDB)',
        ok: hasStorageNotice,
        note: 'يُستخدم لحفظ السلة والمفضلة والتعليقات محلياً'
      }
    ];

    state.legalChecklist.forEach((entry) => {
      if (!entry.ok) {
        logWarning('legal_gap', `${entry.item}: ${entry.note}`);
      }
    });
  }

  function buildLegalDraft() {
    return [
      'إفصاح العمولة والشفافية (مسودة للمراجعة):',
      `قد يحصل المتجر على عمولة عند الشراء عبر روابط الشركاء (مثل أمازون بتاج ${AMAZON_TAG} أو جوميا JForce أو أكواد الخصم) دون زيادة على السعر المعلن من المتجر المصدر.`,
      'الخصوصية والتخزين المحلي: يتم حفظ التفضيلات والسلة والتعليقات محلياً على جهاز المستخدم.',
      'ملاحظة: راجع المتطلبات النظامية والضريبية المحلية في بلدك قبل الإطلاق التجاري الرسمي.'
    ].join('\n');
  }

  // 5) جولة كاملة
  function tour() {
    state.fixes = [];
    state.warnings = [];
    state.toursCount += 1;
    state.lastScanAt = new Date().toISOString();

    patrolBaseIntegration();
    patrolImages();
    patrolLinks();
    auditLegalReadiness();
    saveReport();

    return getReport();
  }

  function getReport() {
    return {
      version: state.version,
      toursCount: state.toursCount,
      lastScanAt: state.lastScanAt,
      fixesCount: state.fixes.length,
      warningsCount: state.warnings.length,
      fixes: state.fixes.slice(-30),
      warnings: state.warnings.slice(-30),
      legalChecklist: state.legalChecklist
    };
  }

  // تجول خفيف دوري عند عودة التبويب للواجهة
  let observerTimer = null;
  function scheduleLightPatrol() {
    clearTimeout(observerTimer);
    observerTimer = setTimeout(() => {
      patrolImages();
      patrolLinks();
    }, 600);
  }

  function startSentinel() {
    tour();

    if (window.MutationObserver && document.body) {
      const mo = new MutationObserver(scheduleLightPatrol);
      mo.observe(document.body, { childList: true, subtree: true });
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        patrolImages();
        patrolLinks();
      }
    });
  }

  window.DGN_SENTINEL = {
    tour,
    getReport,
    getSavedSummary: safeReadReport,
    getLegalDraft: buildLegalDraft
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      startSentinel();
      setTimeout(tour, 1200);
    });
  } else {
    startSentinel();
    setTimeout(tour, 1200);
  }
})();
