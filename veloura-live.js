(function () {
  // ضع بيانات مشروع Supabase هنا عند التفعيل (اختياري للبداية)
  const CFG = {
    url: '',        // مثال: 'https://xxxx.supabase.co'
    anonKey: '',    // مثال: 'eyJ...'
    room: 'veloura-main'
  };

  const listeners = new Set();
  let channel = null;
  let polling = null;
  let lastId = 0;

  function emit(msg) {
    listeners.forEach((fn) => {
      try { fn(msg); } catch (_) {}
    });
  }

  function hasRemote() {
    return Boolean(CFG.url && CFG.anonKey);
  }

  async function pullRemote() {
    if (!hasRemote()) return;
    try {
      const endpoint = `${CFG.url}/rest/v1/veloura_messages?room=eq.${encodeURIComponent(CFG.room)}&id=gt.${lastId}&order=id.asc&limit=30`;
      const res = await fetch(endpoint, {
        headers: {
          apikey: CFG.anonKey,
          Authorization: `Bearer ${CFG.anonKey}`
        }
      });
      if (!res.ok) return;
      const rows = await res.json();
      if (!Array.isArray(rows)) return;
      rows.forEach((row) => {
        if (row.id > lastId) lastId = row.id;
        emit(row.payload || row);
      });
    } catch (_) {}
  }

  async function pushRemote(payload) {
    if (!hasRemote()) return false;
    try {
      const res = await fetch(`${CFG.url}/rest/v1/veloura_messages`, {
        method: 'POST',
        headers: {
          apikey: CFG.anonKey,
          Authorization: `Bearer ${CFG.anonKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation'
        },
        body: JSON.stringify({ room: CFG.room, payload })
      });
      if (res.ok) {
        const created = await res.json();
        const row = Array.isArray(created) ? created[0] : created;
        if (row && row.id > lastId) lastId = row.id;
        return true;
      }
    } catch (_) {}
    return false;
  }

  function initTransport() {
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel(`dgn_live_${CFG.room}`);
      channel.onmessage = (ev) => {
        if (ev && ev.data) emit(ev.data);
      };
    }
    if (hasRemote()) {
      pullRemote();
      polling = setInterval(pullRemote, 2500);
    }
  }

  window.VELOURA_LIVE = {
    mode() {
      return hasRemote() ? 'supabase-live' : 'local-channel';
    },
    configure(next) {
      Object.assign(CFG, next || {});
      if (polling) clearInterval(polling);
      initTransport();
    },
    onMessage(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    async send(payload) {
      const packet = Object.assign({ ts: Date.now() }, payload || {});
      if (channel) channel.postMessage(packet);
      await pushRemote(packet);
    }
  };

  initTransport();
})();
