(function () {
  const STORAGE_KEY = 'dgn_autopilot_v1';
  const AMAZON_TAG = 'dgnstore06-21';
  const NOON_CODES = ['FTFTU', 'WOZXS', 'OMKJP'];

  const state = Object.assign({
    enabled: true,
    intervalSec: 900,
    lastRunAt: '',
    pickedId: '',
    history: []
  }, JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'));

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function getCatalog() {
    return Array.isArray(window.ALL) ? window.ALL : [];
  }

  function pickBestDeal(cat) {
    const list = getCatalog().filter(x => !cat || cat === 'الكل' || x.cat === cat);
    if (!list.length) return null;
    const clicksMap = (window.state && window.state.clicks) || {};
    return [...list].sort((a, b) => {
      const scoreA = (Number(a.disc) || 0) * 2 + (clicksMap[a.id] || a.clicks || 0);
      const scoreB = (Number(b.disc) || 0) * 2 + (clicksMap[b.id] || b.clicks || 0);
      return scoreB - scoreA;
    })[0];
  }

  function buildPostText(item, style) {
    if (!item) return '';
    const code = NOON_CODES[Math.floor(Math.random() * NOON_CODES.length)];
    const saved = Math.max(0, (Number(item.old) || 0) - (Number(item.price) || 0));
    if (style === 'compare') {
      return [
        `⚡ مقارنة سريعة من DGN STORE`,
        `📦 ${item.title}`,
        `💰 السعر الآن: ${Number(item.price).toLocaleString('en-US')} ج.م (بدل ${Number(item.old).toLocaleString('en-US')} ج.م)`,
        `✅ وفّر ${saved.toLocaleString('en-US')} ج.م (خصم ${item.disc || 0}%)`,
        `🎟️ كود نون: ${code} | أمازون: ${AMAZON_TAG}`,
        `🔗 الرابط: ${item.url}`
      ].join('\n');
    }
    return [
      `🔥 عرض لقطة من DGN STORE`,
      `${item.title} — بـ ${Number(item.price).toLocaleString('en-US')} ج.م فقط!`,
      `خصم ${item.disc || 0}% • أكواد نون: ${NOON_CODES.join(' / ')}`,
      `🛒 اطلب من هنا: ${item.url}`
    ].join('\n');
  }

  function runBrainCycle(silent) {
    if (!state.enabled) return null;
    const best = pickBestDeal('الكل');
    if (!best) return null;
    state.pickedId = best.id;
    state.lastRunAt = new Date().toLocaleTimeString('ar-EG');
    save();
    const out = document.getElementById('autoPostOutput');
    const titleEl = document.getElementById('autoPickedTitle');
    if (titleEl) titleEl.textContent = `${best.title} (${best.price} ج.م)`;
    if (out && !out.dataset.manualEdit) {
      const style = (document.getElementById('autoPostStyle') || {}).value || 'deal';
      out.value = buildPostText(best, style);
    }
    if (!silent && typeof window.toast === 'function') {
      window.toast('🧠 العقل التلقائي حدّث أفضل عرض للنشر');
    }
    return best;
  }

  function ensureStudioUI() {
    if (document.getElementById('page-autopilot')) return;
    const footer = document.getElementById('dgnFooter');
    if (!footer) return;

    const sec = document.createElement('section');
    sec.className = 'page';
    sec.id = 'page-autopilot';
    sec.innerHTML = `
      <div class="panel">
        <div class="sec-head">
          <h3>🧠 العقل التلقائي وصانع البوستات</h3>
          <button class="btn ${state.enabled ? 'bq' : ''}" id="autoToggleBtn">
            ${state.enabled ? '🟢 شغال تلقائي' : '⚪ متوقف'}
          </button>
        </div>
        <div style="font-size:12px;color:var(--m);margin-bottom:8px">
          أفضل عرض مرشح: <b id="autoPickedTitle" style="color:var(--g)">جاري التحليل...</b>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
          <select id="autoPostStyle" style="padding:7px 10px;border-radius:10px;border:1px solid var(--b);background:var(--s2);color:var(--t);font-weight:700">
            <option value="deal">بوست عرض سريع</option>
            <option value="compare">بوست مقارنة وتوفير</option>
          </select>
          <button class="btn bp" id="autoRefreshBtn">⚡ توليد بوست جديد</button>
          <button class="btn ba" id="autoCopyBtn">📋 نسخ البوست</button>
          <button class="btn bw" id="autoWaBtn">واتساب</button>
          <button class="btn" id="autoImgBtn">🖼️ صورة عرض</button>
        </div>
        <textarea id="autoPostOutput" rows="7" style="width:100%;padding:10px;border-radius:12px;border:1px solid var(--b);background:var(--s2);color:var(--t);font-size:12.5px;line-height:1.7"></textarea>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
          <button class="btn bq" id="autoSaveHistBtn">💾 حفظ في سجل البوستات</button>
          <span id="autoLastRun" style="font-size:11px;color:var(--m);margin-inline-start:auto">آخر فحص: ${state.lastRunAt || 'الآن'}</span>
        </div>
      </div>
      <div class="panel">
        <h3>🗂️ سجل البوستات المحفوظة</h3>
        <div id="autoHistoryList" style="margin-top:8px;font-size:12px"></div>
      </div>
    `;
    footer.parentNode.insertBefore(sec, footer);

    const stabs = document.querySelector('.stabs');
    if (stabs && !stabs.querySelector('[data-p="autopilot"]')) {
      const b = document.createElement('button');
      b.className = 'stab';
      b.dataset.p = 'autopilot';
      b.textContent = '🧠 بوستات AI';
      b.onclick = () => window.gp && window.gp('autopilot');
      stabs.appendChild(b);
    }

    const out = document.getElementById('autoPostOutput');
    out.addEventListener('input', () => { out.dataset.manualEdit = '1'; });

    document.getElementById('autoToggleBtn').onclick = () => {
      state.enabled = !state.enabled;
      save();
      ensureStudioUI();
      if (state.enabled) runBrainCycle(false);
    };
    document.getElementById('autoRefreshBtn').onclick = () => {
      out.dataset.manualEdit = '';
      runBrainCycle(false);
    };
    document.getElementById('autoCopyBtn').onclick = () => {
      if (typeof window.copyCode === 'function') window.copyCode(out.value);
    };
    document.getElementById('autoWaBtn').onclick = () => {
      window.open('https://wa.me/?text=' + encodeURIComponent(out.value), '_blank');
    };
    document.getElementById('autoImgBtn').onclick = () => {
      if (state.pickedId && typeof window.shareProductCardImage === 'function') {
        window.shareProductCardImage(state.pickedId);
      }
    };
    document.getElementById('autoSaveHistBtn').onclick = () => {
      if (!out.value.trim()) return;
      state.history.unshift({ text: out.value.trim(), at: new Date().toLocaleTimeString('ar-EG') });
      state.history = state.history.slice(0, 12);
      save();
      renderHistory();
      if (typeof window.toast === 'function') window.toast('تم حفظ البوست ✅');
    };

    renderHistory();
    runBrainCycle(true);
  }

  function renderHistory() {
    const el = document.getElementById('autoHistoryList');
    if (!el) return;
    if (!state.history.length) {
      el.innerHTML = '<div style="color:var(--m)">لا توجد بوستات محفوظة بعد.</div>';
      return;
    }
    el.innerHTML = state.history.map((h, i) => `
      <div class="leader-item" style="flex-direction:column;align-items:stretch;gap:6px">
        <div style="white-space:pre-line;font-size:11.5px">${h.text.replace(/</g, '&lt;')}</div>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span style="color:var(--m);font-size:10.5px">${h.at}</span>
          <button class="cb" onclick="window.copyCode && window.copyCode(decodeURIComponent('${encodeURIComponent(h.text)}'))">نسخ</button>
        </div>
      </div>
    `).join('');
  }

  function boot() {
    ensureStudioUI();
    setInterval(() => {
      if (state.enabled && !document.hidden) {
        const out = document.getElementById('autoPostOutput');
        if (out) out.dataset.manualEdit = '';
        runBrainCycle(true);
        const lr = document.getElementById('autoLastRun');
        if (lr) lr.textContent = 'آخر فحص: ' + state.lastRunAt;
      }
    }, state.intervalSec * 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else setTimeout(boot, 300);

  window.DGN_AUTOPILOT = { runBrainCycle, pickBestDeal, buildPostText };
})();
