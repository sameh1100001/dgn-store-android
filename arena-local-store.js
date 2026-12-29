const ArenaLocalStore = (() => {
  const PREFIX = 'dgn_arena_v2_';
  const MAX_MSGS_PER_ROOM = 120;

  function roomKey(roomId) {
    return `${PREFIX}room_${String(roomId || 'party')}`;
  }

  function safeParse(raw, fallback) {
    try {
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function loadRoom(roomId) {
    const list = safeParse(localStorage.getItem(roomKey(roomId)), []);
    return Array.isArray(list) ? list.slice(-MAX_MSGS_PER_ROOM) : [];
  }

  function saveRoom(roomId, messages) {
    const trimmed = (Array.isArray(messages) ? messages : []).slice(-MAX_MSGS_PER_ROOM);
    try {
      localStorage.setItem(roomKey(roomId), JSON.stringify(trimmed));
      return true;
    } catch (e) {
      return false;
    }
  }

  function appendMessage(roomId, msg) {
    const list = loadRoom(roomId);
    const id = msg.id || `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    if (list.some((m) => m && m.id === id)) return list;
    const item = {
      id,
      room_id: String(roomId || 'party'),
      sender: String(msg.sender || 'عضو').slice(0, 40),
      avatar: String(msg.avatar || '🦁').slice(0, 16),
      role_label: String(msg.role_label || 'عضو').slice(0, 32),
      body: String(msg.body || '').slice(0, 500),
      created_at: msg.created_at || new Date().toISOString()
    };
    list.push(item);
    saveRoom(roomId, list);
    return list;
  }

  function exportSnapshot() {
    const snap = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) {
        snap[k] = safeParse(localStorage.getItem(k), null);
      }
    }
    return JSON.stringify(snap, null, 2);
  }

  function clearRoom(roomId) {
    try {
      localStorage.removeItem(roomKey(roomId));
    } catch (e) {}
  }

  return { loadRoom, saveRoom, appendMessage, exportSnapshot, clearRoom };
})();
