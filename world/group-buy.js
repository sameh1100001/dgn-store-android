(function () {
  const world = window.DGN_WORLD;
  if (!world) return;

  const KEY = 'dgn_world_group_buy_v1';

  function loadJoins() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveJoins(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (_) {}
  }

  const joins = loadJoins();

  function getPostKey(title, date) {
    return ['group-buy', title || '', date || ''].join('::');
  }

  function decorateGroupBuy() {
    const state = world.loadState ? world.loadState() : null;
    if (!state || state.activeApp !== 'group-buy') return;

    const listEl = document.getElementById('postsList');
    if (!listEl) return;

    const items = listEl.querySelectorAll('.item');
    items.forEach(function (item) {
      if (item.querySelector('.gb-bar')) return;

      const title = (item.querySelector('b') && item.querySelector('b').textContent) || '';
      const date = (item.querySelectorAll('div')[1] && item.querySelectorAll('div')[1].textContent) || '';
      const key = getPostKey(title, date);

      if (typeof joins[key] !== 'number') joins[key] = 1;

      const bar = document.createElement('div');
      bar.className = 'gb-bar';
      bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;flex-wrap:wrap';

      const countEl = document.createElement('span');
      countEl.style.cssText = 'font-size:11px;color:#fcd34d';
      countEl.textContent = 'المنضمون للشراء: ' + joins[key];

      const joinBtn = document.createElement('button');
      joinBtn.type = 'button';
      joinBtn.textContent = '+ انضم للشراء الجماعي';
      joinBtn.style.cssText = 'background:#f68b1e;color:#0b0618;border:none;border-radius:8px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer';
      joinBtn.addEventListener('click', function () {
        joins[key] += 1;
        saveJoins(joins);
        countEl.textContent = 'المنضمون للشراء: ' + joins[key];
      });

      bar.appendChild(countEl);
      bar.appendChild(joinBtn);
      item.appendChild(bar);
    });
  }

  const origRenderPosts = window.renderPosts;
  if (typeof origRenderPosts === 'function') {
    window.renderPosts = function () {
      origRenderPosts();
      decorateGroupBuy();
    };
  }

  const postsListEl = document.getElementById('postsList');
  if (postsListEl && typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver(function () {
      decorateGroupBuy();
    });
    observer.observe(postsListEl, { childList: true });
  }

  decorateGroupBuy();
})();
