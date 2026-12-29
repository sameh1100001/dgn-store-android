(function () {
  const AMAZON_TAG = 'dgnstore06-21';
  const NOON_CODES = ['FTFTU', 'WOZXS', 'OMKJP'];

  function buildChannelPost(item, channel) {
    if (!item) return '';
    const code = NOON_CODES[Math.floor(Math.random() * NOON_CODES.length)];
    const price = Number(item.price || 0).toLocaleString('en-US');
    const old = Number(item.old || 0).toLocaleString('en-US');
    const disc = Number(item.disc || 0);

    if (channel === 'fb') {
      return `🔥 لقطة ${item.cat || 'عروض'} من DGN STORE\n${item.title}\nالسعر: ${price} ج.م بدل ${old} ج.م (خصم ${disc}%)\nكود نون: ${code} | أمازون: ${AMAZON_TAG}\n${item.url}`;
    }
    if (channel === 'tg') {
      return `⚡ *${item.title}*\n💰 ${price} ج.م (-${disc}%)\n🎟️ نون: \`${code}\`\n🔗 ${item.url}`;
    }
    if (channel === 'tt') {
      return `أرخص ${item.cat || 'منتج'} شفته النهاردة بـ ${price} ج.م بس! 🔥 #عروض #توفير #DGN_STORE`;
    }
    return `🛒 ${item.title} — ${price} ج.م (خصم ${disc}%)\nكود نون: ${code}\n${item.url}`;
  }

  function injectChannelSelect() {
    const styleSel = document.getElementById('autoPostStyle');
    if (!styleSel || document.getElementById('autoChannelSel')) return;

    const chSel = document.createElement('select');
    chSel.id = 'autoChannelSel';
    chSel.style.cssText = 'padding:7px 10px;border-radius:10px;border:1px solid var(--b);background:var(--s2);color:var(--t);font-weight:700';
    chSel.innerHTML = `
      <option value="wa">واتساب / جروبات</option>
      <option value="fb">فيسبوك</option>
      <option value="tg">تيليجرام</option>
      <option value="tt">ريلز / تيك توك</option>
    `;
    styleSel.parentNode.insertBefore(chSel, styleSel.nextSibling);

    const applyChannel = () => {
      const list = Array.isArray(window.ALL) ? window.ALL : [];
      const curId = (window.DGN_AUTOPILOT && window.DGN_AUTOPILOT.pickBestDeal) ? (window.DGN_AUTOPILOT.pickBestDeal('الكل') || {}).id : '';
      const item = list.find(x => x.id === (window.__dgnPostItemId || curId)) || list[0];
      const out = document.getElementById('autoPostOutput');
      if (item && out) {
        out.dataset.manualEdit = '';
        out.value = buildChannelPost(item, chSel.value);
      }
    };

    chSel.addEventListener('change', applyChannel);
    window.DGN_OPEN_ITEM_POST = function (id) {
      window.__dgnPostItemId = id;
      const item = (Array.isArray(window.ALL) ? window.ALL : []).find(x => x.id === id);
      const out = document.getElementById('autoPostOutput');
      const titleEl = document.getElementById('autoPickedTitle');
      if (item && titleEl) titleEl.textContent = `${item.title} (${item.price} ج.م)`;
      if (item && out) {
        out.dataset.manualEdit = '';
        out.value = buildChannelPost(item, chSel.value);
      }
      if (typeof window.gp === 'function') window.gp('autopilot');
    };
  }

  function injectCardPostButtons() {
    document.querySelectorAll('.card .actions').forEach(actions => {
      if (actions.querySelector('.dgn-post-btn')) return;
      const card = actions.closest('.card');
      const link = card && card.querySelector('a.ilink[onclick*="trackClick"]');
      const match = link && (link.getAttribute('onclick') || '').match(/trackClick\('([^']+)'\)/);
      const id = match && match[1];
      if (!id) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn dgn-post-btn';
      btn.style.padding = '6px 7px';
      btn.title = 'توليد بوست';
      btn.textContent = '📣';
      btn.onclick = () => window.DGN_OPEN_ITEM_POST && window.DGN_OPEN_ITEM_POST(id);
      actions.appendChild(btn);
    });
  }

  function runSanityHeal() {
    if (!Array.isArray(window.ALL)) return;
    window.ALL.forEach(item => {
      if (!item) return;
      item.price = Math.max(12, Math.round(Number(item.price) || 12));
      item.old = Math.max(item.price + 20, Math.round(Number(item.old) || item.price * 1.2));
      item.disc = Math.min(75, Math.max(5, Math.round((1 - (item.price / item.old)) * 100)));
    });
  }

  function boot() {
    runSanityHeal();
    injectChannelSelect();
    injectCardPostButtons();

    const obs = new MutationObserver(() => {
      injectChannelSelect();
      injectCardPostButtons();
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else setTimeout(boot, 400);
})();
