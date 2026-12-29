(function () {
  'use strict';

  const STORAGE_KEY = 'dgn_autopilot_queue_v1';
  const AMAZON_TAG = 'dgnstore06-21';
  const JFORCE_URL = 'https://jforce.jumia.com.eg/';
  const NOON_CODES = ['FTFTU', 'WOZXS', 'OMKJP'];

  const state = Object.assign(
    {
      recentIds: [],
      lastBatch: [],
      slot: 'auto'
    },
    JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
  );

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function detectSlot() {
    if (state.slot && state.slot !== 'auto') return state.slot;
    const h = new Date().getHours();
    if (h < 12) return 'morning';
    if (h < 18) return 'afternoon';
    return 'evening';
  }

  function scoreItem(item, slot) {
    const clicksMap = (window.state && window.state.clicks) || {};
    const clicks = clicksMap[item.id] || item.clicks || 0;
    const disc = Number(item.disc || 0);
    const price = Number(item.price || 0);
    const cat = String(item.cat || '');
    const penalty = state.recentIds.includes(item.id) ? -60 : 0;

    let slotBonus = 0;
    if (slot === 'morning' && (cat.includes('عطور') || cat.includes('منزل'))) slotBonus += 15;
    if (slot === 'afternoon' && (cat.includes('موبايلات') || cat.includes('إلكترونيات'))) slotBonus += 15;
    if (slot === 'evening' && (cat.includes('جملة') || cat.includes('ألعاب') || cat.includes('ملابس'))) slotBonus += 15;

    return disc * 2 + clicks * 0.8 - price / 2000 + slotBonus + penalty;
  }

  function buildQueue(count) {
    const list = Array.isArray(window.ALL) ? window.ALL.slice() : [];
    if (!list.length) return [];

    const slot = detectSlot();
    const limit = Math.max(1, Math.min(12, Number(count) || 5));
    const usedCats = new Set();

    const sorted = list.sort((a, b) => scoreItem(b, slot) - scoreItem(a, slot));
    const picked = [];

    for (const item of sorted) {
      if (picked.length >= limit) break;
      if (picked.length < 3 && usedCats.has(item.cat)) continue;
      picked.push(item);
      usedCats.add(item.cat);
    }

    for (const item of sorted) {
      if (picked.length >= limit) break;
      if (!picked.some((p) => p.id === item.id)) picked.push(item);
    }

    state.lastBatch = picked.map((p) => ({
      id: p.id,
      title: p.title,
      cat: p.cat,
      price: p.price,
      disc: p.disc,
      url: p.url
    }));
    state.recentIds = Array.from(new Set(picked.map((p) => p.id).concat(state.recentIds))).slice(0, 30);
    save();
    return picked;
  }

  function formatBatchText(items) {
    const slot = detectSlot();
    const slotLabel =
      slot === 'morning' ? 'صباحية' : slot === 'afternoon' ? 'ظهيرة' : 'مسائية';
    const header = [
      `🗓️ دفعة نشر ${slotLabel} — DGN Store`,
      `🎟️ أكواد نون: ${NOON_CODES.join(' / ')} | أمازون: ${AMAZON_TAG} | جوميا: ${JFORCE_URL}`,
      ''
    ].join('\n');

    const body = items
      .map(
        (p, idx) =>
          `${idx + 1}. ${p.title} — ${Number(p.price || 0).toLocaleString('en-US')} ج.م (-${p.disc || 0}%)\n   ${p.url}`
      )
      .join('\n\n');

    return header + body;
  }

  function ensurePanel() {
    const page = document.getElementById('page-autopilot');
    if (!page || document.getElementById('dgnSchedulerPanel')) return;

    const panel = document.createElement('div');
    panel.className = 'panel';
    panel.id = 'dgnSchedulerPanel';
    panel.innerHTML =
      '<div class="sec-head">' +
        '<h3>🗓️ مُجدوِل الدفعات ومنع التكرار</h3>' +
        '<select id="dgnSlotSelect" style="padding:5px 8px;border-radius:9px;border:1px solid var(--b);background:var(--s2);color:var(--t);font-weight:700">' +
          '<option value="auto">تلقائي حسب الوقت</option>' +
          '<option value="morning">صباحي</option>' +
          '<option value="afternoon">ظهيرة</option>' +
          '<option value="evening">مسائي</option>' +
        '</select>' +
      '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' +
        '<button class="btn ba" id="dgnBuildBatchBtn">⚡ توليد دفعة (5 عروض)</button>' +
        '<button class="btn" id="dgnCopyBatchBtn">📋 نسخ الدفعة</button>' +
        '<button class="btn" id="dgnExportBatchBtn">💾 تنزيل JSON</button>' +
      '</div>' +
      '<pre id="dgnBatchPreview" style="margin-top:10px;padding:10px;border-radius:12px;background:var(--s2);border:1px solid var(--b);font-size:11.5px;white-space:pre-wrap;line-height:1.65;max-height:240px;overflow:auto"></pre>';

    page.appendChild(panel);

    const sel = document.getElementById('dgnSlotSelect');
    sel.value = state.slot || 'auto';
    sel.onchange = () => {
      state.slot = sel.value;
      save();
      renderBatch();
    };

    document.getElementById('dgnBuildBatchBtn').onclick = () => {
      buildQueue(5);
      renderBatch();
      if (typeof window.toast === 'function') window.toast('تم تجهيز دفعة جديدة بدون تكرار ✅');
    };

    document.getElementById('dgnCopyBatchBtn').onclick = () => {
      const txt = document.getElementById('dgnBatchPreview')?.textContent || '';
      if (txt && typeof window.copyCode === 'function') window.copyCode(txt);
    };

    document.getElementById('dgnExportBatchBtn').onclick = () => {
      const blob = new Blob([JSON.stringify(state.lastBatch, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dgn-batch-${Date.now()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    renderBatch();
  }

  function renderBatch() {
    const pre = document.getElementById('dgnBatchPreview');
    if (!pre) return;
    const items = state.lastBatch.length ? state.lastBatch : buildQueue(5);
    pre.textContent = items.length ? formatBatchText(items) : 'لا توجد عروض محملة بعد.';
  }

  window.DGN_SCHEDULER = {
    version: '1.0.0',
    buildQueue,
    formatBatchText,
    resetRecent() {
      state.recentIds = [];
      save();
    }
  };

  function boot() {
    ensurePanel();
    const obs = new MutationObserver(() => ensurePanel());
    obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else setTimeout(boot, 500);
})();
