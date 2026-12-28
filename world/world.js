(function () {
  const STORAGE_KEY = 'dgn_world_state_v1';

  const ECOSYSTEM = [
    {
      id: 'dgn-market',
      name: 'DGN Market',
      badge: 'متعدد المتاجر',
      wave: 'متجر',
      tag: 'سوق',
      mode: 'مباشر',
      desc: 'التسوق من متاجر متعددة.',
      url: '../index.html'
    },
    {
      id: 'dgn-games',
      name: 'DGN Games',
      badge: 'تحديات',
      wave: 'تفاعل',
      tag: 'ألعاب',
      mode: 'تنافسي',
      desc: 'ألعاب وتحديات بين الأصدقاء.',
      url: '../index.html'
    },
    {
      id: 'dgn-earn',
      name: 'DGN Earn',
      badge: 'نقاط',
      wave: 'مكافآت',
      tag: 'مهام',
      mode: 'يومي',
      desc: 'مهام ومكافآت ونقاط.',
      url: '../deals.html'
    },
    {
      id: 'dgn-deals',
      name: 'DGN Deals',
      badge: 'مقارنة',
      wave: 'أسعار',
      tag: 'عروض',
      mode: 'فوري',
      desc: 'مقارنة الأسعار واكتشاف العروض.',
      url: '../lowest-price.html'
    },
    {
      id: 'dgn-social',
      name: 'DGN Social',
      badge: 'مجتمع',
      wave: 'مشاركة',
      tag: 'منتجات',
      mode: 'تعاوني',
      desc: 'مجتمع ومشاركة المنتجات.',
      url: '../deals.html'
    },
    {
      id: 'dgn-ai',
      name: 'DGN AI',
      badge: 'مساعد',
      wave: 'ذكي',
      tag: 'بحث',
      mode: 'تلقائي',
      desc: 'مساعد ذكي للشراء والبحث.',
      url: '../search.html'
    },
    {
      id: 'dgn-business',
      name: 'DGN Business',
      badge: 'شركاء',
      wave: 'أعمال',
      tag: 'عمولة',
      mode: 'إدارة',
      desc: 'إدارة العروض، الباقات، وروابط العمولة للتجار والشركاء.',
      url: '../deals.html'
    }
  ];

  const APPS = [
    ...ECOSYSTEM,
    { id: 'coupon-swap', name: 'مبادلة الكوبونات', badge: 'تصويت', wave: 'مباشر', tag: 'أكواد', mode: 'مجتمعي', desc: 'تبادل أكواد نون وأمازون وجوميا' },
    { id: 'group-buy', name: 'الشراء الجماعي', badge: 'انضمام', wave: 'مباشر', tag: 'توفير', mode: 'مشترك', desc: 'تجميع طلبات لخفض السعر' },
    { id: 'flash-deals', name: 'عروض خاطفة', badge: 'سريع', wave: 'سريع', tag: 'خصم', mode: 'فوري', desc: 'صفقات محدودة المدة', url: '../deals.html' },
    { id: 'price-watch', name: 'مراقب الأسعار', badge: 'تنبيه', wave: 'ذكي', tag: 'أسعار', mode: 'تلقائي', desc: 'متابعة تغير الأسعار', url: '../lowest-price.html' },
    { id: 'bundle-maker', name: 'صانع الباقات', badge: 'توفير', wave: 'مخصص', tag: 'باقات', mode: 'تفاعلي', desc: 'دمج منتجات بسعر أفضل' },
    { id: 'gift-finder', name: 'باحث الهدايا', badge: 'ذكي', wave: 'مقترح', tag: 'هدايا', mode: 'موجه', desc: 'ترشيحات حسب الميزانية' },
    { id: 'clearance-hub', name: 'تصفية المخزون', badge: 'خصم', wave: 'تصفية', tag: 'مخزون', mode: 'مباشر', desc: 'آخر القطع بخصومات قوية', url: '../deals.html' },
    { id: 'review-pulse', name: 'نبض التقييمات', badge: 'آراء', wave: 'مجتمعي', tag: 'مراجعات', mode: 'تحليلي', desc: 'خلاصة تجارب المشترين' },
    { id: 'cart-split', name: 'تقسيم السلة', badge: 'مشاركة', wave: 'تعاوني', tag: 'سلة', mode: 'مشترك', desc: 'توزيع المنتجات والحساب' },
    { id: 'cashback-log', name: 'سجل الاسترداد', badge: 'نقاط', wave: 'مكافآت', tag: 'XP', mode: 'شخصي', desc: 'تتبع النقاط والعمولات' },
    { id: 'size-guide', name: 'دليل المقاسات', badge: 'دقة', wave: 'مرجع', tag: 'مقاسات', mode: 'سريع', desc: 'مطابقة المقاسات قبل الشراء' },
    { id: 'tech-compare', name: 'مقارنة التقنية', badge: 'مواصفات', wave: 'تقني', tag: 'مقارنة', mode: 'مباشر', desc: 'مقارنة سريعة للأجهزة' },
    { id: 'home-picks', name: 'اختيارات المنزل', badge: 'منسق', wave: 'منزلي', tag: 'بيت', mode: 'مختار', desc: 'أدوات منزلية ومطبخ', url: '../search.html?q=home' },
    { id: 'car-gear', name: 'إكسسوارات السيارة', badge: 'طريق', wave: 'سيارات', tag: 'طريق', mode: 'مباشر', desc: 'مستلزمات وتجهيزات القيادة', url: '../search.html?q=car' },
    { id: 'gaming-vault', name: 'خزنة الجيمنج', badge: 'لاعبين', wave: 'ألعاب', tag: 'جيمنج', mode: 'سريع', desc: 'سماعات وملحقات اللاعبين', url: '../search.html?q=gaming' },
    { id: 'style-drop', name: 'صيحات الملابس', badge: 'موضة', wave: 'أزياء', tag: 'موضة', mode: 'موسمي', desc: 'إطلالات رجالي وحريمي', url: '../search.html?q=fashion' },
    { id: 'daily-streak', name: 'سلسلة الدخول', badge: 'XP', wave: 'يومي', tag: 'تفاعل', mode: 'مستمر', desc: 'مكافآت الحضور اليومي' },
    { id: 'mystery-box', name: 'صندوق الغموض', badge: 'حظ', wave: 'مفاجآت', tag: 'جوائز', mode: 'عشوائي', desc: 'صناديق وكوبونات يومية' },
    { id: 'ai-hunter', name: 'صائد الأرخص', badge: 'AI', wave: 'ذكي', tag: 'أقل سعر', mode: 'فوري', desc: 'البحث عن أرخص عرض متاح', url: '../lowest-price.html' }
  ];

  const DEFAULT_POSTS = {
    'coupon-swap': [
      { title: 'كود نون خصم فوري — FTFTU', date: 'اليوم' },
      { title: 'كود نون إضافي — WOZXS', date: 'اليوم' },
      { title: 'كود نون بديل — OMKJP', date: 'اليوم' }
    ],
    'group-buy': [
      { title: 'تجميعة شاحن سريع + كابل أصلي', date: 'اليوم' },
      { title: 'تجميعة سماعة ألعاب سلكية', date: 'اليوم' }
    ],
    'dgn-business': [
      { title: 'وسم أمازون مصر المعتمد — dgnstore06-21', date: 'اليوم' },
      { title: 'بوابة جوميا للشركاء — jforce.jumia.com.eg', date: 'اليوم' }
    ]
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          activeApp: parsed.activeApp || 'dgn-market',
          postsByApp: parsed.postsByApp || Object.assign({}, DEFAULT_POSTS)
        };
      }
    } catch (_) {}
    return {
      activeApp: 'dgn-market',
      postsByApp: Object.assign({}, DEFAULT_POSTS)
    };
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  window.DGN_WORLD = {
    ECOSYSTEM: ECOSYSTEM,
    APPS: APPS,
    DEFAULT_POSTS: DEFAULT_POSTS,
    loadState: loadState,
    saveState: saveState
  };
})();
