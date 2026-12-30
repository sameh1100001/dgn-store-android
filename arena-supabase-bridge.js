(function () {
  const KEY = 'veloura_sb_simple_v1';
  const OUTBOX = 'veloura_sb_outbox_v1';
  const subs = new Set();
  let client = null;
  let channel = null;

  function loadCfg() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; }
  }
  function saveCfg(cfg) {
    const next = Object.assign({}, loadCfg(), cfg || {});
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (e) {}
    return next;
  }
  function who() {
    try {
      const c = JSON.parse(localStorage.getItem('dgn_legal_consent_v1') || 'null');
      return (c && c.name) || 'سامح';
    } catch (e) { return 'سامح'; }
  }

  function connect(cfg) {
    const c = saveCfg(cfg);
    if (!c.url || !c.anonKey || !window.supabase?.createClient) return false;
    client = window.supabase.createClient(c.url, c.anonKey);
    const table = c.table || 'arena_messages';
    const room = c.channel || 'veloura-room';
    if (channel && client.removeChannel) client.removeChannel(channel);
    channel = client
      .channel(room)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table }, (p) => {
        if (!p || !p.new) return;
        subs.forEach((fn) => { try { fn(p.new); } catch (e) {} });
      })
      .subscribe();
    return true;
  }

  async function send(text, persona) {
    const c = loadCfg();
    const row = {
      sender: who(),
      persona: persona || 'ليلى',
      kind: 'text',
      text: String(text || ''),
      created_at: new Date().toISOString()
    };
    try {
      const q = JSON.parse(localStorage.getItem(OUTBOX) || '[]');
      q.push(row);
      localStorage.setItem(OUTBOX, JSON.stringify(q.slice(-80)));
    } catch (e) {}
    if (!client || !c.table) return { ok: false, local: true, row };
    const { data, error } = await client.from(c.table).insert(row).select().single();
    return error ? { ok: false, error: error.message, row } : { ok: true, row: data };
  }

  async function latest(limit) {
    const c = loadCfg();
    if (!client || !c.table) return [];
    const { data, error } = await client
      .from(c.table)
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit || 20);
    return (!error && Array.isArray(data)) ? data.reverse() : [];
  }

  window.VelouraSync = {
    connect,
    send,
    latest,
    onInsert(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    }
  };

  const initCfg = loadCfg();
  if (initCfg.url && initCfg.anonKey) connect(initCfg);
})();
