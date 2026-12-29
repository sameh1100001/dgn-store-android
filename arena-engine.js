const ArenaEngine = (() => {
  let cfg = null;
  let state = null;
  let bc = null;
  let localStream = null;

  const $ = (id) => document.getElementById(id);

  function esc(v) {
    return String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function channelKey() {
    return state.dmTo ? state.dmTo : state.room;
  }

  function logEvent(txt) {
    state.logs = Array.isArray(state.logs) ? state.logs : [];
    state.logs.unshift(String(txt));
    state.logs = state.logs.slice(0, 25);
  }

  function save(broadcast = true) {
    try {
      localStorage.setItem(cfg.storageKey, JSON.stringify(state));
    } catch (e) {}
    if (broadcast && bc) {
      try {
        bc.postMessage({ type: 'sync', state });
      } catch (e) {}
    }
    render();
  }

  function saveProfile() {
    state.av = $('avatarSel')?.value || '🦁';
    state.nick = ($('nickInput')?.value || 'سامح').trim().slice(0, 24) || 'سامح';
    state.spec = $('specSel')?.value || 'حارس الصفقات';
    logEvent(`✏️ تحديث الملف: ${state.av} ${state.nick}`);
    save();
  }

  function selectRoom(id) {
    if (!id) return;
    state.dmTo = null;
    state.room = id;
    save();
  }

  function selectPeer(id) {
    if (!id) return;
    state.dmTo = id;
    save();
  }

  function sendMsg() {
    const inp = $('chatInput');
    if (!inp) return;
    const txt = inp.value.trim();
    if (!txt) return;

    const key = channelKey();
    state.msgs[key] = Array.isArray(state.msgs[key]) ? state.msgs[key] : [];
    state.msgs[key].push({
      who: `${state.av} ${state.nick} (${state.spec})`,
      txt,
      dm: !!state.dmTo,
      t: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
    });
    state.msgs[key] = state.msgs[key].slice(-150);
    state.xp = (Number(state.xp) || 0) + 3;
    inp.value = '';
    save();
  }

  async function toggleMic() {
    if (!state.micOn) {
      try {
        if (navigator.mediaDevices?.getUserMedia) {
          localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        }
        state.micOn = true;
        state.gold = (Number(state.gold) || 0) + 15;
        logEvent(`🎤 ${state.nick} فتح المايك في الحفلة (+15 ذهب)`);
      } catch {
        state.micOn = true;
        logEvent(`🎤 ${state.nick} فعّل وضع المايك التجريبي`);
      }
    } else {
      if (localStream) {
        localStream.getTracks().forEach((t) => t.stop());
        localStream = null;
      }
      state.micOn = false;
      logEvent(`🔇 ${state.nick} أغلق المايك`);
    }
    save();
  }

  function sendPartyBurst() {
    state.xp = (Number(state.xp) || 0) + 15;
    state.gold = (Number(state.gold) || 0) + 10;
    const k = state.room || 'party';
    state.msgs[k] = Array.isArray(state.msgs[k]) ? state.msgs[k] : [];
    state.msgs[k].push({
      who: '🎊 نظام الحفلة',
      txt: `${state.av} ${state.nick} أشعل الحفلة!`,
      sys: true,
      t: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
    });
    const roomObj = (state.rooms || []).find((r) => r.id === k);
    logEvent(`🎊 حفلة في ${roomObj ? roomObj.name : k}`);
    save();
  }

  function openChest() {
    const cost = Number(cfg.chestCost) || 50;
    if ((Number(state.gold) || 0) < cost) {
      logEvent(`❌ تحتاج ${cost} ذهب لفتح الصندوق`);
      save();
      return;
    }
    state.gold -= cost;
    const prizes = [120, 90, 200, 35, 150];
    const win = prizes[Math.floor(Math.random() * prizes.length)];
    state.gold += win;
    state.xp = (Number(state.xp) || 0) + 25;
    logEvent(`📦 فتح الصندوق وربح ${win} ذهب + 25 XP!`);
    save();
  }

  function claimReward() {
    const reward = Number(cfg.dailyReward) || 50;
    state.gold = (Number(state.gold) || 0) + reward;
    state.xp = (Number(state.xp) || 0) + 20;
    logEvent(`🎁 تم استلام مكافأة الحفلة (+${reward} ذهب)`);
    save();
  }

  function launchWar(kind) {
    const cost = Number(cfg.warCost) || 75;
    if ((Number(state.gold) || 0) < cost) {
      logEvent(`❌ تحتاج ${cost} ذهب لبدء الحرب`);
      save();
      return;
    }
    state.gold -= cost;
    const r = (state.rooms || []).find((x) => x.id === state.room) || state.rooms?.[0];
    const delta = String(kind).includes('غارة') ? 35 : 20;
    if (r) r.war = (Number(r.war) || 0) + delta;
    state.xp = (Number(state.xp) || 0) + 30;
    logEvent(`⚔️ ${kind} على ${r ? r.name : state.room} (+${delta} نقاط حرب)`);
    save();
  }

  function render() {
    if (!state || !cfg) return;

    if ($('goldVal')) $('goldVal').textContent = state.gold;
    if ($('xpVal')) $('xpVal').textContent = state.xp;
    if ($('roleBadge')) $('roleBadge').textContent = `${state.av} ${state.spec}`;

    const nickEl = $('nickInput');
    if (nickEl && document.activeElement !== nickEl) nickEl.value = state.nick;
    if ($('avatarSel')) $('avatarSel').value = state.av;
    if ($('specSel')) $('specSel').value = state.spec;

    if ($('roomsList')) {
      $('roomsList').innerHTML = (state.rooms || []).map((r) => `
        <div class="room-btn ${!state.dmTo && state.room === r.id ? 'active' : ''}" data-room="${esc(r.id)}">
          <span>${esc(r.name)}</span><b>⚔️ ${Number(r.war) || 0}</b>
        </div>`).join('');
    }

    if ($('peersList')) {
      $('peersList').innerHTML = (cfg.peers || []).map((p) => `
        <div class="user-item ${state.dmTo === p.id ? 'active' : ''}" data-peer="${esc(p.id)}">
          <span>${esc(p.av)} ${esc(p.name)}</span><span style="font-size:10.5px;color:var(--mut)">خاص</span>
        </div>`).join('');
    }

    const curRoom = (state.rooms || []).find((r) => r.id === state.room) || (state.rooms || [])[0] || { name: 'الحفلة', war: 0 };
    const curPeer = (cfg.peers || []).find((p) => p.id === state.dmTo);
    if ($('roomTitle')) {
      $('roomTitle').textContent = curPeer ? `🔒 محادثة انفرادية مع ${curPeer.av} ${curPeer.name}` : curRoom.name;
    }
    if ($('warScore')) $('warScore').textContent = Number(curRoom.war) || 0;

    const micBtn = $('micBtn');
    if (micBtn) {
      micBtn.textContent = state.micOn ? '🔇 أغلق المايك' : '🎤 افتح المايك';
      micBtn.classList.toggle('on', !!state.micOn);
    }

    const slots = [
      { n: `${state.av} ${state.nick} (أنت)`, live: !!state.micOn },
      { n: '🦊 عمر', live: true },
      { n: '🎧 نور', live: false },
      { n: '👑 مقعد ضيف', live: false }
    ];
    if ($('micStage')) {
      $('micStage').innerHTML = slots.map((s) => `
        <div class="mic-slot ${s.live ? 'live' : ''}">${s.live ? '🟢 يتكلم' : '⚪ صامت'}<br><b>${esc(s.n)}</b></div>`).join('');
    }

    const list = state.msgs[channelKey()] || [];
    const chatBox = $('chatBox');
    if (chatBox) {
      chatBox.innerHTML = list.length ? list.map((m) => `
        <div class="msg ${m.dm ? 'dm' : ''} ${m.sys ? 'sys' : ''}">
          <b>${esc(m.who)}</b> <span style="color:var(--mut);font-size:10px">${esc(m.t || '')}</span>
          <div>${esc(m.txt)}</div>
        </div>`).join('') : '<div style="color:var(--mut);font-size:12px">ابدأ الكلام في الغرفة أو أرسل رسالة خاصة...</div>';
      chatBox.scrollTop = chatBox.scrollHeight;
    }

    if ($('logBox')) {
      $('logBox').innerHTML = (state.logs || []).map((l) => `<div>• ${esc(l)}</div>`).join('');
    }
  }

  async function init() {
    const fallbackCfg = {
      appName: 'DGN Arena',
      storageKey: 'dgn_arena_engine_v55',
      channelName: 'dgn_arena_engine_bc',
      chestCost: 50,
      dailyReward: 50,
      warCost: 75,
      avatars: [
        { val: '🦁', label: 'أسد' },
        { val: '🦊', label: 'ثعلب' },
        { val: '👑', label: 'ملك' }
      ],
      specs: [
        { val: 'حارس الصفقات', label: 'حارس الصفقات' },
        { val: 'صائد الكوبونات', label: 'صائد الكوبونات' }
      ],
      peers: [
        { id: 'omar', name: 'عمر', av: '🦊' },
        { id: 'nour', name: 'نور', av: '🎧' },
        { id: 'karim', name: 'كريم', av: '⚡' }
      ],
      rooms: [
        { id: 'party', name: '🎉 الحفلة', war: 0 },
        { id: 'deals', name: '🔥 الصفقات', war: 0 },
        { id: 'vip', name: '👑 VIP', war: 0 }
      ]
    };

    try {
      const res = await fetch('./arena-config.json', { cache: 'no-store' });
      if (res.ok) cfg = Object.assign({}, fallbackCfg, await res.json());
      else cfg = fallbackCfg;
    } catch {
      cfg = fallbackCfg;
    }

    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(cfg.storageKey) || '{}');
    } catch (e) {
      saved = {};
    }

    const baseMsgs = { party: [], deals: [], vip: [], omar: [], nour: [], karim: [] };
    (cfg.rooms || []).forEach((r) => { if (!baseMsgs[r.id]) baseMsgs[r.id] = []; });
    (cfg.peers || []).forEach((p) => { if (!baseMsgs[p.id]) baseMsgs[p.id] = []; });

    state = Object.assign({
      gold: 250,
      xp: 0,
      room: (cfg.rooms?.[0]?.id) || 'party',
      dmTo: null,
      micOn: false,
      nick: 'سامح',
      av: '🦁',
      spec: 'حارس الصفقات',
      rooms: (cfg.rooms || []).map((r) => ({ ...r })),
      msgs: baseMsgs,
      logs: [`مرحباً بك في ${cfg.appName}!`]
    }, saved);

    state.msgs = Object.assign(baseMsgs, saved.msgs || {});
    state.rooms = Array.isArray(saved.rooms) && saved.rooms.length
      ? saved.rooms
      : (cfg.rooms || []).map((r) => ({ ...r }));

    if ($('appTitle')) $('appTitle').textContent = cfg.appName;
    if ($('avatarSel')) {
      $('avatarSel').innerHTML = (cfg.avatars || []).map((a) => `<option value="${esc(a.val)}">${esc(a.val)} ${esc(a.label)}</option>`).join('');
    }
    if ($('specSel')) {
      $('specSel').innerHTML = (cfg.specs || []).map((s) => `<option value="${esc(s.val)}">${esc(s.label)}</option>`).join('');
    }

    if ('BroadcastChannel' in window && cfg.channelName) {
      bc = new BroadcastChannel(cfg.channelName);
      bc.onmessage = (e) => {
        if (e.data?.type === 'sync' && e.data.state) {
          state = e.data.state;
          render();
        }
      };
    }

    $('roomsList')?.addEventListener('click', (e) => {
      const el = e.target.closest('[data-room]');
      if (el) selectRoom(el.dataset.room);
    });
    $('peersList')?.addEventListener('click', (e) => {
      const el = e.target.closest('[data-peer]');
      if (el) selectPeer(el.dataset.peer);
    });

    render();
  }

  return { init, saveProfile, sendMsg, toggleMic, sendPartyBurst, openChest, claimReward, launchWar };
})();

window.addEventListener('DOMContentLoaded', () => ArenaEngine.init());
