const ArenaEngine = (() => {
  let cfg = null;
  let state = null;
  let bc = null;
  let localStream = null;

  const $ = (id) => document.getElementById(id);

  function channelKey() {
    return state.dmTo ? state.dmTo : state.room;
  }

  function logEvent(txt) {
    state.logs.unshift(txt);
    state.logs = state.logs.slice(0, 25);
  }

  function save(broadcast = true) {
    localStorage.setItem(cfg.storageKey, JSON.stringify(state));
    if (broadcast && bc) bc.postMessage({ type: 'sync', state });
    render();
  }

  function saveProfile() {
    state.av = $('avatarSel').value;
    state.nick = ($('nickInput').value || 'سامح').trim();
    state.spec = $('specSel').value;
    save();
  }

  function selectRoom(id) {
    state.dmTo = null;
    state.room = id;
    save();
  }

  function selectPeer(id) {
    state.dmTo = id;
    save();
  }

  function sendMsg() {
    const inp = $('chatInput');
    const txt = inp.value.trim();
    if (!txt) return;
    const key = channelKey();
    state.msgs[key] = state.msgs[key] || [];
    state.msgs[key].push({
      who: `${state.av} ${state.nick} (${state.spec})`,
      txt,
      dm: !!state.dmTo,
      t: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
    });
    state.xp += 3;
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
        state.gold += 15;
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
    state.xp += 15;
    state.gold += 10;
    const k = state.room;
    state.msgs[k].push({ who: '🎊 نظام الحفلة', txt: `${state.av} ${state.nick} أشعل الحفلة!`, sys: true });
    const roomObj = state.rooms.find((r) => r.id === k);
    logEvent(`🎊 حفلة في ${roomObj ? roomObj.name : k}`);
    save();
  }

  function openChest() {
    if (state.gold < cfg.chestCost) {
      logEvent(`❌ تحتاج ${cfg.chestCost} ذهب لفتح الصندوق`);
      save();
      return;
    }
    state.gold -= cfg.chestCost;
    const prizes = [120, 90, 200, 35, 150];
    const win = prizes[Math.floor(Math.random() * prizes.length)];
    state.gold += win;
    state.xp += 25;
    logEvent(`📦 فتح الصندوق وربح ${win} ذهب + 25 XP!`);
    save();
  }

  function claimReward() {
    state.gold += cfg.dailyReward;
    state.xp += 20;
    logEvent(`🎁 تم استلام مكافأة الحفلة (+${cfg.dailyReward} ذهب)`);
    save();
  }

  function launchWar(kind) {
    if (state.gold < cfg.warCost) {
      logEvent(`❌ تحتاج ${cfg.warCost} ذهب لبدء الحرب`);
      save();
      return;
    }
    state.gold -= cfg.warCost;
    const r = state.rooms.find((x) => x.id === state.room);
    const delta = kind.includes('غارة') ? 35 : 20;
    r.war += delta;
    state.xp += 30;
    logEvent(`⚔️ ${kind} على ${r.name} (+${delta} نقاط حرب)`);
    save();
  }

  function render() {
    $('goldVal').textContent = state.gold;
    $('xpVal').textContent = state.xp;
    $('roleBadge').textContent = `${state.av} ${state.spec}`;
    $('nickInput').value = state.nick;
    $('avatarSel').value = state.av;
    $('specSel').value = state.spec;

    $('roomsList').innerHTML = state.rooms.map((r) => `
      <div class="room-btn ${!state.dmTo && state.room === r.id ? 'active' : ''}" data-room="${r.id}">
        <span>${r.name}</span><b>⚔️ ${r.war}</b>
      </div>`).join('');

    $('peersList').innerHTML = cfg.peers.map((p) => `
      <div class="user-item ${state.dmTo === p.id ? 'active' : ''}" data-peer="${p.id}">
        <span>${p.av} ${p.name}</span><span style="font-size:10.5px;color:var(--mut)">خاص</span>
      </div>`).join('');

    const curRoom = state.rooms.find((r) => r.id === state.room) || state.rooms[0];
    const curPeer = cfg.peers.find((p) => p.id === state.dmTo);
    $('roomTitle').textContent = curPeer ? `🔒 محادثة انفرادية مع ${curPeer.av} ${curPeer.name}` : curRoom.name;
    $('warScore').textContent = curRoom.war;

    $('micBtn').textContent = state.micOn ? '🔇 أغلق المايك' : '🎤 افتح المايك';
    $('micBtn').classList.toggle('on', state.micOn);

    const slots = [
      { n: `${state.av} ${state.nick} (أنت)`, live: state.micOn },
      { n: '🦊 عمر', live: true },
      { n: '🎧 نور', live: false },
      { n: '👑 مقعد ضيف', live: false }
    ];
    $('micStage').innerHTML = slots.map((s) => `
      <div class="mic-slot ${s.live ? 'live' : ''}">${s.live ? '🟢 يتكلم' : '⚪ صامت'}<br><b>${s.n}</b></div>`).join('');

    const list = state.msgs[channelKey()] || [];
    $('chatBox').innerHTML = list.length ? list.map((m) => `
      <div class="msg ${m.dm ? 'dm' : ''} ${m.sys ? 'sys' : ''}">
        <b>${m.who}</b> <span style="color:var(--mut);font-size:10px">${m.t || ''}</span>
        <div>${m.txt}</div>
      </div>`).join('') : '<div style="color:var(--mut);font-size:12px">ابدأ الكلام في الغرفة أو أرسل رسالة خاصة...</div>';
    $('chatBox').scrollTop = $('chatBox').scrollHeight;

    $('logBox').innerHTML = state.logs.map((l) => `<div>• ${l}</div>`).join('');
  }

  async function init() {
    const res = await fetch('./arena-config.json', { cache: 'no-store' });
    cfg = await res.json();

    const saved = JSON.parse(localStorage.getItem(cfg.storageKey) || '{}');
    const baseMsgs = { party: [], deals: [], vip: [], omar: [], nour: [], karim: [] };
    state = Object.assign({
      gold: 250, xp: 0, room: 'party', dmTo: null, micOn: false,
      nick: 'سامح', av: '🦁', spec: 'حارس الصفقات',
      rooms: cfg.rooms.map((r) => ({ ...r })),
      msgs: baseMsgs,
      logs: [`مرحباً بك في ${cfg.appName}!`]
    }, saved);
    state.msgs = Object.assign(baseMsgs, saved.msgs || {});
    state.rooms = Array.isArray(saved.rooms) && saved.rooms.length ? saved.rooms : cfg.rooms.map((r) => ({ ...r }));

    $('appTitle').textContent = cfg.appName;
    $('avatarSel').innerHTML = cfg.avatars.map((a) => `<option value="${a.val}">${a.val} ${a.label}</option>`).join('');
    $('specSel').innerHTML = cfg.specs.map((s) => `<option value="${s.val}">${s.label}</option>`).join('');

    if ('BroadcastChannel' in window) {
      bc = new BroadcastChannel(cfg.channelName);
      bc.onmessage = (e) => { if (e.data?.type === 'sync') { state = e.data.state; render(); } };
    }

    $('roomsList').addEventListener('click', (e) => {
      const el = e.target.closest('[data-room]');
      if (el) selectRoom(el.dataset.room);
    });
    $('peersList').addEventListener('click', (e) => {
      const el = e.target.closest('[data-peer]');
      if (el) selectPeer(el.dataset.peer);
    });

    render();
  }

  return { init, saveProfile, sendMsg, toggleMic, sendPartyBurst, openChest, claimReward, launchWar };
})();

window.addEventListener('DOMContentLoaded', () => ArenaEngine.init());
