(function () {
  const STORAGE_KEY = 'dgn_world_v1';
  const APPS = [
    { id: 'group-buy', name: 'DGN GROUP BUY', wave: 1, type: 'دخل', desc: 'تجميع مشترين لطلبات الجملة بسعر أقل' },
    { id: 'auction', name: 'DGN AUCTION', wave: 1, type: 'دخل', desc: 'مزادات إلكترونية بحد زمني' },
    { id: 'sell', name: 'DGN SELL', wave: 1, type: 'دخل', desc: 'بيع المنتجات المنزلية والمشغولات' },
    { id: 'gift', name: 'DGN GIFT', wave: 1, type: 'دخل', desc: 'تبادل الهدايا وبيعها' },
    { id: 'repair', name: 'DGN REPAIR', wave: 2, type: 'دخل', desc: 'طلب فني صيانة قريب' },
    { id: 'delivery', name: 'DGN DELIVERY', wave: 2, type: 'دخل', desc: 'ربط العملاء بمندوبي التوصيل' },
    { id: 'job', name: 'DGN JOB', wave: 2, type: 'دخل', desc: 'فرص عمل ومهام بسيطة' },
    { id: 'freelance', name: 'DGN FREELANCE', wave: 2, type: 'دخل', desc: 'خدمات وعمل حر' },
    { id: 'rent', name: 'DGN RENT', wave: 2, type: 'دخل', desc: 'تأجير أدوات وأجهزة وسيارات' },
    { id: 'startup', name: 'DGN STARTUP', wave: 2, type: 'دخل', desc: 'تحويل أفكار الناس إلى مشروعات' },
    { id: 'lost', name: 'DGN LOST', wave: 3, type: 'اجتماعي', desc: 'المفقودات والموجودات' },
    { id: 'neighbor', name: 'DGN NEIGHBOR', wave: 3, type: 'اجتماعي', desc: 'شبكة سكان المنطقة' },
    { id: 'help', name: 'DGN HELP', wave: 3, type: 'اجتماعي', desc: 'طلب المساعدة وتقديمها' },
    { id: 'exchange', name: 'DGN EXCHANGE', wave: 3, type: 'اجتماعي', desc: 'تبادل الأشياء بدون شراء' },
    { id: 'share', name: 'DGN SHARE', wave: 3, type: 'اجتماعي', desc: 'مشاركة الأدوات والأغراض' },
    { id: 'time-bank', name: 'DGN TIME BANK', wave: 3, type: 'اجتماعي', desc: 'تبادل الوقت والخدمات' },
    { id: 'friends', name: 'DGN FRIENDS', wave: 3, type: 'اجتماعي', desc: 'صداقات حسب الاهتمامات' },
    { id: 'team', name: 'DGN TEAM', wave: 3, type: 'اجتماعي', desc: 'تكوين فرق لتنفيذ المشروعات' },
    { id: 'events', name: 'DGN EVENTS', wave: 3, type: 'اجتماعي', desc: 'تنظيم لقاءات وفعاليات' }
  ];

  function loadState() {
    try {
      return Object.assign({ activeApp: 'group-buy', posts: [] }, JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'));
    } catch (e) {
      return { activeApp: 'group-buy', posts: [] };
    }
  }

  function saveState(st) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); } catch (e) {}
  }

  window.DGN_WORLD = { APPS, loadState, saveState };
})();
