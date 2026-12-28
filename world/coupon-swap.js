(function () {
  const world = window.DGN_WORLD;
  if (!world) return;

  const KEY = 'dgn_world_coupon_swap_v1';

  function loadVotes() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveVotes(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (_) {}
  }

  const votes = loadVotes();

  function getPostKey(appId, title, date) {
    return [appId || 'coupon-swap', title || '', date || ''].join('::');
  }

  function decorateCoupons() {
    const state = world.loadState ? world.loadState() : null;
    if (!state || state.activeApp !== 'coupon-swap') return;

    const listEl = document.getElementById('postsList');
    if (!listEl) return;

    const items = listEl.querySelectorAll('.item');
    items.forEach(function (item) {
      if (item.querySelector('.cs-bar')) return;

      const title = (item.querySelector('b') && item.querySelector('b').textContent) || '';
      const date = (item.querySelectorAll('div')[1] && item.querySelectorAll('div')[1].textContent) || '';
      const key = getPostKey('coupon-swap', title, date);

      if (!votes[key]) votes[key] = { working: 0, expired: 0 };

      const bar = document.createElement('div');
      bar.className = 'cs-bar';
      bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;flex-wrap:wrap';

      const status = document.createElement('span');
      status.style.cssText = 'font-size:11px;color:#c4b5fd';
      status.textContent = 'شغال: ' + votes[key].working + ' • منتهي: ' + votes[key].expired;

      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex;gap:6px';

      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.textContent = '✓ شغال';
      okBtn.style.cssText = 'background:#14532d;color:#fff;border:1px solid #22c55e;border-radius:8px;padding:4px 9px;font-size:11px;cursor:pointer';
      okBtn.addEventListener('click', function () {
        votes[key].working += 1;
        saveVotes(votes);
        status.textContent = 'شغال: ' + votes[key].working + ' • منتهي: ' + votes[key].expired;
      });

      const badBtn = document.createElement('button');
      badBtn.type = 'button';
      badBtn.textContent = '✕ منتهي';
      badBtn.style.cssText = 'background:#450a0a;color:#fff;border:1px solid #ef4444;border-radius:8px;padding:4px 9px;font-size:11px;cursor:pointer';
      badBtn.addEventListener('click', function () {
        votes[key].expired += 1;
        saveVotes(votes);
        status.textContent = 'شغال: ' + votes[key].working + ' • منتهي: ' + votes[key].expired;
      });

      actions.appendChild(okBtn);
      actions.appendChild(badBtn);
      bar.appendChild(status);
      bar.appendChild(actions);
      item.appendChild(bar);
    });
  }

  const origRenderPosts = window.renderPosts;
  if (typeof origRenderPosts === 'function') {
    window.renderPosts = function () {
      origRenderPosts();
      decorateCoupons();
    };
  }

  const postsListEl = document.getElementById('postsList');
  if (postsListEl && typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver(function () {
      decorateCoupons();
    });
    observer.observe(postsListEl, { childList: true });
  }

  decorateCoupons();
})();
