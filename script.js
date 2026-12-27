// DGN Store - script.js (نظيف وجاهز للرفع)
(function () {
  'use strict';

  window.addEventListener('error', function (event) {
    if (event && event.message) {
      console.warn('DGN Store notice:', event.message);
    }
  });

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function (err) {
        console.warn('SW registration skipped:', err);
      });
    });
  }

  let fromAudioEl = null;
  let audioOn = false;

  function stopOtherAudio(except) {
    if (except !== 'from' && fromAudioEl) {
      fromAudioEl.pause();
      audioOn = false;
    }
  }

  window.toggleFromAudio = async function toggleFromAudio() {
    const btn = document.getElementById('audioBtn');
    if (audioOn) {
      if (fromAudioEl) fromAudioEl.pause();
      audioOn = false;
      if (btn) btn.textContent = 'موسيقى مسلسل';
      return;
    }

    stopOtherAudio('from');

    try {
      if (!fromAudioEl) {
        fromAudioEl = new Audio('./from.mp3');
        fromAudioEl.loop = true;
        fromAudioEl.preload = 'auto';
      }
      audioOn = true;
      if (btn) btn.textContent = 'إيقاف موسيقى';
      await fromAudioEl.play();
    } catch (e) {
      audioOn = false;
      if (btn) btn.textContent = 'تعذر تشغيل from.mp3';
      if (typeof window.showToast === 'function') {
        window.showToast('تأكد من رفع ملف from.mp3 بجانب index.html');
      }
    }
  };
})();
