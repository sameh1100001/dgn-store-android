(function () {
  'use strict';

  const STORAGE_KEY = 'dgn_catalog_deals_v1';
  const AMAZON_TAG = 'dgnstore06-21';
  const JFORCE_URL = 'https://jforce.jumia.com.eg/';
  const NOON_CODES = ['FTFTU', 'WOZXS', 'OMKJP'];

  function readDeals() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function writeDeals(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 300)));
    } catch (_) {}
  }

  function buildLinks(title, customStores) {
    const q = encodeURIComponent(String(title || '').trim());
    const stores = Object.assign({}, customStores || {});
    if (!stores.amazon) stores.amazon = `https://www.amazon.eg/s?k=${q}&tag=${AMAZON_TAG}`;
    if (!stores.noon) stores.noon = `https://www.noon.com/egypt-ar/search/?q=${q}`;
    if (!stores.jumia) stores.jumia = JFORCE_URL;
    return stores;
  }

  function normalizeDeal(raw) {
    if (!raw || !raw.title) return null;
    const price = Math.max(10, Math.round(Number(raw.price) || 299));
    const old = Math.max(price + 15, Math.round(Number(raw.old) || price * 1.25));
    const disc = Math.min(80, Math.max(5, Math.round((1 - price / old) * 100)));
    const id = String(raw.id || 'deal_' + Date.now().toString(36));
    const cat = String(raw.cat || 'عروض عامة').trim();
    const stores = buildLinks(raw.title, raw.stores);

    return {
      id,
      cat,
      title: String(raw.title).trim(),
      details: String(raw.details || raw.note || 'عرض مضاف عبر DGN Catalog').trim(),
      price,
      old,
      disc,
      img: String(raw.img || '').trim(),
      url: String(raw.url || stores.amazon).trim(),
      stores,
      noonCode: NOON_CODES[0],
      updatedAt: new Date().toISOString()
    };
  }

  function upsertDeal(raw) {
    const deal = normalizeDeal(raw);
    if (!deal) return null;

    const deals = readDeals().filter((x) => String(x.id) !== deal.id);
    deals.unshift(deal);
    writeDeals(deals);

    if (window.DGN_BASE && window.DGN_BASE.products && typeof window.DGN_BASE.products.add === 'function') {
      try {
        window.DGN_BASE.products.add(deal);
      } catch (_) {}
    }

    return deal;
  }

  function compareBest(maxPrice, category) {
    const source = Array.isArray(window.ALL) && window.ALL.length ? window.ALL : readDeals();
    const cap = maxPrice != null ? Number(maxPrice) : Infinity;
    const catFilter = String(category || '').trim().toLowerCase();

    return source
      .filter((item) => {
        const priceOk = Number(item.price || 0) <= cap;
        const catOk = !catFilter || String(item.cat || '').toLowerCase().includes(catFilter);
        return priceOk && catOk;
      })
      .sort((a, b) => {
        const scoreA = (Number(a.disc) || 0) * 2 - (Number(a.price) || 0) / 1000;
        const scoreB = (Number(b.disc) || 0) * 2 - (Number(b.price) || 0) / 1000;
        return scoreB - scoreA;
      })
      .slice(0, 10);
  }

  function auditPrices() {
    const source = Array.isArray(window.ALL) ? window.ALL : [];
    const issues = [];
    source.forEach((item) => {
      const p = Number(item.price || 0);
      const o = Number(item.old || 0);
      if (!p || p <= 0) issues.push({ id: item.id, reason: 'سعر غير صالح' });
      else if (o && o <= p) issues.push({ id: item.id, reason: 'السعر القديم أقل أو يساوي الحالي' });
    });
    return { total: source.length, issuesCount: issues.length, issues: issues.slice(0, 25) };
  }

  window.DGN_CATALOG = {
    version: '1.0.0',
    amazonTag: AMAZON_TAG,
    jforceUrl: JFORCE_URL,
    noonCodes: NOON_CODES,
    list: readDeals,
    upsert: upsertDeal,
    compareBest,
    auditPrices
  };
})();
