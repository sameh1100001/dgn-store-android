(function (global) {
  'use strict';

  const guard = global.DGN_GUARD || null;
  const STORAGE_KEY = (guard && guard.syncKey) || 'dgn_world_v54_v1';
  const LEGACY_KEYS = ['dgn_world_ideas_v1', 'dgn_world_v54_v1'];
  const DEFAULT_APP = 'dgn-jobs';
  const MAX_POSTS_PER_APP = 100;
  const CHANNEL_NAME = 'dgn_sync_channel_v54';

  const listeners = new Set();
  let channel = null;

  try {
    if (typeof global.BroadcastChannel === 'function') {
      channel = new global.BroadcastChannel(CHANNEL_NAME);
      channel.addEventListener('message', function (ev) {
        if (!ev || !ev.data || ev.data.type !== 'state_updated') return;
        emitUpdate(ev.data.state, 'channel');
      });
    }
  } catch (_) {}

  function emitUpdate(state, source) {
    const clean = normalizeState(state);
    listeners.forEach(function (fn) {
      try {
        fn(clean, source || 'local');
      } catch (_) {}
    });
  }

  function installShield(onError) {
    if (guard && typeof guard.installErrorShield === 'function') {
      guard.installErrorShield(onError || function (err) {
        if (global.console && typeof global.console.warn === 'function') {
          global.console.warn('[DGN_SYNC]', err.type, err.message);
        }
      });
    }
  }

  function escapeHtml(value) {
    if (guard && typeof guard.escapeHtml === 'function') {
      return guard.escapeHtml(value);
    }
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isSafeUrl(url) {
    if (guard && typeof guard.isSafeUrl === 'function') {
      return guard.isSafeUrl(url);
    }
    return typeof url === 'string' && /^(https?:\/\/|\.\/|\.\.\/|\/)/.test(url.trim());
  }

  function normalizePostsByApp(rawPosts) {
    const src = rawPosts && typeof rawPosts === 'object' ? rawPosts : {};
    const out = {};
    Object.keys(src).forEach(function (appId) {
      if (!Array.isArray(src[appId])) return;
      out[appId] = src[appId]
        .filter(function (item) { return item && typeof item === 'object' && String(item.title || '').trim(); })
        .slice(0, MAX_POSTS_PER_APP)
        .map(function (item) {
          return {
            title: String(item.title).trim().slice(0, 180),
            details: String(item.details || '').trim().slice(0, 800),
            date: String(item.date || new Date().toLocaleString('ar-EG')).slice(0, 60)
          };
        });
    });
    return out;
  }

  function normalizeState(raw) {
    const base = guard && typeof guard.normalizeState === 'function'
      ? guard.normalizeState(raw)
      : raw;
    const obj = base && typeof base === 'object' ? base : {};
    return {
      activeApp: typeof obj.activeApp === 'string' && obj.activeApp ? obj.activeApp : DEFAULT_APP,
      postsByApp: normalizePostsByApp(obj.postsByApp)
    };
  }

  function migrateLegacyIfNeeded() {
    try {
      if (global.localStorage.getItem(STORAGE_KEY)) return;
      for (let i = 0; i < LEGACY_KEYS.length; i += 1) {
        const k = LEGACY_KEYS[i];
        const raw = global.localStorage.getItem(k);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          const normalized = normalizeState(parsed);
          writeState(normalized, { silent: true });
          return;
        }
      }
    } catch (_) {}
  }

  function readState(fallbackApp) {
    migrateLegacyIfNeeded();
    const appFallback = fallbackApp || DEFAULT_APP;
    let rawObj = null;

    if (guard && typeof guard.readWorldState === 'function') {
      rawObj = guard.readWorldState(STORAGE_KEY);
    } else {
      try {
        rawObj = JSON.parse(global.localStorage.getItem(STORAGE_KEY) || '{}');
      } catch (_) {
        rawObj = {};
      }
    }

    const clean = normalizeState(rawObj);
    if (!rawObj || !rawObj.activeApp) {
      clean.activeApp = appFallback;
    }
    return clean;
  }

  function writeState(state, opts) {
    const options = opts && typeof opts === 'object' ? opts : {};
    const clean = normalizeState(state);
    let ok = false;

    if (guard && typeof guard.writeWorldState === 'function') {
      ok = guard.writeWorldState(clean, STORAGE_KEY);
    } else {
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
        ok = true;
      } catch (_) {
        ok = false;
      }
    }

    if (ok && !options.silent) {
      try {
        if (channel) channel.postMessage({ type: 'state_updated', state: clean });
      } catch (_) {}
      emitUpdate(clean, 'write');
    }
    return ok;
  }

  function setActiveApp(appId) {
    const st = readState();
    st.activeApp = String(appId || DEFAULT_APP);
    writeState(st);
    return st;
  }

  function getPosts(appId, state) {
    const st = state || readState();
    const key = appId || st.activeApp || DEFAULT_APP;
    return Array.isArray(st.postsByApp[key]) ? st.postsByApp[key] : [];
  }

  function addPost(appId, post, fallbackApp) {
    const st = readState(fallbackApp);
    const key = appId || st.activeApp || DEFAULT_APP;
    const title = String((post && post.title) || '').trim();
    if (!title) return { ok: false, state: st };

    const details = String((post && post.details) || '').trim();
    const date = (post && post.date) || new Date().toLocaleString('ar-EG');

    if (!Array.isArray(st.postsByApp[key])) {
      st.postsByApp[key] = [];
    }
    st.postsByApp[key].unshift({
      title: title.slice(0, 180),
      details: details.slice(0, 800),
      date: String(date).slice(0, 60)
    });
    st.postsByApp[key] = st.postsByApp[key].slice(0, MAX_POSTS_PER_APP);
    st.activeApp = key;
    writeState(st);
    return { ok: true, state: st };
  }

  function deletePost(appId, index) {
    const st = readState();
    const key = appId || st.activeApp || DEFAULT_APP;
    const list = Array.isArray(st.postsByApp[key]) ? st.postsByApp[key] : [];
    if (index < 0 || index >= list.length) return { ok: false, state: st };
    list.splice(index, 1);
    st.postsByApp[key] = list;
    writeState(st);
    return { ok: true, state: st };
  }

  function exportBackup() {
    return JSON.stringify(readState(), null, 2);
  }

  function importBackup(jsonText) {
    try {
      const parsed = JSON.parse(String(jsonText || ''));
      const clean = normalizeState(parsed);
      const ok = writeState(clean);
      return { ok: ok, state: clean };
    } catch (_) {
      return { ok: false, state: readState() };
    }
  }

  function subscribe(callback) {
    if (typeof callback !== 'function') return function () {};
    listeners.add(callback);
    return function () { listeners.delete(callback); };
  }

  function createAdminGate(storageKey, expectedPinHash) {
    if (guard && typeof guard.createAdminGate === 'function') {
      return guard.createAdminGate(storageKey || 'dgn_admin_unlocked_v1', expectedPinHash);
    }
    return {
      isUnlocked: function () { return false; },
      unlock: async function () { return false; },
      lock: function () {}
    };
  }

  global.addEventListener('storage', function (ev) {
    if (!ev || ev.key !== STORAGE_KEY) return;
    emitUpdate(readState(), 'storage');
  });

  global.DGN_SYNC = {
    version: 'v54.2',
    storageKey: STORAGE_KEY,
    installShield: installShield,
    escapeHtml: escapeHtml,
    isSafeUrl: isSafeUrl,
    normalizeState: normalizeState,
    readState: readState,
    writeState: writeState,
    setActiveApp: setActiveApp,
    getPosts: getPosts,
    addPost: addPost,
    deletePost: deletePost,
    exportBackup: exportBackup,
    importBackup: importBackup,
    subscribe: subscribe,
    createAdminGate: createAdminGate
  };
})(window);
