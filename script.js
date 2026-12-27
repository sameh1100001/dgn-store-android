// DGN Store - script.js (نظيف وجاهز للرفع)
(function () {
  'use strict';

  window.addEventListener('error', function (event) {
    if (event && event.message) {
      console.warn('DGN Store notice:', event.message);
    }
  });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    const installBtn = document.getElementById('topInstallBtn');
    if (installBtn && typeof window.triggerInstall !== 'function') {
      installBtn.addEventListener('click', function () {
        const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
        alert(
          isIOS
            ? 'من Safari اضغط مشاركة ثم Add to Home Screen'
            : 'من قائمة المتصفح اختر Install app أو Add to Home screen'
        );
      });
    }
  });
})();
