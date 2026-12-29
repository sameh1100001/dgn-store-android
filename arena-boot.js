(function () {
  if (!window.ArenaRoomUI || !window.ArenaLocalStore) return;

  function val(id, fallback) {
    const el = document.getElementById(id);
    return (el && String(el.value || '').trim()) || fallback;
  }

  function smartReply(roomId, text) {
    const t = String(text || '').toLowerCase();
    if (roomId === 'deals' || t.includes('كوبون') || t.includes('عرض') || t.includes('خصم')) {
      return 'جرّب تراجع أكواد نون FTFTU / WOZXS / OMKJP أو تقارن السعر بين أمازون مصر وجوميا قبل الدفع.';
    }
    if (roomId === 'gaming') {
      return 'مجلس الجيمرز شغال! تحب نعمل تحدي سريع أو نشارك ترشيحات سماعات وماوسات؟';
    }
    if (roomId === 'lounge') {
      return 'أحلى سهرة في الاستراحة — تحب تفتح الغرفة السرية ولا تكمل دردشة هنا؟';
    }
    return 'وصلت رسالتك في غرفة الاحتفال الكبرى! تحب نولّع الحفلة بـ +15 XP؟';
  }

  function bindSendHook() {
    const prevSend = window.dgnSendWithAi;
    window.dgnSendWithAi = async function () {
      const inp = document.getElementById('chatInput');
      const txt = inp ? String(inp.value || '').trim() : '';
      if (!txt) {
        if (typeof prevSend === 'function') return prevSend();
        return;
      }

      const roomId = ArenaRoomUI.getRoom();
      const sender = val('nickInput', 'سامح');
      const avatar = val('avatarSel', '🦁');
      const roleLabel = val('specSel', 'عضو');

      ArenaRoomUI.pushMessage({
        sender,
        avatar,
        role_label: roleLabel,
        body: txt
      });

      if (window.ArenaRealtime && typeof ArenaRealtime.send === 'function') {
        try {
          await ArenaRealtime.send({ roomId, sender, avatar, roleLabel, body: txt });
        } catch (e) {}
      }

      if (inp) inp.value = '';

      const aiBtn = document.getElementById('dgnAiBtn');
      const aiEnabled = !aiBtn || !aiBtn.textContent.includes('متوقف');
      if (aiEnabled) {
        setTimeout(() => {
          ArenaRoomUI.pushMessage({
            sender: 'DGN AI',
            avatar: '🤖',
            role_label: 'مساعد ذكي',
            body: smartReply(roomId, txt)
          });
        }, 450);
      }
    };
  }

  function addBackupButton() {
    const topLinks = document.querySelector('.dgn-top-links');
    if (!topLinks || document.getElementById('dgnExportBtn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'dgnExportBtn';
    btn.className = 'dgn-mini-btn';
    btn.textContent = '💾 نسخة احتياطية';
    btn.addEventListener('click', () => {
      const data = ArenaLocalStore.exportSnapshot();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'dgn-arena-backup.json';
      a.click();
      URL.revokeObjectURL(url);
    });
    topLinks.appendChild(btn);
  }

  function boot() {
    addBackupButton();
    ArenaRoomUI.renderRoomsList('roomsList', (room) => {
      window.__dgnActiveRoom = room.id;
      document.dispatchEvent(new CustomEvent('dgn:room-change', { detail: { roomId: room.id } }));
    });
    ArenaRoomUI.setRoom('party');
    bindSendHook();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
