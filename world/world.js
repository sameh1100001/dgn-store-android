(function () {
  const STORAGE_KEY = 'dgn_world_state_v1';

  const APPS = [
    { id: 'coupon-swap', name: 'مبادلة الكوبونات', badge: 'تصويت' },
    { id: 'group-buy', name: 'الشراء الجماعي', badge: 'انضمام' },
    { id: 'flash-deals', name: 'عروض خاطفة', badge: 'سريع' },
    { id: 'price-watch', name: 'مراقب الأسعار', badge: 'تنبيه' },
    { id: 'bundle-maker', name: 'صانع الباقات', badge: 'توفير' },
    { id: 'gift-finder', name: 'باحث الهدايا', badge: 'ذكي' },
    { id: 'clearance-hub', name: 'تصفية المخزون', badge: 'خصم' },
    { id: 'review-pulse', name: 'نبض التقييمات', badge: 'آراء' },
    { id: 'cart-split', name: 'تقسيم السلة', badge: 'مشاركة' },
    { id: 'cashback-log', name: 'سجل الاسترداد', badge: 'نقاط' },
    { id: 'size-guide', name: 'دليل المقاسات', badge: 'دقة' },
    { id: 'tech-compare', name: 'مقارنة التقنية', badge: 'مواصفات' },
    { id: 'home-picks', name: 'اختيارات المنزل', badge: 'منسق' },
    { id: 'car-gear', name: 'إكسسوارات السيارة', badge: 'طريق' },
    { id: 'gaming-vault', name: 'خزنة الجيمنج', badge: 'لاعبين' },
    { id: 'style-drop', name: 'صيحات الملابس', badge: 'موضة' },
    { id: 'daily-streak', name: 'سلسلة الدخول', badge: 'XP' },
    { id: 'mystery-box', name: 'صندوق الغموض', badge: 'حظ' },
    { id: 'ai-hunter', name: 'صائد الأرخص', badge: 'AI' }
  ];

  const DEFAULT_POSTS = {
    'coupon-swap': [
      { title: 'كود نون خصم فوري — FTFTU', date: 'اليوم' },
      { title: 'كود نون إضافي — WOZXS', date: 'اليوم' }
    ],
    'group-buy': [
      { title: 'تجميعة شاحن سريع + كابل أصلي', date: 'اليوم' },
      { title: 'تجميعة سماعة ألعاب سلكية', date: 'اليوم' }
    ]
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          activeApp: parsed.activeApp || 'coupon-swap',
          postsByApp: parsed.postsByApp || Object.assign({}, DEFAULT_POSTS)
        };
      }
    } catch (_) {}
    return {
      activeApp: 'coupon-swap',
      postsByApp: Object.assign({}, DEFAULT_POSTS)
    };
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  window.DGN_WORLD = {
    APPS: APPS,
    DEFAULT_POSTS: DEFAULT_POSTS,
    loadState: loadState,
    saveState: saveState
  };
})();
