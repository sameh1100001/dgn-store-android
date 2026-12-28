(function (global) {
  'use strict';

  const STORAGE_KEY = 'dgn_platform_v1';

  const defaultStore = {
    priceHistory: {},   // { productId: [{ price, ts }] }
    lists: [],          // [{ id, title, owner, items, refCode, clicks }]
    plugins: [],        // [{ id, name, scopes, version }]
    miniApps: []        // [{ id, name, type, config }]
  };

  function cloneDefault() {
    return {
      priceHistory: {},
      lists: [],
      plugins: [],
      miniApps: []
    };
  }

  function loadStore() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefault();
      const parsed = JSON.parse(raw);
      return {
        priceHistory: parsed && typeof parsed.priceHistory === 'object' ? parsed.priceHistory : {},
        lists: Array.isArray(parsed && parsed.lists) ? parsed.lists : [],
        plugins: Array.isArray(parsed && parsed.plugins) ? parsed.plugins : [],
        miniApps: Array.isArray(parsed && parsed.miniApps) ? parsed.miniApps : []
      };
    } catch (_) {
      return cloneDefault();
    }
  }

  function saveStore(data) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  const store = loadStore();

  // 1) DGN SMART DEALS: تسجيل الأسعار وحساب إشارة الشراء
  const SmartDeals = {
    recordPrices(products) {
      if (!Array.isArray(products)) return;
      const now = Date.now();
      products.forEach((p) => {
        if (!p || !p.id || typeof p.price !== 'number') return;
        const arr = store.priceHistory[p.id] || [];
        const last = arr[arr.length - 1];
        if (!last || last.price !== p.price) {
          arr.push({ price: p.price, ts: now });
          store.priceHistory[p.id] = arr.slice(-20);
        }
      });
      saveStore(store);
    },
    signal(product) {
      const history = store.priceHistory[product.id] || [];
      if (history.length < 2) return { status: 'baseline', label: 'مراقبة السعر' };
      const prices = history.map((h) => h.price);
      const min = Math.min(...prices);
      const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
      if (product.price <= min) return { status: 'buy_now', label: 'أفضل سعر مسجل' };
      if (product.price <= avg * 0.95) return { status: 'good', label: 'أقل من المتوسط' };
      return { status: 'wait', label: 'أعلى من المتوسط' };
    }
  };

  // 2) DGN AI AGENTS: وكلاء بمهام محددة بدون شات إضافي
  const Agents = {
    dealScout(products, category) {
      const pool = (products || []).filter((p) => !category || category === 'الكل' || p.cat === category);
      return pool.sort((a, b) => a.price - b.price).slice(0, 3);
    },
    couponAdvisor(product) {
      const cat = String(product?.cat || '');
      if (cat.includes('موبايل') || cat.includes('إلكترونيات')) {
        return { platform: 'amazon', code: 'dgnstore06-21' };
      }
      if (cat.includes('جملة')) {
        return { platform: 'jumia', ref: 'jforce.jumia.com.eg' };
      }
      return { platform: 'noon', codes: ['FTFTU', 'WOZXS', 'OMKJP'] };
    },
    shareCopy(product, refCode) {
      const tag = refCode ? `?ref=${encodeURIComponent(refCode)}` : '';
      return `${product.title} — ${product.price} ج.م | ${product.url}${tag}`;
    }
  };

  // 3) DGN SOCIAL COMMERCE: قوائم توصية قابلة للمشاركة
  const SocialCommerce = {
    createList(title, owner, productIds, refCode) {
      const list = {
        id: 'lst_' + Date.now().toString(36),
        title: String(title || 'قائمة مختارة').slice(0, 60),
        owner: String(owner || 'مستخدم').slice(0, 30),
        items: Array.from(new Set(productIds || [])).slice(0, 20),
        refCode: refCode || 'dgnstore06-21',
        clicks: 0
      };
      store.lists.unshift(list);
      store.lists = store.lists.slice(0, 30);
      saveStore(store);
      return list;
    },
    getLists() {
      return store.lists.slice();
    },
    trackListClick(listId) {
      const found = store.lists.find((l) => l.id === listId);
      if (found) {
        found.clicks += 1;
        saveStore(store);
      }
      return found || null;
    }
  };

  // 4) DGN APP BUILDER: تعريف تطبيقات مصغرة من JSON
  const AppBuilder = {
    registerMiniApp(spec) {
      if (!spec || !spec.id || !spec.name) return null;
      const item = {
        id: String(spec.id),
        name: String(spec.name),
        type: String(spec.type || 'widget'),
        config: spec.config || {}
      };
      store.miniApps = store.miniApps.filter((m) => m.id !== item.id);
      store.miniApps.unshift(item);
      saveStore(store);
      return item;
    },
    listMiniApps() {
      return store.miniApps.slice();
    }
  };

  // 5) DGN OPEN PLATFORM: تسجيل إضافات بصلاحيات محدودة
  const ALLOWED_SCOPES = new Set(['deals:read', 'agents:run', 'lists:write']);
  const OpenPlatform = {
    registerPlugin(manifest) {
      if (!manifest || !manifest.id || !manifest.name) {
        return { ok: false, error: 'invalid_manifest' };
      }
      const scopes = (manifest.scopes || []).filter((s) => ALLOWED_SCOPES.has(s));
      const plugin = {
        id: String(manifest.id),
        name: String(manifest.name),
        version: String(manifest.version || '1.0.0'),
        scopes
      };
      store.plugins = store.plugins.filter((p) => p.id !== plugin.id);
      store.plugins.unshift(plugin);
      saveStore(store);
      return { ok: true, plugin };
    },
    listPlugins() {
      return store.plugins.slice();
    }
  };

  global.DGN_PLATFORM = {
    version: '1.0.0',
    smartDeals: SmartDeals,
    agents: Agents,
    social: SocialCommerce,
    builder: AppBuilder,
    platform: OpenPlatform
  };
})(window);
