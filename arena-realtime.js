const ArenaRealtime = (() => {
  let client = null;
  let channel = null;
  let activeRoom = null;
  let connected = false;
  let onMsgCb = null;
  let onStatusCb = null;
  const seenIds = new Set();

  function setStatus(ok, label) {
    connected = ok;
    if (typeof onStatusCb === 'function') onStatusCb(ok, label);
  }

  function init(cfg, { onMessage, onStatus } = {}) {
    onMsgCb = onMessage || null;
    onStatusCb = onStatus || null;

    if (!cfg || !cfg.supabaseUrl || !cfg.supabaseAnonKey || !window.supabase) {
      setStatus(false, 'وضع محلي (بدون سيرفر)');
      return false;
    }

    try {
      client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
      setStatus(true, 'متصل بالسيرفر ✅');
      return true;
    } catch (e) {
      console.warn('ArenaRealtime init error:', e);
      setStatus(false, 'تعذر الاتصال بالسيرفر');
      return false;
    }
  }

  async function loadHistory(roomId, limit = 60) {
    if (!client || !roomId) return [];
    const { data, error } = await client
      .from('arena_messages')
      .select('id, room_id, sender, avatar, role_label, body, is_dm, dm_target, created_at')
      .eq('room_id', roomId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.warn('loadHistory error:', error.message);
      return [];
    }
    const rows = (data || []).reverse();
    rows.forEach((r) => { if (r && r.id != null) seenIds.add(String(r.id)); });
    return rows;
  }

  function subscribeRoom(roomId) {
    if (!client || !roomId) return;
    if (channel && activeRoom === roomId) return;

    if (channel) {
      try { client.removeChannel(channel); } catch (e) {}
      channel = null;
    }

    activeRoom = roomId;
    channel = client
      .channel('arena-room-' + roomId)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'arena_messages', filter: `room_id=eq.${roomId}` },
        (payload) => {
          const row = payload && payload.new;
          if (!row) return;
          const key = row.id != null ? String(row.id) : `${row.created_at}|${row.sender}|${row.body}`;
          if (seenIds.has(key)) return;
          seenIds.add(key);
          if (typeof onMsgCb === 'function') onMsgCb(row);
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setStatus(true, `بث حي: ${roomId} 🟢`);
      });
  }

  async function send({ roomId, sender, avatar, roleLabel, body, isDm = false, dmTarget = null }) {
    if (!client || !roomId || !body) return { ok: false, fallback: true };
    const cleanBody = String(body).trim().slice(0, 500);
    if (!cleanBody) return { ok: false, fallback: false };

    const { data, error } = await client
      .from('arena_messages')
      .insert({
        room_id: roomId,
        sender: String(sender || 'عضو').trim().slice(0, 40),
        avatar: String(avatar || '🦁'),
        role_label: String(roleLabel || 'عضو'),
        body: cleanBody,
        is_dm: !!isDm,
        dm_target: dmTarget
      })
      .select('id')
      .single();

    if (error) {
      console.warn('send error:', error.message);
      return { ok: false, fallback: true, error: error.message };
    }
    if (data && data.id != null) seenIds.add(String(data.id));
    return { ok: true, id: data ? data.id : null };
  }

  return { init, loadHistory, subscribeRoom, send, isConnected: () => connected };
})();
