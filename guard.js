(function (global) {
  'use strict';

  const BACKUP_PREFIX = 'dgn_backup_v1:';
  const SYNC_KEY = 'dgn_world_v54_v1';

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isSafeUrl(url) {
    if (!url || typeof url !== 'string') return false;
    const trimmed = url.trim();
    if (trimmed.startsWith('./') || trimmed.startsWith('../') || trimmed.startsWith('/')) {
      return !trimmed.startsWith('//');
    }
    try {
      const parsed = new URL(trimmed, global.location.origin);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (_) {
      return false;
    }
  }

  function normalizeState(raw) {
    const obj = raw && typeof raw === 'object' ? raw : {};
    return {
      activeApp: typeof obj.activeApp === 'string' && obj.activeApp ? obj.activeApp : 'dgn-jobs',
      postsByApp: obj.postsByApp && typeof obj.postsByApp === 'object' ? obj.postsByApp : {}
    };
  }

  function safeReadJson(key, fallback) {
    const targetKey = key || SYNC_KEY;
    try {
      const raw = global.localStorage.getItem(targetKey);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch (_) {
      try {
        const backupRaw = global.localStorage.getItem(BACKUP_PREFIX + targetKey);
        if (backupRaw) {
          const parsedBackup = JSON.parse(backupRaw);
          if (parsedBackup && typeof parsedBackup === 'object') return parsedBackup;
        }
      } catch (_) {}
      return fallback;
    }
  }

  function safeWriteJson(key, value) {
    const targetKey = key || SYNC_KEY;
    try {
      const serialized = JSON.stringify(value);
      global.localStorage.setItem(targetKey, serialized);
      global.localStorage.setItem(BACKUP_PREFIX + targetKey, serialized);
      return true;
    } catch (_) {
      return false;
    }
  }

  function readWorldState(key) {
    const targetKey = key || SYNC_KEY;
    return normalizeState(safeReadJson(targetKey, { activeApp: 'dgn-jobs', postsByApp: {} }));
  }

  function writeWorldState(state, key) {
    const targetKey = key || SYNC_KEY;
    return safeWriteJson(targetKey, normalizeState(state));
  }

  function installErrorShield(onError) {
    let lastLog = '';
    function report(type, message) {
      const msg = String(message || 'خطأ غير متوقع');
      const sig = type + ':' + msg;
      if (sig === lastLog) return;
      lastLog = sig;
      if (typeof onError === 'function') {
        try {
          onError({ type: type, message: msg });
        } catch (_) {}
      }
    }

    global.addEventListener('error', function (event) {
      report('error', event && event.message ? event.message : 'خطأ في السكربت');
    });

    global.addEventListener('unhandledrejection', function (event) {
      const reason = event && event.reason ? (event.reason.message || event.reason) : 'وعد مرفوض';
      report('promise', reason);
    });
  }

  function createAdminGate(storageKey, expectedPinHash) {
    const SESSION_KEY = storageKey || 'dgn_admin_unlocked_v1';
    return {
      isUnlocked: function () {
        try {
          return global.sessionStorage.getItem(SESSION_KEY) === '1';
        } catch (_) {
          return false;
        }
      },
      unlock: async function (pin) {
        if (!expectedPinHash || !global.crypto || !global.crypto.subtle) return false;
        const data = new TextEncoder().encode(String(pin || ''));
        const digest = await global.crypto.subtle.digest('SHA-256', data);
        const hex = Array.from(new Uint8Array(digest))
          .map(function (b) { return b.toString(16).padStart(2, '0'); })
          .join('');
        if (hex === expectedPinHash) {
          try { global.sessionStorage.setItem(SESSION_KEY, '1'); } catch (_) {}
          return true;
        }
        return false;
      },
      lock: function () {
        try { global.sessionStorage.removeItem(SESSION_KEY); } catch (_) {}
      }
    };
  }

  global.DGN_GUARD = {
    version: 'v54.1',
    syncKey: SYNC_KEY,
    escapeHtml: escapeHtml,
    isSafeUrl: isSafeUrl,
    safeReadJson: safeReadJson,
    safeWriteJson: safeWriteJson,
    normalizeState: normalizeState,
    readWorldState: readWorldState,
    writeWorldState: writeWorldState,
    installErrorShield: installErrorShield,
    createAdminGate: createAdminGate
  };
})(window);
