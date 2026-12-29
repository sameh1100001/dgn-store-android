(function () {
  'use strict';

  const STORAGE_KEY = 'dgn_ai_engine_history_v1';
  const AMAZON_TAG = 'dgnstore06-21';
  const JFORCE_URL = 'https://jforce.jumia.com.eg/';
  const NOON_CODES = ['FTFTU', 'WOZXS', 'OMKJP'];

  let endpointUrl = '';
  let modalEl = null;

  function readHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function writeHistory(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 40)));
    } catch (_) {}
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getCatalog() {
    return Array.isArray(window.ALL) ? window.ALL : [];
  }

  function extractBudget(text) {
    const match = String(text || '').match(/(\d{2,6})/);
    return match ? Number(match[1]) : null;
  }

  function recommendProducts(query, limit) {
    const q = String(query || '').toLowerCase().trim();
    const budget = extractBudget(q);
    const items = getCatalog().slice();

    if (!items.length) return [];

    const scored = items.map((item) => {
      let score = 0;
      const title = String(item.title || '').toLowerCase();
      const cat = String(item.cat || '').toLowerCase();
      const price = Number(item.price || 0);
      const disc = Number(item.disc || 0);

      if (q) {
        const tokens = q.split(/\s+/).filter((t) => t.length > 1);
        tokens.forEach((tok) => {
          if (title.includes(tok)) score += 6;
          if (cat.includes(tok)) score += 4;
        });
      }
      if (budget) {
        score += price <= budget ? 8 : -5;
      }
      if (q.includes('أرخص') || q.includes('ارخص')) {
        score += Math.max(0, 15 - price / 500);
      }
      if (q.includes('خصم') || q.includes('أقوى') || q.includes('ترند')) {
        score += disc * 0.2;
      }
      return { item, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit || 4).map((x) => x.item);
  }

  function generateCopy(product) {
    const p = product || recommendProducts('ترند', 1)[0];
    if (!p) {
      return `🔥 عروض DGN Store متاحة الآن — أمازون (${AMAZON_TAG})، جوميا JForce (${JFORCE_URL})، وأكواد نون: ${NOON_CODES.join(' / ')}`;
    }
    return [
      `🔥 ${p.title}`,
      `💰 السعر: ${p.price} ج.م (خصم ${p.disc || 0}%)`,
      `🎟️ أكواد نون: ${NOON_CODES.join(' / ')}`,
      `🛒 أمازون: https://www.amazon.eg/s?k=${encodeURIComponent(p.title)}&tag=${AMAZON_TAG}`,
      `🛍️ جوميا JForce: ${JFORCE_URL}`
    ].join('\n');
  }

  function summarizeStoreHealth() {
    const catalogCount = getCatalog().length;
    const sentinel =
      window.DGN_SENTINEL && typeof window.DGN_SENTINEL.getReport === 'function'
        ? window.DGN_SENTINEL.getReport()
        : null;
    const ideasCount =
      window.DGN_STUDIO && typeof window.DGN_STUDIO.getIdeas === 'function'
        ? window.DGN_STUDIO.getIdeas().length
        : 0;

    return {
      catalogCount,
      ideasCount,
      sentinelFixes: sentinel ? sentinel.fixesCount : 0,
      sentinelWarnings: sentinel ? sentinel.warningsCount : 0
    };
  }

  async function askLocalOrRemote(prompt) {
    const clean = String(prompt || '').trim();
    if (!clean) return 'اكتب سؤالك أو ميزانيتك أولاً.';

    if (endpointUrl) {
      try {
        const res = await fetch(endpointUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: clean, summary: summarizeStoreHealth() })
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.reply) return String(data.reply);
        }
      } catch (_) {}
    }

    if (/بوست|تسويق|فيسبوك|واتساب|وصف/i.test(clean)) {
      const top = recommendProducts(clean, 1)[0];
      return generateCopy(top);
    }

    if (/فحص|صحة|تقرير|قانون/i.test(clean)) {
      const h = summarizeStoreHealth();
      return `📊 ملخص المحرك: ${h.catalogCount} عرض • ${h.ideasCount} فكرة مشاهدات • إصلاحات الحارس: ${h.sentinelFixes} • تنبيهات: ${h.sentinelWarnings}`;
    }

    const picks = recommendProducts(clean, 3);
    if (!picks.length) {
      return 'لا توجد منتجات محملة بعد؛ جرّب تشغيل المزامنة ثم أعد المحاولة.';
    }

    const lines = picks.map((p) => `• ${p.title} — ${p.price} ج.م (-${p.disc || 0}%)`);
    return `🤖 ترشيحات ذكية لطلبك:\n${lines.join('\n')}\n🎟️ أكواد نون: ${NOON_CODES.join(' / ')}`;
  }

  function renderHistory() {
    const box = document.getElementById('dgnAiHistory');
    if (!box) return;
    const hist = readHistory();
    box.innerHTML = hist
      .slice(0, 8)
      .map(
        (entry) =>
          `<div style="background:#221346;border:1px solid #3b2373;border-radius:10px;padding:8px;margin-top:6px;font-size:12px;white-space:pre-line">` +
          `<div style="color:#ffd700;font-weight:700">أنت: ${esc(entry.q)}</div>` +
          `<div style="color:#f8fafc;margin-top:4px">${esc(entry.a)}</div>` +
          `</div>`
      )
      .join('');
  }

  function buildModal() {
    if (document.getElementById('dgnAiModal')) return;

    const wrap = document.createElement('div');
    wrap.id = 'dgnAiModal';
    wrap.style.cssText =
      'position:fixed;inset:0;z-index:2100;background:rgba(5,2,13,.84);display:none;align-items:center;justify-content:center;padding:12px';

    wrap.innerHTML =
      '<div style="width:min(460px,100%);max-height:90dvh;overflow:auto;background:#150c2b;border:1.5px solid #38bdf8;border-radius:18px;padding:14px;color:#f8fafc;direction:rtl">' +
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
          '<strong style="color:#38bdf8;font-size:15px">🤖 محرك DGN الذكي</strong>' +
          '<button type="button" id="dgnAiClose" style="background:#221346;color:#fff;border:1px solid #3b2373;border-radius:9px;padding:4px 10px;cursor:pointer">✕</button>' +
        '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
          '<button type="button" class="dgn-ai-chip" data-q="أرخص موبايل تحت 8000" style="background:#221346;color:#ffd700;border:1px solid #3b2373;border-radius:99px;padding:4px 10px;font-size:11px;cursor:pointer">أرخص عرض</button>' +
          '<button type="button" class="dgn-ai-chip" data-q="اكتب بوست تسويقي لأقوى عرض" style="background:#221346;color:#ffd700;border:1px solid #3b2373;border-radius:99px;padding:4px 10px;font-size:11px;cursor:pointer">توليد بوست</button>' +
          '<button type="button" class="dgn-ai-chip" data-q="تقرير صحة المتجر" style="background:#221346;color:#ffd700;border:1px solid #3b2373;border-radius:99px;padding:4px 10px;font-size:11px;cursor:pointer">ملخص الصحة</button>' +
        '</div>' +
        '<div style="display:flex;gap:6px;margin-top:10px">' +
          '<input id="dgnAiInput" type="text" placeholder="اطلب ترشيح، ميزانية، أو بوست..." style="flex:1;padding:8px 10px;border-radius:10px;border:1px solid #3b2373;background:#221346;color:#fff;font-size:12px">' +
          '<button type="button" id="dgnAiSend" style="background:#0ea5e9;color:#fff;border:none;border-radius:10px;padding:8px 12px;font-weight:800;cursor:pointer">تشغيل</button>' +
        '</div>' +
        '<div id="dgnAiHistory" style="margin-top:8px"></div>' +
      '</div>';

    document.body.appendChild(wrap);
    modalEl = wrap;

    document.getElementById('dgnAiClose').onclick = closeAi;
    document.getElementById('dgnAiSend').onclick = async () => {
      const inp = document.getElementById('dgnAiInput');
      const q = (inp?.value || '').trim();
      if (!q) return;
      const a = await askLocalOrRemote(q);
      const hist = readHistory();
      hist.unshift({ q, a, at: new Date().toISOString() });
      writeHistory(hist);
      if (inp) inp.value = '';
      renderHistory();
    };

    wrap.querySelectorAll('.dgn-ai-chip').forEach((btn) => {
      btn.onclick = () => {
        const inp = document.getElementById('dgnAiInput');
        if (inp) inp.value = btn.dataset.q || '';
        document.getElementById('dgnAiSend').click();
      };
    });
  }

  function injectMenuButton() {
    const menu = document.getElementById('moreMenu');
    if (!menu || document.getElementById('dgnAiMenuBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'dgnAiMenuBtn';
    btn.className = 'ditem';
    btn.type = 'button';
    btn.textContent = '🤖 محرك DGN الذكي';
    btn.addEventListener('click', () => {
      if (typeof window.closeMoreMenu === 'function') window.closeMoreMenu();
      openAi();
    });
    menu.prepend(btn);
  }

  function openAi() {
    buildModal();
    renderHistory();
    modalEl.style.display = 'flex';
  }

  function closeAi() {
    if (modalEl) modalEl.style.display = 'none';
  }

  window.DGN_AI_ENGINE = {
    version: '1.0.0',
    open: openAi,
    close: closeAi,
    ask: askLocalOrRemote,
    recommend: recommendProducts,
    generateCopy,
    summarize: summarizeStoreHealth,
    setEndpoint(url) {
      endpointUrl = String(url || '').trim();
    }
  };

  function boot() {
    injectMenuButton();
    buildModal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      boot();
      setTimeout(injectMenuButton, 300);
    });
  } else {
    boot();
    setTimeout(injectMenuButton, 300);
  }
})();
