(function () {
  'use strict';

  const LABS_URL = './labs/';
  const AMAZON_TAG = 'dgnstore06-21';
  const JFORCE_URL = 'https://jforce.jumia.com.eg/';
  const NOON_CODES = ['FTFTU', 'WOZXS', 'OMKJP'];

  const STORAGE_KEYS = {
    comments: 'dgn_base_comments_v1',
    videoViews: 'dgn_base_video_views_v1',
    customProducts: 'dgn_base_custom_products_v1'
  };

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  // 1) زر مختبر DGN المجتمعي في الهيدر وقائمة ⋮
  function injectLabsHeaderButton() {
    const header = document.querySelector('header.topbar .tb, header .tb');
    if (!header || document.getElementById('dgnLabsBaseBtn')) return;

    const brand = header.querySelector('.brand');
    const link = document.createElement('a');
    link.id = 'dgnLabsBaseBtn';
    link.className = 'btn';
    link.href = LABS_URL;
    link.textContent = '🧪 مختبر DGN المجتمعي ←';
    link.style.cssText =
      'background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.28);color:#fff;font-size:11px;padding:4px 10px;border-radius:99px';

    if (brand && brand.parentNode === header) {
      brand.insertAdjacentElement('afterend', link);
    } else {
      header.prepend(link);
    }
  }

  function injectLabsMenuItem() {
    const menu = document.getElementById('moreMenu');
    if (!menu || document.getElementById('dgnLabsMenuItem')) return;

    const btn = document.createElement('button');
    btn.id = 'dgnLabsMenuItem';
    btn.className = 'ditem';
    btn.type = 'button';
    btn.textContent = '🧪 مختبر DGN المجتمعي';
    btn.addEventListener('click', function () {
      if (typeof window.closeMoreMenu === 'function') window.closeMoreMenu();
      window.location.href = LABS_URL;
    });
    menu.prepend(btn);
  }

  // 2) المشاهدات (منتجات + فيديو/ريلز)
  function recordVideoView(videoId) {
    const id = String(videoId || 'reel_default');
    const map = readJson(STORAGE_KEYS.videoViews, {});
    map[id] = (Number(map[id]) || 0) + 1;
    writeJson(STORAGE_KEYS.videoViews, map);
    return map[id];
  }

  function getVideoViews(videoId) {
    const map = readJson(STORAGE_KEYS.videoViews, {});
    return videoId ? Number(map[String(videoId)] || 0) : map;
  }

  function getProductViews(productId) {
    const id = String(productId || '');
    const stClicks = (window.state && window.state.clicks && window.state.clicks[id]) || 0;
    const item = Array.isArray(window.ALL) ? window.ALL.find((x) => String(x.id) === id) : null;
    const base = (item && Number(item.clicks)) || 0;
    return Math.max(Number(stClicks) || 0, base);
  }

  // 3) التعليقات على المنتجات أو الفيديوهات
  function addComment(targetId, author, text) {
    const id = String(targetId || '').trim();
    const cleanText = String(text || '').trim();
    if (!id || !cleanText) return null;

    const all = readJson(STORAGE_KEYS.comments, {});
    const list = Array.isArray(all[id]) ? all[id] : [];
    const entry = {
      id: 'cmt_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      author: String(author || (window.state && window.state.profileName) || 'زائر').slice(0, 30),
      text: cleanText.slice(0, 400),
      at: new Date().toISOString()
    };
    list.unshift(entry);
    all[id] = list.slice(0, 100);
    writeJson(STORAGE_KEYS.comments, all);
    return entry;
  }

  function getComments(targetId) {
    const all = readJson(STORAGE_KEYS.comments, {});
    return targetId ? (all[String(targetId)] || []) : all;
  }

  // 4) إضافة منتج جديد بالعروض والتفاصيل + تثبيت الصورة والسعر
  function buildStoreLinks(title, customStores) {
    const q = encodeURIComponent(String(title || '').trim());
    const stores = Object.assign({}, customStores || {});
    if (!stores.amazon) stores.amazon = `https://www.amazon.eg/s?k=${q}&tag=${AMAZON_TAG}`;
    if (!stores.noon) stores.noon = `https://www.noon.com/egypt-ar/search/?q=${q}`;
    if (!stores.jumia) stores.jumia = JFORCE_URL;
    return stores;
  }

  function normalizeCustomProduct(raw) {
    if (!raw || !raw.title) return null;
    const price = Math.max(12, Math.round(Number(raw.price) || 299));
    const old = Math.max(price + 20, Math.round(Number(raw.old) || price * 1.25));
    const disc = Math.min(75, Math.max(5, Math.round((1 - price / old) * 100)));
    const id = String(raw.id || 'custom_' + Date.now().toString(36));
    const cat = String(raw.cat || 'عروض عامة');
    const stores = buildStoreLinks(raw.title, raw.stores);
    const img =
      raw.img ||
      (window.DGN_SMART_HUB && typeof window.DGN_SMART_HUB.pickImage === 'function'
        ? window.DGN_SMART_HUB.pickImage(cat, id, '')
        : 'https://images.unsplash.com/photo-1607082349016-c173ab0e3158?w=520&q=78');

    return {
      id,
      cat,
      title: String(raw.title).trim(),
      details: String(raw.details || raw.note || 'عرض مضاف عبر DGN Base').trim(),
      price,
      old,
      disc,
      img,
      url: String(raw.url || stores.amazon).trim(),
      stores,
      verified: Boolean(raw.verified),
      clicks: Number(raw.clicks) || 1,
      note: String(raw.note || `خصم ${disc}% • كود نون ${NOON_CODES[0]}`).trim(),
      badge: String(raw.badge || (disc >= 40 ? '🔥 عرض خاص' : '✨ جديد')).trim(),
      videoUrl: String(raw.videoUrl || '').trim(),
      createdAt: raw.createdAt || new Date().toISOString()
    };
  }

  function addProduct(raw) {
    const product = normalizeCustomProduct(raw);
    if (!product) return null;

    const list = readJson(STORAGE_KEYS.customProducts, []);
    const filtered = list.filter((x) => String(x.id) !== product.id);
    filtered.unshift(product);
    writeJson(STORAGE_KEYS.customProducts, filtered.slice(0, 300));

    injectCustomProductsIntoStore();
    return product;
  }

  function updateProductPrice(productId, newPrice, newOld) {
    const id = String(productId || '');
    const list = readJson(STORAGE_KEYS.customProducts, []);
    let updated = false;
    const next = list.map((item) => {
      if (String(item.id) !== id) return item;
      updated = true;
      return normalizeCustomProduct(
        Object.assign({}, item, {
          price: newPrice,
          old: newOld != null ? newOld : Math.max(Number(newPrice) + 25, item.old)
        })
      );
    });
    if (updated) {
      writeJson(STORAGE_KEYS.customProducts, next);
      injectCustomProductsIntoStore();
    }
    return updated;
  }

  function injectCustomProductsIntoStore() {
    const customList = readJson(STORAGE_KEYS.customProducts, [])
      .map(normalizeCustomProduct)
      .filter(Boolean);
    if (!customList.length) return;

    if (typeof window.mergeCatalogEntries === 'function') {
      try {
        window.mergeCatalogEntries(customList);
      } catch (_) {}
    } else if (Array.isArray(window.ALL)) {
      const map = new Map(window.ALL.map((x) => [String(x.id), x]));
      customList.forEach((x) => map.set(String(x.id), x));
      window.ALL.length = 0;
      window.ALL.push(...map.values());
    }

    if (typeof window.renderCats === 'function') window.renderCats();
    if (typeof window.renderAll === 'function') window.renderAll();
  }

  // 5) أفكار إضافية جاهزة للعرض في لوحة/أداة داخل المتجر
  const EXTRA_IDEAS = [
    { key: 'video_views', title: 'عداد مشاهدات الفيديو والريلز', status: 'جاهز في DGN_BASE' },
    { key: 'comments', title: 'تعليقات وتجارب المشترين لكل منتج/فيديو', status: 'جاهز في DGN_BASE' },
    { key: 'price_history', title: 'سجل تغيّر السعر والخصم الحقيقي', status: 'جاهز في DGN_BASE' },
    { key: 'bundle_offers', title: 'عروض الباقات والجملة بالتفاصيل', status: 'جاهز في DGN_BASE' },
    { key: 'stock_badge', title: 'شارة توفر الكمية / كود الخصم الأنسب', status: 'جاهز في DGN_BASE' },
    { key: 'verified_links', title: 'مقارنة فورية (أمازون + نون + جوميا JForce)', status: 'جاهز في DGN_BASE' }
  ];

  function syncBase() {
    injectLabsHeaderButton();
    injectLabsMenuItem();
    injectCustomProductsIntoStore();

    if (typeof window.hydrateV55Catalog === 'function') {
      try {
        window.hydrateV55Catalog();
      } catch (_) {}
    }
    if (window.DGN_SMART_HUB && typeof window.DGN_SMART_HUB.sync === 'function') {
      try {
        window.DGN_SMART_HUB.sync();
      } catch (_) {}
    }
  }

  window.DGN_BASE = {
    version: '2.0.0',
    labsUrl: LABS_URL,
    amazonTag: AMAZON_TAG,
    jforceUrl: JFORCE_URL,
    noonCodes: NOON_CODES,
    ideas: EXTRA_IDEAS,
    sync: syncBase,
    views: {
      recordVideo: recordVideoView,
      getVideo: getVideoViews,
      getProduct: getProductViews
    },
    comments: {
      add: addComment,
      get: getComments
    },
    products: {
      add: addProduct,
      updatePrice: updateProductPrice,
      listCustom: () => readJson(STORAGE_KEYS.customProducts, [])
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      syncBase();
      setTimeout(syncBase, 300);
    });
  } else {
    syncBase();
    setTimeout(syncBase, 300);
  }
})();
