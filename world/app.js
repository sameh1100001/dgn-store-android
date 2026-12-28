(function () {
  const world = window.DGN_WORLD;
  if (!world) return;

  const state = world.loadState();
  if (!Array.isArray(state.posts)) {
    state.posts = [];
  }

  const gridEl = document.getElementById('appsGrid');
  const titleEl = document.getElementById('activeTitle');
  const postsEl = document.getElementById('postsList');
  const titleInput = document.getElementById('postTitle');
  const detailsInput = document.getElementById('postDetails');

  function getActiveApp() {
    return world.APPS.find(function (app) { return app.id === state.activeApp; }) || world.APPS[0];
  }

  function renderApps() {
    if (!gridEl) return;
    gridEl.innerHTML = world.APPS.map(function (app) {
      const activeClass = app.id === state.activeApp ? ' active' : '';
      const waveText = app.wave || 'مباشر';
      const typeText = app.type || app.badge || app.tag || 'أداة';
      const descText = app.desc || '';
      return (
        '<div class="card' + activeClass + '" data-app-id="' + app.id + '">' +
          '<b>' + app.name + '</b>' +
          '<div style="font-size:11px;color:#c4b5fd">موجة ' + waveText + ' • ' + typeText + '</div>' +
          '<div style="font-size:12px;margin-top:4px">' + descText + '</div>' +
        '</div>'
      );
    }).join('');

    const current = getActiveApp();
    if (titleEl && current) {
      titleEl.textContent = current.name + (current.desc ? ' — ' + current.desc : '');
    }
    renderPosts();
  }

  function renderPosts() {
    if (!postsEl) return;
    const list = (state.posts || []).filter(function (post) { return post.app === state.activeApp; });
    if (!list.length) {
      postsEl.innerHTML = '<div style="font-size:12px;color:#c4b5fd;margin-top:8px">لا توجد عناصر بعد في هذا القسم.</div>';
      return;
    }
    postsEl.innerHTML = list.map(function (post) {
      return (
        '<div class="item">' +
          '<b>' + post.title + '</b>' +
          '<div style="font-size:12px;color:#c4b5fd">' + (post.details || '') + '</div>' +
          '<div style="font-size:10px;color:#94a3b8">' + (post.date || '') + '</div>' +
        '</div>'
      );
    }).join('');
  }

  if (gridEl) {
    gridEl.addEventListener('click', function (event) {
      const card = event.target.closest('[data-app-id]');
      if (!card) return;
      state.activeApp = card.getAttribute('data-app-id');
      world.saveState(state);
      renderApps();
    });
  }

  window.selectApp = function (id) {
    state.activeApp = id;
    world.saveState(state);
    renderApps();
  };

  window.addPost = function () {
    if (!titleInput || !detailsInput) return;
    const title = titleInput.value.trim();
    const details = detailsInput.value.trim();
    if (!title) return;
    state.posts.unshift({
      app: state.activeApp,
      title: title,
      details: details,
      date: new Date().toLocaleString('ar-EG')
    });
    world.saveState(state);
    titleInput.value = '';
    detailsInput.value = '';
    renderPosts();
  };

  renderApps();
})();
