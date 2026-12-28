(function () {
  const KEY = 'dgn_labs_isolated_v1';
  const AFFILIATES = {
    amazonTag: 'dgnstore06-21',
    amazonCode: 'AMAZON20',
    jumia: 'JForce',
    noonCodes: ['FTFTU', 'WOZXS', 'OMKJP']
  };

  const state = load();

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
      return {
        finds: Array.isArray(raw.finds) ? raw.finds : [],
        predict: Object.assign({ yes: 0, no: 0, points: 0, voted: false }, raw.predict || {}),
        mystery: Object.assign({ solved: false, points: 0 }, raw.mystery || {}),
        ideas: Array.isArray(raw.ideas) ? raw.ideas : []
      };
    } catch {
      return {
        finds: [],
        predict: { yes: 0, no: 0, points: 0, voted: false },
        mystery: { solved: false, points: 0 },
        ideas: []
      };
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }

  function esc(str) {
    return String(str || '').replace(/[&<>"']/g, (m) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[m]));
  }

  function setTab(tab) {
    document.querySelectorAll('[data-tab-panel]').forEach((el) => {
      el.hidden = el.dataset.tabPanel !== tab;
    });
    document.querySelectorAll('[data-tab-btn]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tabBtn === tab);
    });
  }

  function render() {
    const totalPts = (state.predict.points || 0) + (state.mystery.points || 0);
    const ptsEl = document.getElementById('labs-points');
    if (ptsEl) ptsEl.textContent = `نقاط المختبر المجانية: ${totalPts}`;

    const findList = document.getElementById('find-list');
    if (findList) {
      findList.innerHTML = state.finds.length
        ? state.finds.map((item) => `
            <div class="item">
              <div>
                <strong>[${esc(item.type)}] ${esc(item.thing)}</strong>
                <small>المنطقة: ${esc(item.area)} • ${esc(item.date)}</small>
              </div>
              <span class="pill">محلي</span>
            </div>
          `).join('')
        : '<p class="muted">لا توجد بلاغات بعد. أضف أول بلاغ مفقود أو موجود.</p>';
    }

    const predStats = document.getElementById('predict-stats');
    if (predStats) {
      predStats.textContent = `نعم: ${state.predict.yes} | لا: ${state.predict.no}`;
    }

    const ideaList = document.getElementById('idea-list');
    if (ideaList) {
      ideaList.innerHTML = state.ideas.length
        ? state.ideas.map((idea, idx) => `
            <div class="item">
              <div>
                <strong>💡 ${esc(idea.title)}</strong>
                <small>فكرة مجتمعية محفوظة محليًا</small>
              </div>
              <button class="btn small" type="button" data-vote="${idx}">👍 ${idea.votes}</button>
            </div>
          `).join('')
        : '<p class="muted">لا توجد أفكار بعد. أضف أول فكرة للمجتمع.</p>';

      ideaList.querySelectorAll('[data-vote]').forEach((btn) => {
        btn.onclick = () => {
          const i = Number(btn.dataset.vote);
          if (state.ideas[i]) {
            state.ideas[i].votes += 1;
            save();
            render();
          }
        };
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-tab-btn]').forEach((btn) => {
      btn.onclick = () => setTab(btn.dataset.tabBtn);
    });

    const fForm = document.getElementById('find-form');
    if (fForm) {
      fForm.onsubmit = (e) => {
        e.preventDefault();
        const type = document.getElementById('find-type').value;
        const thing = document.getElementById('find-thing').value.trim();
        const area = document.getElementById('find-area').value.trim() || 'غير محدد';
        if (!thing) return;
        state.finds.unshift({
          type,
          thing,
          area,
          date: new Date().toLocaleDateString('ar-EG')
        });
        state.finds = state.finds.slice(0, 30);
        document.getElementById('find-thing').value = '';
        save();
        render();
      };
    }

    const vote = (side) => {
      state.predict[side] += 1;
      if (!state.predict.voted) {
        state.predict.voted = true;
        state.predict.points += 10;
      }
      save();
      render();
    };
    document.getElementById('pred-yes')?.addEventListener('click', () => vote('yes'));
    document.getElementById('pred-no')?.addEventListener('click', () => vote('no'));

    const mForm = document.getElementById('mystery-form');
    if (mForm) {
      mForm.onsubmit = (e) => {
        e.preventDefault();
        const ans = document.getElementById('mystery-ans').value.trim();
        const msg = document.getElementById('mystery-msg');
        if (ans.includes('جملة') || ans.toLowerCase().includes('bulk')) {
          if (!state.mystery.solved) {
            state.mystery.solved = true;
            state.mystery.points += 20;
          }
          if (msg) msg.textContent = '✅ إجابة صحيحة! تمت إضافة +20 نقطة مجانية.';
        } else if (msg) {
          msg.textContent = 'تلميح: الشراء بكميات أكبر يقلل سعر الوحدة (الجملة).';
        }
        save();
        render();
      };
    }

    const iForm = document.getElementById('idea-form');
    if (iForm) {
      iForm.onsubmit = (e) => {
        e.preventDefault();
        const title = document.getElementById('idea-title').value.trim();
        if (!title) return;
        state.ideas.unshift({ title, votes: 1 });
        state.ideas = state.ideas.slice(0, 30);
        document.getElementById('idea-title').value = '';
        save();
        render();
      };
    }

    const affBox = document.getElementById('aff-summary');
    if (affBox) {
      affBox.textContent =
        `أمازون (${AFFILIATES.amazonTag} / ${AFFILIATES.amazonCode}) • ` +
        `جوميا (${AFFILIATES.jumia}) • ` +
        `نون (${AFFILIATES.noonCodes.join(' / ')})`;
    }

    setTab('find');
    render();
  });
})();
