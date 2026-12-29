(function () {
  if (!window.ArenaRoomUI || !window.ArenaLocalStore) return;

  const REACTIONS = [
    { emoji: '🔥', label: 'نار', xp: 5, war: 10 },
    { emoji: '❤️', label: 'قلب', xp: 3, war: 5 },
    { emoji: '🏷️', label: 'صفقة', xp: 8, war: 15 },
    { emoji: '👏', label: 'تصفيق', xp: 4, war: 6 },
    { emoji: '🎁', label: 'هدية', xp: 12, war: 20 }
  ];

  function bumpCounter(id, delta) {
    const el = document.getElementById(id);
    if (!el) return;
    const cur = parseInt(String(el.textContent || '0').replace(/[^\d-]/g, ''), 10) || 0;
    el.textContent = String(Math.max(0, cur + delta));
  }

  function sendReaction(item) {
    const nickEl = document.getElementById('nickInput');
    const avatarEl = document.getElementById('avatarSel');
    const sender = (nickEl && String(nickEl.value || '').trim()) || 'سامح';
    const avatar = (avatarEl && String(avatarEl.value || '').trim()) || '🦁';

    ArenaRoomUI.pushMessage({
      sender,
      avatar,
      role_label: 'تفاعل سريع',
      body: `${item.emoji} أرسل تفاعل (${item.label}) للغرفة!`
    });

    bumpCounter('xpVal', item.xp);
    bumpCounter('warScore', item.war);
  }

  function mountBar() {
    const chatBox = document.getElementById('chatBox');
    if (!chatBox || document.getElementById('dgnReactionsBar')) return;

    const bar = document.createElement('div');
    bar.id = 'dgnReactionsBar';
    bar.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:8px 0 4px';

    REACTIONS.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dgn-mini-btn';
      btn.textContent = `${item.emoji} ${item.label}`;
      btn.addEventListener('click', () => sendReaction(item));
      bar.appendChild(btn);
    });

    chatBox.insertAdjacentElement('afterend', bar);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountBar);
  } else {
    mountBar();
  }
})();
