(function () {
  'use strict';

  const AMAZON_TAG = 'dgnstore06-21';
  const NOON_CODES = ['FTFTU', 'WOZXS', 'OMKJP'];

  // 1) بنك الصور المتنوعة حسب القسم (ثابت ومرتبط بالمعرف)
  const MEDIA_BANK = {
    'موبايلات': [
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=520&q=78',
      'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=520&q=78',
      'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=520&q=78',
      'https://images.unsplash.com/photo-1605236453806-6ff36851218e?w=520&q=78'
    ],
    'إلكترونيات وكمبيوتر': [
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=520&q=78',
      'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=520&q=78',
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=520&q=78'
    ],
    'الرياضة': [
      'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=520&q=78',
      'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=520&q=78',
      'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=520&q=78',
      'https://images.unsplash.com/photo-1549060279-7e168fcee0c2?w=520&q=78'
    ],
    'ملابس نسائية': [
      'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=520&q=78',
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=520&q=78',
      'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=520&q=78',
      'https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=520&q=78'
    ],
    'ملابس رجالية': [
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=520&q=78',
      'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=520&q=78',
      'https://images.unsplash.com/photo-1516826957135-700dedea698c?w=520&q=78'
    ],
    'عطور وعناية': [
      'https://images.unsplash.com/photo-1541643600914-78b084683601?w=520&q=78',
      'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=520&q=78',
      'https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=520&q=78'
    ],
    'إكسسوارات': [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=520&q=78',
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=520&q=78',
      'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=520&q=78',
      'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=520&q=78'
    ],
    'أجهزة منزلية': [
      'https://images.unsplash.com/photo-1585515320310-259814833e62?w=520&q=78',
      'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=520&q=78',
      'https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?w=520&q=78'
    ],
    'منزل ومطبخ': [
      'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=520&q=78',
      'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=520&q=78',
      'https://images.unsplash.com/photo-1584990347449-a624acb9311d?w=520&q=78'
    ],
    'ألعاب وهوايات': [
      'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=520&q=78',
      'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=520&q=78',
      'https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=520&q=78'
    ],
    'جملة وكميات': [
      'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=520&q=78',
      'https://images.unsplash.com/photo-1553413077-190dd305871c?w=520&q=78',
      'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=520&q=78'
    ],
    'عروض عامة': [
      'https://images.unsplash.com/photo-1607082349016-c173ab0e3158?w=520&q=78',
      'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=520&q=78'
    ]
  };

  const FLAT_MEDIA = Object.values(MEDIA_BANK).flat();

  function hashKey(str) {
    const s = String(str || '');
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pickDeterministicImage(cat, id, explicitImg) {
    if (explicitImg && /^https?:\/\//i.test(explicitImg)) return explicitImg;
    const pool = MEDIA_BANK[cat] || FLAT_MEDIA;
    const idx = hashKey((cat || '') + ':' + (id || '')) % pool.length;
    return pool[idx];
  }

  // 2) سياسة توجيه الروابط (حماية من صفحات جوميا الفارغة / mlp-)
  const ROUTING_POLICY = {
    blockedJumiaIds: new Set(['jf_UrlXJQY', 'l66']),
    buildStores(title, rawStores) {
      const q = encodeURIComponent(String(title || '').trim());
      const stores = Object.assign({}, rawStores || {});
      if (!stores.amazon) {
        stores.amazon = `https://www.amazon.eg/s?k=${q}&tag=${AMAZON_TAG}`;
      }
      if (!stores.noon) {
        stores.noon = `https://www.noon.com/egypt-ar/search/?q=${q}`;
      }
      if (!stores.jumia) {
        stores.jumia = 'https://jforce.jumia.com.eg/';
      }
      return stores;
    },
    resolvePrimaryUrl(item, index) {
      const stores = this.buildStores(item.title, item.stores);
      const isBlocked =
        this.blockedJumiaIds.has(item.id) ||
        /jumia\.com\.eg\/ar\/mlp-/i.test(String(item.url || '')) ||
        /jumia\.com\.eg\/ar\/mlp-/i.test(String(stores.jumia || ''));

      // توزيع متوازن بين أمازون ونون وجوميا (مع استبعاد روابط الحملة المنتهية كرابط أساسي)
      const order = ['amazon', 'noon', 'jumia'];
      const chosen = order[index % order.length];

      if (chosen === 'jumia' && item.verified === true && !isBlocked && stores.jumia) {
        return stores.jumia;
      }
      if (chosen === 'noon' && stores.noon) {
        return stores.noon;
      }
      return stores.amazon;
    }
  };

  // 3) سجل التغيرات المحلي (Audit / Change Log)
  const CHANGE_LOG_KEY = 'dgn_smart_changelog_v1';
  function recordChange(type, detail) {
    try {
      const prev = JSON.parse(localStorage.getItem(CHANGE_LOG_KEY) || '[]');
      prev.unshift({
        type,
        detail,
        at: new Date().toISOString()
      });
      localStorage.setItem(CHANGE_LOG_KEY, JSON.stringify(prev.slice(0, 100)));
    } catch (_) {}
  }

  // 4) تطبيع ودمج العناصر من أي مصدر (V2, V1, V55, deals.json)
  function normalizeEntry(raw, idx) {
    if (!raw || !raw.title) return null;
    const id = String(raw.id || `sm_${idx}_${hashKey(raw.title)}`);
    const cat = String(raw.cat || 'عروض عامة');
    const price = Math.max(12, Math.round(Number(raw.price) || 299));
    const old = Math.max(price + 20, Math.round(Number(raw.old) || price * 1.25));
    const disc = Math.min(75, Math.max(5, Math.round((1 - price / old) * 100)));
    const stores = ROUTING_POLICY.buildStores(raw.title, raw.stores);
    const img = pickDeterministicImage(cat, id, raw.img);
    const url = ROUTING_POLICY.resolvePrimaryUrl(
      { id, title: raw.title, url: raw.url, stores, verified: raw.verified },
      idx
    );

    return {
      id,
      cat,
      title: String(raw.title),
      price,
      old,
      disc,
      img,
      url,
      stores,
      verified: Boolean(raw.verified),
      clicks: Number(raw.clicks) || 20 + (idx % 25),
      note: raw.verified ? 'رابط جوميا مؤكد' : 'توزيع ذكي (أمازون/نون/جوميا)',
      badge: raw.badge || (disc >= 45 ? '🔥 خصم قوي' : '')
    };
  }

  function collectSources() {
    const bucket = [];
    const sources = [
      window.DGN_CATALOG_V2,
      window.DGN_CATALOG,
      window.DGN_V55_CATALOG,
      window.DGN_V55_ITEMS && window.DGN_V55_ITEMS.deals
    ];
    sources.forEach((src) => {
      if (Array.isArray(src)) bucket.push(...src);
    });
    return bucket;
  }

  function syncIntoStore() {
    if (!Array.isArray(window.ALL)) return false;

    const incoming = collectSources()
      .map((entry, i) => normalizeEntry(entry, i))
      .filter(Boolean);

    if (!incoming.length) return false;

    // فهرسة حسب الهوية الأساسية (إزالة تكرار jf_ و v2_ لنفس الرابط)
    const canonicalKey = (item) =>
      String(item.id).replace(/^(jf_|v2_|l)/, '') + '::' + String(item.title).trim();

    const map = new Map();
    window.ALL.forEach((existing, i) => {
      const norm = normalizeEntry(existing, i);
      if (norm) map.set(canonicalKey(norm), norm);
    });

    let addedOrUpdated = 0;
    incoming.forEach((item) => {
      const k = canonicalKey(item);
      const prev = map.get(k);
      if (!prev || prev.img !== item.img || prev.url !== item.url || prev.price !== item.price) {
        addedOrUpdated++;
      }
      map.set(k, Object.assign({}, prev, item));
    });

    const merged = Array.from(map.values()).map((item, i) =>
      Object.assign({}, item, {
        img: pickDeterministicImage(item.cat, item.id, item.img),
        url: ROUTING_POLICY.resolvePrimaryUrl(item, i)
      })
    );

    window.ALL.length = 0;
    window.ALL.push(...merged);

    recordChange('sync', `merged=${merged.length}, updated=${addedOrUpdated}`);

    if (typeof window.renderCats === 'function') window.renderCats();
    if (typeof window.renderAll === 'function') window.renderAll();
    return true;
  }

  // 5) حارس ضغط عام لأي رابط جوميا مكسور أو مسار mlp-
  document.addEventListener(
    'click',
    function (e) {
      const anchor = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!anchor) return;
      const href = String(anchor.getAttribute('href') || '');
      if (/jumia\.com\.eg\/ar\/mlp-/i.test(href)) {
        const cardTitle =
          anchor.closest('.card')?.querySelector('.title')?.textContent?.trim() || 'عروض مصر';
        const fallback = `https://www.amazon.eg/s?k=${encodeURIComponent(cardTitle)}&tag=${AMAZON_TAG}`;
        anchor.setAttribute('href', fallback);
        recordChange('reroute', `${href} -> ${fallback}`);
      }
    },
    true
  );

  // واجهة برمجية للنظام الذكي
  window.DGN_SMART_HUB = {
    version: '1.0.0',
    amazonTag: AMAZON_TAG,
    noonCodes: NOON_CODES,
    sync: syncIntoStore,
    getChangeLog() {
      try {
        return JSON.parse(localStorage.getItem(CHANGE_LOG_KEY) || '[]');
      } catch (_) {
        return [];
      }
    },
    pickImage: pickDeterministicImage
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(syncIntoStore, 120));
  } else {
    setTimeout(syncIntoStore, 120);
  }
})();
