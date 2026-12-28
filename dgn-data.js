(function (global) {
  'use strict';

  const guard = global.DGN_GUARD || null;
  const sync = global.DGN_SYNC || null;

  const DATA_KEY = 'dgn_store_data_v1';
  const TELEMETRY_KEY = 'dgn_telemetry_v1';
  const REWARDS_KEY = 'dgn_rewards_v1';
  const DAILY_GAME_LIMIT = 5;

  const DEFAULT_STORES = {
    amazon: { name: 'Amazon Egypt', tag: 'dgnstore06-21', currency: 'EGP' },
    jumia: { name: 'Jumia Egypt', portal: 'jforce.jumia.com.eg', currency: 'EGP' },
    noon: { name: 'Noon', codes: ['FTFTU', 'WOZXS', 'OMKJP'], currency: 'EGP' }
  };

  function readJson(key, fallback) {
    if (guard && typeof guard.safeReadJson === 'function') {
      return guard.safeReadJson(key, fallback);
    }
    try {
      const raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    if (guard && typeof guard.safeWriteJson === 'function') {
      return guard.safeWriteJson(key, value);
    }
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function normalizeDeal(item) {
    const src = item && typeof item === 'object' ? item : {};
    const store = String(src.store || 'amazon').toLowerCase();
    const safeUrl = (sync && typeof sync.isSafeUrl === 'function' && sync.isSafeUrl(src.url))
      ? src.url.trim()
      : '#';

    return {
      id: String(src.id || '').trim() || ('deal_' + Math.random().toString(36).slice(2, 8)),
      title: String(src.title || '').trim().slice(0, 160),
      store: store,
      price: Math.max(0, Number(src.price) || 0),
      currency: String(src.currency || 'EGP'),
      coupon: String(src.coupon || '').trim().slice(0, 30),
      url: safeUrl,
      updatedAt: String(src.updatedAt || new Date().toISOString())
    };
  }

  function getCatalog() {
    const stored = readJson(DATA_KEY, null);
    if (stored && Array.isArray(stored.deals)) {
      return {
        updatedAt: stored.updatedAt || new Date().toISOString(),
        deals: stored.deals.map(normalizeDeal).filter(function (d) { return d.title; })
      };
    }
    return { updatedAt: new Date().toISOString(), deals: [] };
  }

  function setCatalog(deals) {
    const list = Array.isArray(deals) ? deals.map(normalizeDeal).filter(function (d) { return d.title; }) : [];
    const payload = { updatedAt: new Date().toISOString(), deals: list };
    writeJson(DATA_KEY, payload);
    return payload;
  }

  function getTelemetry() {
    const t = readJson(TELEMETRY_KEY, null);
    if (t && typeof t === 'object') {
      return {
        clicks: t.clicks && typeof t.clicks === 'object' ? t.clicks : {},
        copies: t.copies && typeof t.copies === 'object' ? t.copies : {},
        views: t.views && typeof t.views === 'object' ? t.views : {},
        totalClicks: Number(t.totalClicks) || 0,
        totalCopies: Number(t.totalCopies) || 0
      };
    }
    return { clicks: {}, copies: {}, views: {}, totalClicks: 0, totalCopies: 0 };
  }

  function trackEvent(type, id) {
    const keyId = String(id || 'general').trim().slice(0, 80);
    const t = getTelemetry();
    if (type === 'click') {
      t.clicks[keyId] = (Number(t.clicks[keyId]) || 0) + 1;
      t.totalClicks += 1;
    } else if (type === 'copy') {
      t.copies[keyId] = (Number(t.copies[keyId]) || 0) + 1;
      t.totalCopies += 1;
    } else if (type === 'view') {
      t.views[keyId] = (Number(t.views[keyId]) || 0) + 1;
    }
    writeJson(TELEMETRY_KEY, t);
    return t;
  }

  function getRewardsState() {
    const r = readJson(REWARDS_KEY, null);
    const day = todayKey();
    if (r && typeof r === 'object') {
      const sameDay = r.day === day;
      return {
        points: Math.max(0, Number(r.points) || 0),
        xp: Math.max(0, Number(r.xp) || 0),
        streak: Math.max(0, Number(r.streak) || 0),
        day: day,
        playsToday: sameDay ? (Number(r.playsToday) || 0) : 0,
        lastUpdated: r.lastUpdated || null
      };
    }
    return { points: 0, xp: 0, streak: 0, day: day, playsToday: 0, lastUpdated: null };
  }

  function claimGameReward(gameId, pointsDelta, xpDelta) {
    const state = getRewardsState();
    if (state.playsToday >= DAILY_GAME_LIMIT) {
      return { ok: false, reason: 'daily_limit_reached', state: state };
    }
    const safePts = Math.max(0, Math.min(250, Number(pointsDelta) || 0));
    const safeXp = Math.max(0, Math.min(500, Number(xpDelta) || 0));

    state.points += safePts;
    state.xp += safeXp;
    state.playsToday += 1;
    state.lastUpdated = new Date().toISOString();
    if (state.playsToday === 1) state.streak += 1;

    writeJson(REWARDS_KEY, state);
    trackEvent('view', 'game:' + String(gameId || 'mini'));
    return { ok: true, state: state };
  }

  function exportAllPlatformData() {
    return JSON.stringify({
      exportedAt: new Date().toISOString(),
      world: sync && typeof sync.readState === 'function' ? sync.readState() : null,
      catalog: getCatalog(),
      telemetry: getTelemetry(),
      rewards: getRewardsState()
    }, null, 2);
  }

  global.DGN_DATA = {
    version: 'v1.0',
    stores: DEFAULT_STORES,
    dailyGameLimit: DAILY_GAME_LIMIT,
    normalizeDeal: normalizeDeal,
    getCatalog: getCatalog,
    setCatalog: setCatalog,
    getTelemetry: getTelemetry,
    trackEvent: trackEvent,
    getRewardsState: getRewardsState,
    claimGameReward: claimGameReward,
    exportAllPlatformData: exportAllPlatformData
  };
})(window);
