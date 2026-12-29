(() => {
  const STORAGE_KEY = 'dgn_standalone_arena_v1';
  const CHANNEL_NAME = 'dgn_standalone_arena_bus';
  const bc = ('BroadcastChannel' in window) ? new BroadcastChannel(CHANNEL_NAME) : null;

  function readState() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function writeState(st) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    if (bc) bc.postMessage({ type: 'sync', state: st });
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));
  }

  function buildGroupBar() {
    const chatBox = document.getElementById('chatBox');
    if (!chatBox || document.getElementById('dgnGroupChatBar')) return;

    const bar = document.createElement('div');
    bar.id = 'dgnGroupChatBar';
    bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;background:#201142;border:1px solid #3b2373;border-radius:12px;padding:8px 10px;font-size:12px';

    bar.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
        <span style="color:#ffd700;font-weight:800">👥 شات جماعي:</span>
        <span id="dgnOnlineCount" style="background:#140b29;border:1px solid #3b2373;border-radius:999px;padding:2px 8px">🟢 4 متصلين</span>
        <button type="button" class="btn" data-react="🔥">🔥</button>
        <button type="button" class="btn" data-react="👏">👏</button>
        <button type="button" class="btn" data-react="😂">😂</button>
        <button type="button" class="btn" data-react="⚔️">⚔️</button>
      </div>
      <div style="display:flex;gap:6px;align-items:center">
        <input id="dgnNewRoomName" placeholder="اسم غرفة جديدة..." style="width:135px;padding:5px 8px;font-size:11.5px">
        <button type="button" class="btn acc" id="dgnCreateRoomBtn">+ غرفة</button>
      </div>
    `;

    chatBox.parentElement.insertBefore(bar, chatBox);

    bar.addEventListener('click', (e) => {
      const reactBtn = e.target.closest('[data-react]');
      if (reactBtn) sendReaction(reactBtn.dataset.react);
    });

    document.getElementById('dgnCreateRoomBtn').addEventListener('click', createGroupRoom);
  }

  function sendReaction(emoji) {
    const st = readState();
    const roomId = st.room || 'party';
    st.dmTo = null;
    st.msgs = st.msgs || {};
    st.msgs[roomId] = st.msgs[roomId] || [];

    const who = `${st.av || '🦁'} ${st.nick || 'سامح'} (جماعي)`;
    st.msgs[roomId].push({
      who,
      txt: `تفاعل جماعي: ${emoji} ${emoji} ${emoji}`,
      sys: false,
      t: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
    });
    st.xp = (st.xp || 0) + 2;
    writeState(st);
  }

  function createGroupRoom() {
    const inp = document.getElementById('dgnNewRoomName');
    const name = (inp?.value || '').trim();
    if (!name) return;

    const st = readState();
    const id = 'grp_' + Date.now().toString(36);
    st.rooms = Array.isArray(st.rooms) ? st.rooms : [];
    st.rooms.push({ id, name: `👥 ${name}`, war: 100 });
    st.msgs = st.msgs || {};
    st.msgs[id] = [{
      who: '👥 نظام الشات الجماعي',
      txt: `تم إنشاء غرفة "${name}" — ابدأوا الكلام الآن!`,
      sys: true,
      t: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
    }];
    st.room = id;
    st.dmTo = null;
    inp.value = '';
    writeState(st);
  }

  function refreshOnlineBadge() {
    const badge = document.getElementById('dgnOnlineCount');
    if (!badge) return;
    const st = readState();
    const roomId = st.room || 'party';
    const msgCount = (st.msgs?.[roomId] || []).length;
    const online = 4 + Math.min(20, Math.floor(msgCount / 3));
    badge.textContent = `🟢 ${online} متصلين`;
  }

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      buildGroupBar();
      refreshOnlineBadge();
    }, 200);
  });

  window.addEventListener('storage', refreshOnlineBadge);
  if (bc) bc.onmessage = refreshOnlineBadge;
})();
