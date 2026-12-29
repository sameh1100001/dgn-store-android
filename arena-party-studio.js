(() => {
  const STORAGE_KEY = 'dgn_standalone_arena_v1';
  const STUDIO_KEY = 'dgn_party_studio_v1';
  const CHANNEL_NAME = 'dgn_standalone_arena_bus';
  const bc = ('BroadcastChannel' in window) ? new BroadcastChannel(CHANNEL_NAME) : null;

  let mediaStream = null;
  let refreshTimer = null;

  const GIFTS = [
    { id: 'rose', name: 'وردة ملكية', icon: '🌹', price: 25, xp: 15 },
    { id: 'crown', name: 'تاج الذهب', icon: '👑', price: 60, xp: 40 },
    { id: 'rocket', name: 'صاروخ الحفلة', icon: '🚀', price: 100, xp: 75 },
    { id: 'box', name: 'صندوق مفاجأة', icon: '🎁', price: 45, xp: 30 }
  ];

  function readArena() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
    catch { return {}; }
  }

  function writeArena(st) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    if (bc) bc.postMessage({ type: 'sync', state: st });
  }

  function readStudio() {
    try {
      return Object.assign({
        photos: [],
        giftsSent: [],
        walletReceipts: [],
        friends: ['عمر', 'نور', 'كريم'],
        bio: 'صياد صفقات ومنشط حفلات في DGN',
        walletProvider: 'اتصالات كاش',
        walletPhone: '',
        walletNote: ''
      }, JSON.parse(localStorage.getItem(STUDIO_KEY) || '{}'));
    } catch {
      return {
        photos: [], giftsSent: [], walletReceipts: [],
        friends: ['عمر', 'نور', 'كريم'],
        bio: 'صياد صفقات ومنشط حفلات في DGN',
        walletProvider: 'اتصالات كاش',
        walletPhone: '', walletNote: ''
      };
    }
  }

  function writeStudio(data) {
    localStorage.setItem(STUDIO_KEY, JSON.stringify(data));
    if (bc) bc.postMessage({ type: 'studio_sync', studio: data });
  }

  function injectStyles() {
    if (document.getElementById('dgnStudioStyle')) return;
    const style = document.createElement('style');
    style.id = 'dgnStudioStyle';
    style.textContent = `
      #dgnPartyStudio{margin-top:12px;background:#140b29;border:1px solid #3b2373;border-radius:16px;padding:12px;display:grid;gap:12px}
      .studio-tabs{display:flex;flex-wrap:wrap;gap:6px}
      .studio-tab{border:1px solid #3b2373;background:#201142;color:#f8fafc;border-radius:10px;padding:7px 12px;font-size:12px;font-weight:800;cursor:pointer}
      .studio-tab.active{background:#f68b1e;border-color:#ffd700;color:#fff}
      .studio-grid{display:grid;grid-template-columns:1.2fr 1fr;gap:12px}
      @media(max-width:860px){.studio-grid{grid-template-columns:1fr}}
      .studio-card{background:#0c061b;border:1px solid #3b2373;border-radius:14px;padding:12px;display:grid;gap:8px}
      .cam-box{position:relative;background:#05020c;border:1px solid #3b2373;border-radius:12px;min-height:170px;display:flex;align-items:center;justify-content:center;overflow:hidden}
      .cam-box video{width:100%;max-height:240px;object-fit:cover;display:none}
      .gifts-row{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
      .gift-btn{display:flex;align-items:center;justify-content:space-between;background:#201142;border:1px solid #3b2373;border-radius:12px;padding:8px 10px;color:#fff;font-size:12px;font-weight:800;cursor:pointer}
      .gift-btn:hover{border-color:#ffd700}
      .photo-feed{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}
      .photo-item{background:#201142;border:1px solid #3b2373;border-radius:10px;overflow:hidden;font-size:11px}
      .photo-item img{width:100%;height:95px;object-fit:cover;display:block}
      .friend-chip{display:inline-flex;align-items:center;gap:6px;background:#201142;border:1px solid #3b2373;border-radius:999px;padding:4px 10px;font-size:11.5px}
      .receipt{background:#201142;border-right:3px solid #ffd700;border-radius:10px;padding:7px 10px;font-size:11.5px}
    `;
    document.head.appendChild(style);
  }

  function renderStudio() {
    const wrap = document.querySelector('.wrap');
    if (!wrap) return;

    injectStyles();

    let host = document.getElementById('dgnPartyStudio');
    if (!host) {
      host = document.createElement('section');
      host.id = 'dgnPartyStudio';
      wrap.appendChild(host);
    }

    const activeTab = host.dataset.tab || 'live';
    const arena = readArena();
    const studio = readStudio();

    host.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between">
        <div>
          <h2 style="color:#ffd700;font-size:15px">🎬 استوديو الحفلة والهدايا والبروفايل</h2>
          <span style="font-size:11.5px;color:#c4b5fd">صور، كاميرا ومايك، هدايا رمزية، محفظة، وصفحة شخصية شاملة</span>
        </div>
        <div class="studio-tabs">
          <button type="button" class="studio-tab ${activeTab==='live'?'active':''}" data-tab="live">📹 كاميرا وصور</button>
          <button type="button" class="studio-tab ${activeTab==='gifts'?'active':''}" data-tab="gifts">🎁 الهدايا والمحفظة</button>
          <button type="button" class="studio-tab ${activeTab==='profile'?'active':''}" data-tab="profile">🪪 صفحتي والأصدقاء</button>
          <button type="button" class="btn ok" id="studioRefreshBtn">🔄 تحديث الصفحة</button>
        </div>
      </div>
      <div id="studioBody"></div>
    `;

    host.querySelectorAll('.studio-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        host.dataset.tab = btn.dataset.tab;
        renderStudio();
      });
    });

    document.getElementById('studioRefreshBtn').addEventListener('click', () => {
      renderStudio();
      if (bc) bc.postMessage({ type: 'refresh_request' });
    });

    const body = document.getElementById('studioBody');

    if (activeTab === 'live') {
      body.innerHTML = `
        <div class="studio-grid">
          <div class="studio-card">
            <strong style="color:#ffd700;font-size:13px">🎥 بث الكاميرا والمايك المباشر</strong>
            <div class="cam-box">
              <video id="studioVideo" autoplay playsinline muted></video>
              <span id="camPlaceholder" style="color:#c4b5fd;font-size:12px">الكاميرا متوقفة — اضغط تشغيل لبدء البث</span>
            </div>
            <div class="row">
              <button type="button" class="btn ok" id="startCamBtn">📷 تشغيل كاميرا + مايك</button>
              <button type="button" class="btn war" id="stopCamBtn">⏹️ إيقاف</button>
              <button type="button" class="btn acc" id="snapPhotoBtn">📸 التقط صورة</button>
            </div>
          </div>

          <div class="studio-card">
            <strong style="color:#ffd700;font-size:13px">🖼️ تبادل الصور في الحفلة</strong>
            <input type="file" id="photoFileInput" accept="image/*" style="font-size:11.5px">
            <input id="photoCaptionInput" placeholder="تعليق سريع على الصورة...">
            <button type="button" class="btn acc" id="sharePhotoBtn">📤 نشر الصورة للغرفة (+10 XP)</button>
            <div class="photo-feed" id="studioPhotos">
              ${(studio.photos || []).map((p) => `
                <div class="photo-item">
                  <img src="${p.src}" alt="">
                  <div style="padding:5px"><b>${p.who}</b><div>${p.cap || ''}</div></div>
                </div>
              `).join('') || '<span style="color:#c4b5fd;font-size:11.5px">لا توجد صور منشورة بعد.</span>'}
            </div>
          </div>
        </div>
      `;

      document.getElementById('startCamBtn').addEventListener('click', startCamera);
      document.getElementById('stopCamBtn').addEventListener('click', stopCamera);
      document.getElementById('snapPhotoBtn').addEventListener('click', snapCameraPhoto);
      document.getElementById('sharePhotoBtn').addEventListener('click', shareUploadedPhoto);
    }

    if (activeTab === 'gifts') {
      body.innerHTML = `
        <div class="studio-grid">
          <div class="studio-card">
            <strong style="color:#ffd700;font-size:13px">🎁 شراء وإرسال هدايا رمزية</strong>
            <div class="gifts-row">
              ${GIFTS.map((g) => `
                <button type="button" class="gift-btn" data-gift="${g.id}">
                  <span>${g.icon} ${g.name}</span>
                  <span style="color:#ffd700">${g.price} 🪙</span>
                </button>
              `).join('')}
            </div>
            <div style="font-size:11.5px;color:#c4b5fd;margin-top:4px">آخر الهدايا المرسلة:</div>
            <div style="display:flex;flex-direction:column;gap:5px;max-height:140px;overflow-y:auto">
              ${(studio.giftsSent || []).map((x) => `<div class="receipt">${x}</div>`).join('') || '<span style="color:#c4b5fd;font-size:11.5px">لم يتم إرسال هدايا بعد.</span>'}
            </div>
          </div>

          <div class="studio-card">
            <strong style="color:#ffd700;font-size:13px">💳 بيانات الإرسال على المحفظة</strong>
            <select id="walletProviderSel">
              <option value="اتصالات كاش" ${studio.walletProvider==='اتصالات كاش'?'selected':''}>اتصالات كاش</option>
              <option value="فودافون كاش" ${studio.walletProvider==='فودافون كاش'?'selected':''}>فودافون كاش</option>
              <option value="إنستا باي" ${studio.walletProvider==='إنستا باي'?'selected':''}>إنستا باي</option>
            </select>
            <input id="walletPhoneInp" placeholder="رقم المحفظة أو الحساب..." value="${studio.walletPhone || ''}">
            <input id="walletNoteInp" placeholder="ملاحظة / اسم المرسل (مثال: سامح - هدية)" value="${studio.walletNote || ''}">
            <button type="button" class="btn acc" id="saveWalletBtn">✅ تسجيل بيانات الإرسال للمحفظة</button>
            <span style="font-size:10.5px;color:#c4b5fd">ملاحظة: تسجيل الإيصال يتم محليًا؛ التحويل الفعلي يتم داخل تطبيق المحفظة.</span>
            <div style="display:flex;flex-direction:column;gap:5px;max-height:120px;overflow-y:auto">
              ${(studio.walletReceipts || []).map((r) => `<div class="receipt">${r}</div>`).join('')}
            </div>
          </div>
        </div>
      `;

      host.querySelectorAll('[data-gift]').forEach((btn) => {
        btn.addEventListener('click', () => buyAndSendGift(btn.dataset.gift));
      });
      document.getElementById('saveWalletBtn').addEventListener('click', saveWalletReceipt);
    }

    if (activeTab === 'profile') {
      const nick = arena.nick || 'سامح';
      const av = arena.av || '🦁';
      const spec = arena.spec || 'حارس الصفقات';

      body.innerHTML = `
        <div class="studio-grid">
          <div class="studio-card">
            <strong style="color:#ffd700;font-size:13px">🪪 الصفحة الشخصية الشاملة</strong>
            <div style="display:flex;gap:10px;align-items:center">
              <div style="font-size:34px;background:#201142;border:1px solid #ffd700;border-radius:14px;padding:8px 12px">${av}</div>
              <div>
                <div style="font-size:15px;font-weight:900">${nick}</div>
                <div style="font-size:12px;color:#c4b5fd">${spec}</div>
                <div style="font-size:12px;color:#ffd700">🪙 ${arena.gold ?? 250} • ⭐ ${arena.xp ?? 0} XP</div>
              </div>
            </div>
            <input id="bioInp" placeholder="نبذة تعريفية عنك..." value="${studio.bio || ''}">
            <button type="button" class="btn ok" id="saveBioBtn">💾 حفظ النبذة</button>
          </div>

          <div class="studio-card">
            <strong style="color:#ffd700;font-size:13px">👥 قائمة الأصدقاء</strong>
            <div style="display:flex;flex-wrap:wrap;gap:6px">
              ${(studio.friends || []).map((f) => `<span class="friend-chip">⭐ ${f}</span>`).join('')}
            </div>
            <div class="row">
              <input id="newFriendInp" placeholder="إضافة صديق...">
              <button type="button" class="btn acc" id="addFriendBtn">+ إضافة</button>
            </div>
          </div>
        </div>
      `;

      document.getElementById('saveBioBtn').addEventListener('click', () => {
        const st = readStudio();
        st.bio = (document.getElementById('bioInp').value || '').trim();
        writeStudio(st);
        renderStudio();
      });

      document.getElementById('addFriendBtn').addEventListener('click', () => {
        const inp = document.getElementById('newFriendInp');
        const name = (inp.value || '').trim();
        if (!name) return;
        const st = readStudio();
        st.friends = st.friends || [];
        if (!st.friends.includes(name)) st.friends.push(name);
        inp.value = '';
        writeStudio(st);
        renderStudio();
      });
    }
  }

  async function startCamera() {
    try {
      if (mediaStream) stopCamera();
      mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      const vid = document.getElementById('studioVideo');
      const ph = document.getElementById('camPlaceholder');
      if (vid) {
        vid.srcObject = mediaStream;
        vid.style.display = 'block';
      }
      if (ph) ph.style.display = 'none';
    } catch {
      alert('تعذر الوصول للكاميرا أو المايك — تأكد من إعطاء الصلاحية للمتصفح.');
    }
  }

  function stopCamera() {
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }
    const vid = document.getElementById('studioVideo');
    const ph = document.getElementById('camPlaceholder');
    if (vid) { vid.srcObject = null; vid.style.display = 'none'; }
    if (ph) ph.style.display = 'block';
  }

  function snapCameraPhoto() {
    const vid = document.getElementById('studioVideo');
    if (!vid || !vid.srcObject) {
      alert('شغّل الكاميرا أولاً لالتقاط صورة.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = vid.videoWidth || 320;
    canvas.height = vid.videoHeight || 240;
    canvas.getContext('2d').drawImage(vid, 0, 0, canvas.width, canvas.height);
    pushPhoto(canvas.toDataURL('image/jpeg', 0.7), 'لقطة كاميرا مباشرة');
  }

  function shareUploadedPhoto() {
    const fileInput = document.getElementById('photoFileInput');
    const cap = (document.getElementById('photoCaptionInput')?.value || '').trim();
    const file = fileInput?.files?.[0];
    if (!file) {
      alert('اختر صورة أولاً.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => pushPhoto(reader.result, cap);
    reader.readAsDataURL(file);
  }

  function pushPhoto(src, cap) {
    const arena = readArena();
    const studio = readStudio();
    const who = `${arena.av || '🦁'} ${arena.nick || 'سامح'}`;
    studio.photos = [{ who, cap, src }, ...(studio.photos || [])].slice(0, 12);
    arena.xp = (arena.xp || 0) + 10;
    writeStudio(studio);
    writeArena(arena);
    renderStudio();
  }

  function buyAndSendGift(giftId) {
    const gift = GIFTS.find((g) => g.id === giftId);
    if (!gift) return;
    const arena = readArena();
    const gold = arena.gold ?? 250;
    if (gold < gift.price) {
      alert(`تحتاج ${gift.price} ذهب لشراء ${gift.name}.`);
      return;
    }
    arena.gold = gold - gift.price;
    arena.xp = (arena.xp || 0) + gift.xp;

    const studio = readStudio();
    const who = `${arena.av || '🦁'} ${arena.nick || 'سامح'}`;
    const line = `${gift.icon} ${who} أرسل "${gift.name}" (-${gift.price} 🪙)`;
    studio.giftsSent = [line, ...(studio.giftsSent || [])].slice(0, 20);

    const roomId = arena.room || 'party';
    arena.msgs = arena.msgs || {};
    arena.msgs[roomId] = arena.msgs[roomId] || [];
    arena.msgs[roomId].push({ who: '🎁 هدية الحفلة', txt: line, sys: true });

    writeArena(arena);
    writeStudio(studio);
    renderStudio();
  }

  function saveWalletReceipt() {
    const provider = document.getElementById('walletProviderSel')?.value || 'اتصالات كاش';
    const phone = (document.getElementById('walletPhoneInp')?.value || '').trim();
    const note = (document.getElementById('walletNoteInp')?.value || '').trim();
    if (!phone) {
      alert('اكتب رقم المحفظة أو الحساب.');
      return;
    }
    const studio = readStudio();
    const time = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    const receipt = `💳 ${provider} • ${phone} • ${note || 'هدية/دعم'} (${time})`;
    studio.walletReceipts = [receipt, ...(studio.walletReceipts || [])].slice(0, 15);
    studio.walletProvider = provider;
    studio.walletPhone = phone;
    studio.walletNote = note;
    writeStudio(studio);
    renderStudio();
  }

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(renderStudio, 250);
    refreshTimer = setInterval(renderStudio, 15000);
  });

  if (bc) {
    bc.onmessage = (e) => {
      if (e.data?.type === 'studio_sync' || e.data?.type === 'refresh_request') {
        renderStudio();
      }
    };
  }
})();
