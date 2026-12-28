/* DGN STORE V54 - Core Engine (Root Ready) */
(function () {
  const USER_KEY = 'dgn_v54_user';
  const EVENTS_KEY = 'dgn_v54_events';

  const AFFILIATE_CONFIG = {
    amazonTag: 'dgnstore06-21',
    jumiaPortal: 'https://jforce.jumia.com.eg',
    noonCodes: ['FTFTU', 'WOZXS', 'OMKJP'],
    walletLabel: 'اتصالات كاش'
  };

  function loadUser() {
    let user = null;
    try {
      user = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    } catch (e) {
      user = null;
    }

    if (!user || !user.id) {
      user = {
        id: 'DGN-' + Math.random().toString(36).slice(2, 7).toUpperCase(),
        xp: 0,
        coins: 0,
        streak: 1,
        createdAt: new Date().toISOString(),
        lastSeen: new Date().toISOString()
      };
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      user.lastSeen = new Date().toISOString();
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
    return user;
  }

  function saveUser(user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function getUser() {
    return loadUser();
  }

  function addXP(amount, reason = 'activity') {
    const pts = Number(amount) || 0;
    const user = loadUser();
    user.xp = Math.max(0, (Number(user.xp) || 0) + pts);
    saveUser(user);
    logEvent('xp_added', { amount: pts, reason, totalXP: user.xp });
    return user.xp;
  }

  function addCoins(amount, reason = 'social_game') {
    const pts = Number(amount) || 0;
    const user = loadUser();
    user.coins = Math.max(0, (Number(user.coins) || 0) + pts);
    saveUser(user);
    logEvent('coins_added', { amount: pts, reason, totalCoins: user.coins });
    return user.coins;
  }

  function logEvent(name, payload = {}) {
    const user = loadUser();
    let events = [];
    try {
      events = JSON.parse(localStorage.getItem(EVENTS_KEY) || '[]');
    } catch (e) {
      events = [];
    }

    events.unshift({
      id: 'EVT-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
      name: String(name || 'event'),
      userId: user.id,
      page: window.location.pathname.split('/').pop() || 'index.html',
      payload,
      ts: new Date().toISOString()
    });

    if (events.length > 500) events.length = 500;
    localStorage.setItem(EVENTS_KEY, JSON.stringify(events));
  }

  function getEvents() {
    try {
      return JSON.parse(localStorage.getItem(EVENTS_KEY) || '[]');
    } catch (e) {
      return [];
    }
  }

  function buildAmazonUrl(asinOrUrl) {
    const raw = String(asinOrUrl || '').trim();
    if (!raw) return 'https://www.amazon.eg/?tag=' + AFFILIATE_CONFIG.amazonTag;
    if (/^https?:\/\//i.test(raw)) {
      const sep = raw.includes('?') ? '&' : '?';
      return /tag=/i.test(raw) ? raw : raw + sep + 'tag=' + AFFILIATE_CONFIG.amazonTag;
    }
    return 'https://www.amazon.eg/dp/' + encodeURIComponent(raw) + '?tag=' + AFFILIATE_CONFIG.amazonTag;
  }

  window.DGN_CORE = {
    config: AFFILIATE_CONFIG,
    getUser,
    saveUser,
    addXP,
    addCoins,
    logEvent,
    getEvents,
    buildAmazonUrl
  };

  loadUser();
})();
