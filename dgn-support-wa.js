(function () {
  'use strict';

  const WA_LOCAL = '01158004119';
  const WA_INTL = '201158004119';
  const AMAZON_TAG = 'dgnstore06-21';
  const JFORCE_URL = 'https://jforce.jumia.com.eg/';
  const NOON_CODES = ['FTFTU', 'WOZXS', 'OMKJP'];

  const WA_STORAGE_KEY = 'dgn_support_wa_v2';
  const LAB_STORAGE_KEY = 'dgn_community_lab_v2';

  const waState = Object.assign(
    {
      customerName: '',
      topic: 'استفسار عن عرض',
      orderOrCode: '',
      notes: '',
      history: []
    },
    readJson(WA_STORAGE_KEY, {})
  );

  const labState = Object.assign(
    {
      notes: []
    },
    readJson(LAB_STORAGE_KEY, {})
  );

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  function esc(v) {
    return String(v || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function clean(v) {
    return String(v || '').replace(/[<>]/g, '').trim();
  }

  function notify(msg) {
    if (typeof window.toast === 'function') {
      window.toast(msg);
    }
  }

  function copyToClipboard(text) {
    const val = String(text || '');
    if (!val) return;
    if (typeof window.copyCode === 'function') {
      window.copyCode(val);
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).catch(() => {});
    }
    notify('تم النسخ ✅');
  }

  /* =========================
     1) خدمة العملاء واتساب
     ========================= */
  function buildWaMessage(overrideTopic) {
    const name = clean(waState.customerName) || 'عميل DGN Store';
    const topic = clean(overrideTopic || waState.topic) || 'خدمة العملاء';
    const ref = clean(waState.orderOrCode);
    const notes = clean(waState.notes);

    const lines = [
      'مرحباً خدمة عملاء DGN Store 👋',
      `الاسم: ${name}`,
      `القسم: ${topic}`
    ];

    if (ref) lines.push(`المنتج / الكود: ${ref}`);
    if (notes) lines.push(`التفاصيل: ${notes}`);

    lines.push(
      `كوبونات نون: ${NOON_CODES.join(' / ')} | أمازون: ${AMAZON_TAG}`,
      `جوميا JForce: ${JFORCE_URL}`,
      `الرابط: ${window.location.href}`
    );

    return lines.join('\n');
  }

  function getWaUrl(msg) {
    return `https://wa.me/${WA_INTL}?text=${encodeURIComponent(msg || buildWaMessage())}`;
  }

  function openWhatsApp(msg, meta) {
    const finalMsg = String(msg || buildWaMessage()).trim();
    waState.history.unshift({
      topic: (meta && meta.topic) || waState.topic || 'واتساب مباشر',
      msg: finalMsg,
      at: new Date().toLocaleString('ar-EG')
    });
    waState.history = waState.history.slice(0, 20);
    writeJson(WA_STORAGE_KEY, waState);
    renderWaHistory();

    const url = getWaUrl(finalMsg);
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win) {
      window.location.href = url;
    }
  }

  function openWaDrawer(presetTopic) {
    const backdrop = document.getElementById('dgnWaDrawerBackdrop');
    if (!backdrop) return;
    if (presetTopic) {
      waState.topic = presetTopic;
      const tSel = document.getElementById('dgnWaTopic');
      if (tSel) tSel.value = presetTopic;
    }
    const prev = document.getElementById('dgnWaPreview');
    if (prev) prev.value = buildWaMessage();
    backdrop.classList.add('open');
  }

  function closeWaDrawer() {
    const backdrop = document.getElementById('dgnWaDrawerBackdrop');
    if (backdrop) backdrop.classList.remove('open');
  }

  function renderWaHistory() {
    const el = document.getElementById('dgnWaHistory');
    if (!el) return;
    if (!waState.history.length) {
      el.innerHTML = '<div style="color:var(--m,#b9afd6);font-size:11.5px;margin-top:8px">لا توجد رسائل سابقة بعد.</div>';
      return;
    }
    el.innerHTML = waState.history
      .slice(0, 5)
      .map(
        (h) => `
        <div class="dgn-wa-hist-item">
          <div style="display:flex;justify-content:space-between;gap:6px;margin-bottom:4px">
            <b>${esc(h.topic)}</b>
            <span style="color:var(--m,#b9afd6)">${esc(h.at)}</span>
          </div>
          <div style="white-space:pre-line;opacity:.92">${esc(h.msg)}</div>
        </div>
      `
      )
      .join('');
  }

  /* =========================
     2) مختبر DGN المجتمعي
     ========================= */
  function renderLabList() {
    const box = document.getElementById('dgnLabList');
    if (!box) return;
    if (!labState.notes.length) {
      box.innerHTML = '<div style="font-size:12px;color:var(--m,#b9afd6)">لا توجد تجارب مسجلة بعد. أضف أول تجربة أو عرض لاختباره.</div>';
      return;
    }
    box.innerHTML = labState.notes
      .map(
        (n, idx) => `
        <div class="dgn-lab-item">
          <span style="font-size:12.5px;flex:1">${esc(n.text)}</span>
          <div style="display:flex;gap:6px;align-items:center">
            <button type="button" class="dgn-lab-btn" data-lab-vote="${idx}">👍 ${Number(n.votes || 0)}</button>
            <button type="button" class="dgn-lab-btn" data-lab-wa="${idx}">واتساب</button>
          </div>
        </div>
      `
      )
      .join('');

    box.querySelectorAll('[data-lab-vote]').forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.getAttribute('data-lab-vote'));
        if (labState.notes[idx]) {
          labState.notes[idx].votes = Number(labState.notes[idx].votes || 0) + 1;
          writeJson(LAB_STORAGE_KEY, labState);
          renderLabList();
        }
      };
    });

    box.querySelectorAll('[data-lab-wa]').forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.getAttribute('data-lab-wa'));
        const item = labState.notes[idx];
        if (!item) return;
        waState.topic = 'مختبر DGN المجتمعي';
        waState.notes = `تجربة من المختبر: ${item.text}`;
        writeJson(WA_STORAGE_KEY, waState);
        openWaDrawer('مختبر DGN المجتمعي');
      };
    });
  }

  function ensureLabSection() {
    if (document.getElementById('page-lab')) return;
    const footer = document.getElementById('dgnFooter') || document.querySelector('footer');
    const sec = document.createElement('section');
    sec.className = 'page';
    sec.id = 'page-lab';
    sec.style.display = 'none';
    sec.innerHTML = `
      <div class="dgn-lab-panel">
        <div class="dgn-lab-head">
          <h3 style="margin:0;font-size:15px">🧪 مختبر DGN المجتمعي</h3>
          <button type="button" class="dgn-lab-btn" id="dgnLabBackBtn">العودة للرئيسية</button>
        </div>
        <p style="font-size:12px;color:var(--m,#b9afd6);margin:0 0 10px">
          اختبار العروض، اقتراحات التسعير، وملاحظات الأعضاء قبل تعميمها أو إرسالها لخدمة العملاء (${WA_LOCAL}).
        </p>
        <div style="display:flex;gap:8px;margin-bottom:10px">
          <input id="dgnLabInput" type="text" class="dgn-wa-field" style="margin:0;flex:1" placeholder="اكتب تجربة أو عرض لاختباره..." />
          <button type="button" class="dgn-wa-btn dgn-wa-primary" id="dgnLabAddBtn" style="flex:0 0 auto">إضافة</button>
        </div>
        <div id="dgnLabList" style="display:flex;flex-direction:column;gap:8px"></div>
      </div>
    `;

    if (footer && footer.parentNode) {
      footer.parentNode.insertBefore(sec, footer);
    } else {
      document.body.appendChild(sec);
    }

    document.getElementById('dgnLabBackBtn').onclick = () => {
      if (typeof window.gp === 'function') {
        window.gp('home');
      }
      sec.style.display = 'none';
      document.querySelectorAll('.page').forEach((p) => {
        if (p.id !== 'page-lab') p.style.display = '';
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    document.getElementById('dgnLabAddBtn').onclick = () => {
      const inp = document.getElementById('dgnLabInput');
      const txt = clean(inp && inp.value);
      if (!txt) return;
      labState.notes.unshift({ id: 'lab_' + Date.now(), text: txt, votes: 1 });
      labState.notes = labState.notes.slice(0, 30);
      writeJson(LAB_STORAGE_KEY, labState);
      inp.value = '';
      renderLabList();
      notify('تمت إضافة التجربة للمختبر ✅');
    };

    renderLabList();
  }

  function openLab() {
    ensureLabSection();
    if (typeof window.gp === 'function') {
      try {
        window.gp('lab');
      } catch (_) {}
    }
    const lab = document.getElementById('page-lab');
    document.querySelectorAll('.page').forEach((p) => {
      p.style.display = p.id === 'page-lab' ? 'block' : 'none';
    });
    if (lab) lab.style.display = 'block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* =========================
     3) الأنماط والربط التلقائي
     ========================= */
  function injectStyles() {
    if (document.getElementById('dgn-support-wa-style')) return;
    const style = document.createElement('style');
    style.id = 'dgn-support-wa-style';
    style.textContent = `
      #dgnWaFab {
        position: fixed;
        right: 14px;
        bottom: 84px;
        z-index: 9990;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 10px 14px;
        border: none;
        border-radius: 999px;
        background: linear-gradient(135deg, #16a34a, #15803d);
        color: #fff;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 800;
        box-shadow: 0 10px 26px rgba(22, 163, 74, 0.42);
        cursor: pointer;
      }
      #dgnWaFab:active { transform: scale(0.96); }
      #dgnWaDrawerBackdrop {
        position: fixed;
        inset: 0;
        z-index: 9995;
        background: rgba(8, 4, 18, 0.72);
        backdrop-filter: blur(4px);
        display: none;
        align-items: flex-end;
        justify-content: center;
      }
      #dgnWaDrawerBackdrop.open { display: flex; }
      #dgnWaDrawer {
        width: min(560px, 100%);
        max-height: 88vh;
        overflow: auto;
        background: var(--s1, #190e33);
        color: var(--t, #ffffff);
        border: 1px solid var(--b, #3c276e);
        border-radius: 20px 20px 0 0;
        padding: 16px;
        box-shadow: 0 -14px 40px rgba(0, 0, 0, 0.55);
      }
      .dgn-wa-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        margin: 10px 0;
      }
      .dgn-wa-chip {
        padding: 9px 10px;
        border-radius: 12px;
        border: 1px solid var(--b, #3c276e);
        background: var(--s2, #110924);
        color: var(--t, #fff);
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        text-align: center;
      }
      .dgn-wa-field {
        width: 100%;
        box-sizing: border-box;
        padding: 9px 11px;
        border-radius: 11px;
        border: 1px solid var(--b, #3c276e);
        background: var(--s2, #110924);
        color: var(--t, #fff);
        font-family: inherit;
        font-size: 12.5px;
        margin-bottom: 8px;
      }
      .dgn-wa-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 6px;
      }
      .dgn-wa-btn {
        flex: 1 1 130px;
        padding: 10px 12px;
        border-radius: 12px;
        border: 1px solid transparent;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
      }
      .dgn-wa-primary { background: #16a34a; color: #fff; }
      .dgn-wa-secondary { background: var(--s2, #110924); color: #fff; border-color: var(--b, #3c276e); }
      .dgn-wa-hist-item {
        padding: 9px 11px;
        border-radius: 12px;
        background: var(--s2, #110924);
        border: 1px solid var(--b, #3c276e);
        margin-top: 8px;
        font-size: 11.5px;
      }
      .dgn-lab-panel {
        margin: 12px;
        padding: 14px;
        border-radius: 16px;
        background: var(--s1, #190e33);
        color: var(--t, #fff);
        border: 1px solid var(--b, #3c276e);
      }
      .dgn-lab-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
      }
      .dgn-lab-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: 9px 12px;
        border-radius: 12px;
        background: var(--s2, #110924);
        border: 1px solid var(--b, #3c276e);
      }
      .dgn-lab-btn {
        padding: 6px 10px;
        border-radius: 10px;
        border: 1px solid var(--b, #3c276e);
        background: var(--s2, #110924);
        color: var(--t, #fff);
        font-family: inherit;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
      }
    `;
    document.head.appendChild(style);
  }

  function ensureUIAndBindings() {
    injectStyles();
    ensureLabSection();

    if (!document.getElementById('dgnWaFab')) {
      const fab = document.createElement('button');
      fab.id = 'dgnWaFab';
      fab.type = 'button';
      fab.setAttribute('aria-label', 'خدمة العملاء واتساب');
      fab.innerHTML = '<span>💬</span><span>خدمة العملاء</span>';
      fab.onclick = () => openWaDrawer();
      document.body.appendChild(fab);
    }

    if (!document.getElementById('dgnWaDrawerBackdrop')) {
      const wrap = document.createElement('div');
      wrap.id = 'dgnWaDrawerBackdrop';
      wrap.innerHTML = `
        <div id="dgnWaDrawer" role="dialog" aria-label="خدمة عملاء DGN Store">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <div>
              <div style="font-size:15px;font-weight:900">💬 خدمة عملاء DGN Store</div>
              <div style="font-size:11.5px;color:var(--m,#b9afd6)">واتساب مباشر: <b dir="ltr">${WA_LOCAL}</b></div>
            </div>
            <button id="dgnWaCloseBtn" type="button" class="dgn-wa-btn dgn-wa-secondary" style="flex:0 0 auto;padding:7px 12px">إغلاق ✕</button>
          </div>

          <div class="dgn-wa-grid">
            <button type="button" class="dgn-wa-chip" data-wa-quick="استفسار عن عرض">🔥 استفسار عن عرض</button>
            <button type="button" class="dgn-wa-chip" data-wa-quick="مساعدة في الطلب والكوبون">🎟️ مساعدة في الكوبون</button>
            <button type="button" class="dgn-wa-chip" data-wa-quick="طلبات جملة وتجار">📦 طلبات جملة</button>
            <button type="button" class="dgn-wa-chip" data-wa-quick="إبلاغ عن رابط أو سعر">🛠️ إبلاغ عن رابط</button>
          </div>

          <input id="dgnWaName" class="dgn-wa-field" type="text" placeholder="اسمك (اختياري)" />
          <select id="dgnWaTopic" class="dgn-wa-field">
            <option value="استفسار عن عرض">استفسار عن عرض</option>
            <option value="مساعدة في الطلب والكوبون">مساعدة في الطلب والكوبون</option>
            <option value="طلبات جملة وتجار">طلبات جملة وتجار</option>
            <option value="إبلاغ عن رابط أو سعر">إبلاغ عن رابط أو سعر</option>
            <option value="مختبر DGN المجتمعي">مختبر DGN المجتمعي</option>
          </select>
          <input id="dgnWaRef" class="dgn-wa-field" type="text" placeholder="اسم المنتج أو كود نون (اختياري)" />
          <textarea id="dgnWaNotes" class="dgn-wa-field" rows="3" placeholder="اكتب رسالتك أو استفسارك..."></textarea>

          <div style="font-size:11.5px;color:var(--m,#b9afd6);margin-bottom:4px">معاينة الرسالة قبل الإرسال:</div>
          <textarea id="dgnWaPreview" class="dgn-wa-field" rows="5"></textarea>

          <div class="dgn-wa-actions">
            <button id="dgnWaSendBtn" type="button" class="dgn-wa-btn dgn-wa-primary">🚀 إرسال على واتساب الآن</button>
            <button id="dgnWaCopyBtn" type="button" class="dgn-wa-btn dgn-wa-secondary">📋 نسخ الرسالة</button>
            <button id="dgnWaCopyNumBtn" type="button" class="dgn-wa-btn dgn-wa-secondary">📞 نسخ ${WA_LOCAL}</button>
          </div>

          <div id="dgnWaHistory"></div>
        </div>
      `;
      document.body.appendChild(wrap);

      const nameEl = document.getElementById('dgnWaName');
      const topicEl = document.getElementById('dgnWaTopic');
      const refEl = document.getElementById('dgnWaRef');
      const notesEl = document.getElementById('dgnWaNotes');
      const prevEl = document.getElementById('dgnWaPreview');

      nameEl.value = waState.customerName || '';
      topicEl.value = waState.topic || 'استفسار عن عرض';
      refEl.value = waState.orderOrCode || '';
      notesEl.value = waState.notes || '';
      prevEl.value = buildWaMessage();

      const syncForm = () => {
        waState.customerName = nameEl.value;
        waState.topic = topicEl.value;
        waState.orderOrCode = refEl.value;
        waState.notes = notesEl.value;
        writeJson(WA_STORAGE_KEY, waState);
        prevEl.value = buildWaMessage();
      };

      [nameEl, topicEl, refEl, notesEl].forEach((el) => {
        el.addEventListener('input', syncForm);
        el.addEventListener('change', syncForm);
      });

      wrap.querySelectorAll('[data-wa-quick]').forEach((btn) => {
        btn.onclick = () => {
          const t = btn.getAttribute('data-wa-quick') || 'خدمة العملاء';
          topicEl.value = t;
          syncForm();
          openWhatsApp(buildWaMessage(t), { topic: t });
        };
      });

      document.getElementById('dgnWaCloseBtn').onclick = closeWaDrawer;
      wrap.addEventListener('click', (e) => {
        if (e.target === wrap) closeWaDrawer();
      });

      document.getElementById('dgnWaSendBtn').onclick = () => {
        openWhatsApp(prevEl.value || buildWaMessage(), { topic: topicEl.value });
      };
      document.getElementById('dgnWaCopyBtn').onclick = () => {
        copyToClipboard(prevEl.value || buildWaMessage());
      };
      document.getElementById('dgnWaCopyNumBtn').onclick = () => {
        copyToClipboard(WA_LOCAL);
      };

      renderWaHistory();
    }

    document.querySelectorAll('a,button,div').forEach((el) => {
      if (el.id === 'dgnWaFab' || el.dataset.dgnBound) return;
      const txt = (el.textContent || '').trim();
      if (!txt || el.children.length > 3) return;

      if (txt.includes('مختبر DGN المجتمعي')) {
        el.dataset.dgnBound = '1';
        el.addEventListener('click', (e) => {
          e.preventDefault();
          openLab();
        });
        return;
      }

      if (/خدمة\s*العملاء|الدعم\s*الفني|تواصل\s*معنا|واتساب/.test(txt) && txt.length < 40) {
        el.dataset.dgnBound = '1';
        el.addEventListener('click', (e) => {
          e.preventDefault();
          openWaDrawer();
        });
      }
    });
  }

  window.DGN_SUPPORT_WA = {
    phoneLocal: WA_LOCAL,
    phoneIntl: WA_INTL,
    open: openWaDrawer,
    close: closeWaDrawer,
    sendDirect: openWhatsApp,
    getUrl: getWaUrl,
    openLab: openLab
  };

  function boot() {
    ensureUIAndBindings();
    const obs = new MutationObserver(() => ensureUIAndBindings());
    obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    setTimeout(boot, 200);
  }
})();
