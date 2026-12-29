(function () {
  'use strict';

  const STORAGE_KEY = 'dgn_studio_ideas_v1';
  const AMAZON_TAG = 'dgnstore06-21';
  const JFORCE_URL = 'https://jforce.jumia.com.eg/';
  const NOON_CODES = ['FTFTU', 'WOZXS', 'OMKJP'];

  let modalEl = null;
  let canvasEl = null;
  let ctx = null;
  let drawing = false;
  let currentColor = '#ffd700';
  let brushSize = 5;
  let eraserMode = false;
  let activeVideoId = 'reel_main';

  function readIdeas() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveIdeas(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 80)));
    } catch (_) {}
  }

  function recordView(vid) {
    activeVideoId = String(vid || activeVideoId || 'reel_main');
    if (window.DGN_BASE && window.DGN_BASE.views && typeof window.DGN_BASE.views.recordVideo === 'function') {
      return window.DGN_BASE.views.recordVideo(activeVideoId);
    }
    const key = 'dgn_studio_views_v1';
    let map = {};
    try {
      map = JSON.parse(localStorage.getItem(key) || '{}');
    } catch (_) {}
    map[activeVideoId] = (Number(map[activeVideoId]) || 0) + 1;
    try {
      localStorage.setItem(key, JSON.stringify(map));
    } catch (_) {}
    return map[activeVideoId];
  }

  function getViews(vid) {
    const id = String(vid || activeVideoId || 'reel_main');
    if (window.DGN_BASE && window.DGN_BASE.views && typeof window.DGN_BASE.views.getVideo === 'function') {
      return Number(window.DGN_BASE.views.getVideo(id) || 0);
    }
    try {
      const map = JSON.parse(localStorage.getItem('dgn_studio_views_v1') || '{}');
      return Number(map[id] || 0);
    } catch (_) {
      return 0;
    }
  }

  function refreshCounters() {
    const vEl = document.getElementById('dgnStudioViewsVal');
    if (vEl) vEl.textContent = String(getViews(activeVideoId));

    const listEl = document.getElementById('dgnStudioIdeasList');
    if (!listEl) return;
    const ideas = readIdeas();
    listEl.innerHTML = ideas.length
      ? ideas
          .slice(0, 12)
          .map(
            (x) =>
              `<div style="background:#221346;border:1px solid #3b2373;border-radius:10px;padding:7px 9px;font-size:12px;margin-top:6px">` +
              `<strong style="color:#ffd700">${escapeHtml(x.author)}</strong>: ${escapeHtml(x.text)}` +
              `</div>`
          )
          .join('')
      : '<div style="font-size:12px;color:#c4b5fd;margin-top:6px">لا توجد أفكار مسجلة بعد — اكتب أول فكرة للمشاهدات.</div>';
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getPos(e) {
    const rect = canvasEl.getBoundingClientRect();
    const clientX = e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches && e.touches[0] ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvasEl.width,
      y: ((clientY - rect.top) / rect.height) * canvasEl.height
    };
  }

  function startDraw(e) {
    if (!ctx) return;
    drawing = true;
    const p = getPos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  }

  function moveDraw(e) {
    if (!drawing || !ctx) return;
    e.preventDefault();
    const p = getPos(e);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brushSize;
    ctx.strokeStyle = eraserMode ? '#150c2b' : currentColor;
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  function endDraw() {
    drawing = false;
  }

  function clearCanvas() {
    if (!ctx || !canvasEl) return;
    ctx.fillStyle = '#150c2b';
    ctx.fillRect(0, 0, canvasEl.width, canvasEl.height);
  }

  function drawDealPoster() {
    if (!ctx || !canvasEl) return;
    const title = (document.getElementById('dgnPosterTitle')?.value || 'عرض خاص من DGN Store').trim();
    const price = (document.getElementById('dgnPosterPrice')?.value || '499 ج.م').trim();

    const grad = ctx.createLinearGradient(0, 0, canvasEl.width, canvasEl.height);
    grad.addColorStop(0, '#2e026d');
    grad.addColorStop(0.6, '#150c2b');
    grad.addColorStop(1, '#4c1d95');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasEl.width, canvasEl.height);

    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 5;
    ctx.strokeRect(14, 14, canvasEl.width - 28, canvasEl.height - 28);

    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 28px Cairo, sans-serif';
    ctx.fillText('DGN Store • استوديو العروض', 32, 62);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px Cairo, sans-serif';
    ctx.fillText(title.slice(0, 38), 32, 128);

    ctx.fillStyle = '#f68b1e';
    ctx.font = 'bold 38px Cairo, sans-serif';
    ctx.fillText(price.slice(0, 20), 32, 185);

    ctx.fillStyle = '#c4b5fd';
    ctx.font = 'bold 18px Cairo, sans-serif';
    ctx.fillText(`نون: ${NOON_CODES.join(' / ')} • أمازون: ${AMAZON_TAG}`, 32, 238);
    ctx.fillText(`جوميا JForce: ${JFORCE_URL}`, 32, 268);
  }

  function downloadPng() {
    if (!canvasEl) return;
    const a = document.createElement('a');
    a.href = canvasEl.toDataURL('image/png');
    a.download = `dgn-studio-${Date.now()}.png`;
    a.click();
    if (typeof window.toast === 'function') window.toast('تم حفظ الرسم PNG 🖼️');
  }

  function submitViewerIdea() {
    const input = document.getElementById('dgnIdeaInput');
    const text = (input?.value || '').trim();
    if (!text) return;

    const author = (window.state && window.state.profileName) || 'مشاهد';
    const ideas = readIdeas();
    ideas.unshift({ author, text, at: new Date().toISOString() });
    saveIdeas(ideas);

    if (window.DGN_BASE && window.DGN_BASE.comments && typeof window.DGN_BASE.comments.add === 'function') {
      window.DGN_BASE.comments.add(activeVideoId, author, text);
    }

    if (input) input.value = '';
    refreshCounters();
    if (typeof window.toast === 'function') window.toast('تم حفظ فكرة المشاهد ✅');
  }

  function buildModal() {
    if (document.getElementById('dgnStudioModal')) return;

    const wrap = document.createElement('div');
    wrap.id = 'dgnStudioModal';
    wrap.style.cssText =
      'position:fixed;inset:0;z-index:2000;background:rgba(5,2,13,.82);display:none;align-items:center;justify-content:center;padding:12px';

    wrap.innerHTML =
      '<div style="width:min(460px,100%);max-height:92dvh;overflow:auto;background:#150c2b;border:1.5px solid #ffd700;border-radius:18px;padding:14px;color:#f8fafc;direction:rtl">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
          '<strong style="color:#ffd700;font-size:15px">🎨 استوديو DGN للرسم وأفكار المشاهدات</strong>' +
          '<button type="button" id="dgnStudioClose" style="background:#221346;color:#fff;border:1px solid #3b2373;border-radius:9px;padding:4px 10px;cursor:pointer">✕</button>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:12px;color:#c4b5fd">' +
          '<span>👁 مشاهدات الفيديو/الريل: <b id="dgnStudioViewsVal" style="color:#ffd700">0</b></span>' +
          '<button type="button" id="dgnStudioAddView" style="background:#059669;color:#fff;border:none;border-radius:9px;padding:4px 10px;font-weight:700;cursor:pointer">+1 مشاهدة</button>' +
        '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;align-items:center">' +
          ['#ffd700', '#f68b1e', '#ec4899', '#38bdf8', '#34d399', '#ffffff']
            .map(
              (c) =>
                `<button type="button" data-color="${c}" class="dgn-cbtn" style="width:24px;height:24px;border-radius:50%;border:2px solid #fff;background:${c};cursor:pointer"></button>`
            )
            .join('') +
          '<button type="button" id="dgnEraserBtn" style="background:#221346;color:#fff;border:1px solid #3b2373;border-radius:9px;padding:4px 9px;font-size:11px;cursor:pointer">ممحاة</button>' +
          '<button type="button" id="dgnClearBtn" style="background:#7f1d1d;color:#fff;border:none;border-radius:9px;padding:4px 9px;font-size:11px;cursor:pointer">مسح</button>' +
        '</div>' +
        '<canvas id="dgnStudioCanvas" width="420" height="290" style="width:100%;height:240px;margin-top:8px;border-radius:12px;border:1px solid #3b2373;background:#150c2b;touch-action:none"></canvas>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
          '<input id="dgnPosterTitle" type="text" placeholder="عنوان بوستر العرض" style="flex:1;min-width:140px;padding:6px 8px;border-radius:9px;border:1px solid #3b2373;background:#221346;color:#fff;font-size:12px">' +
          '<input id="dgnPosterPrice" type="text" placeholder="السعر (مثال: 499 ج.م)" style="width:120px;padding:6px 8px;border-radius:9px;border:1px solid #3b2373;background:#221346;color:#fff;font-size:12px">' +
          '<button type="button" id="dgnDrawPoster" style="background:#f68b1e;color:#fff;border:none;border-radius:9px;padding:6px 10px;font-weight:700;cursor:pointer">ارسم بوستر</button>' +
          '<button type="button" id="dgnSavePng" style="background:#4c1d95;color:#fff;border:1px solid #ffd700;border-radius:9px;padding:6px 10px;font-weight:700;cursor:pointer">حفظ PNG</button>' +
        '</div>' +
        '<div style="display:flex;gap:6px;margin-top:10px">' +
          '<input id="dgnIdeaInput" type="text" placeholder="اكتب فكرة أو تعليق للمشاهدات..." style="flex:1;padding:7px 9px;border-radius:9px;border:1px solid #3b2373;background:#221346;color:#fff;font-size:12px">' +
          '<button type="button" id="dgnSendIdea" style="background:#ffd700;color:#150c2b;border:none;border-radius:9px;padding:7px 12px;font-weight:900;cursor:pointer">إرسال</button>' +
        '</div>' +
        '<div id="dgnStudioIdeasList" style="margin-top:6px"></div>' +
      '</div>';

    document.body.appendChild(wrap);
    modalEl = wrap;
    canvasEl = document.getElementById('dgnStudioCanvas');
    ctx = canvasEl.getContext('2d');
    clearCanvas();

    document.getElementById('dgnStudioClose').onclick = closeStudio;
    document.getElementById('dgnStudioAddView').onclick = () => {
      recordView(activeVideoId);
      refreshCounters();
    };
    document.getElementById('dgnEraserBtn').onclick = () => {
      eraserMode = !eraserMode;
      document.getElementById('dgnEraserBtn').style.borderColor = eraserMode ? '#ffd700' : '#3b2373';
    };
    document.getElementById('dgnClearBtn').onclick = clearCanvas;
    document.getElementById('dgnDrawPoster').onclick = drawDealPoster;
    document.getElementById('dgnSavePng').onclick = downloadPng;
    document.getElementById('dgnSendIdea').onclick = submitViewerIdea;

    wrap.querySelectorAll('.dgn-cbtn').forEach((btn) => {
      btn.onclick = () => {
        currentColor = btn.dataset.color;
        eraserMode = false;
      };
    });

    canvasEl.addEventListener('pointerdown', startDraw);
    canvasEl.addEventListener('pointermove', moveDraw);
    window.addEventListener('pointerup', endDraw);
  }

  function injectMenuButton() {
    const menu = document.getElementById('moreMenu');
    if (!menu || document.getElementById('dgnStudioMenuBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'dgnStudioMenuBtn';
    btn.className = 'ditem';
    btn.type = 'button';
    btn.textContent = '🎨 استوديو الرسم وأفكار المشاهدات';
    btn.addEventListener('click', () => {
      if (typeof window.closeMoreMenu === 'function') window.closeMoreMenu();
      openStudio();
    });
    menu.prepend(btn);
  }

  function openStudio(videoId) {
    if (videoId) activeVideoId = String(videoId);
    buildModal();
    recordView(activeVideoId);
    refreshCounters();
    modalEl.style.display = 'flex';
  }

  function closeStudio() {
    if (modalEl) modalEl.style.display = 'none';
  }

  window.DGN_STUDIO = {
    open: openStudio,
    close: closeStudio,
    recordView,
    getViews,
    getIdeas: readIdeas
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
