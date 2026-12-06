import { LanguageCode, RackCategoryId, ShopTier, SpecialCustomerArchetype, StaffRole, UpgradeId, WeaponId } from './types';

export interface GameStrings {
  dir: 'rtl' | 'ltr';
  gameTitle: string;
  gameSubtitle: string;
  startGame: string;
  continueGame: string;
  playBtn: string;
  continueBtn: string;
  settingsBtn: string;
  controlHint: string;
  goldLabel: string;
  profitLabel: string;
  spentLabel: string;
  stockLabel: string;
  servedLabel: string;
  queueLabel: string;
  ordersLabel: string;
  readyLabel: string;
  smithsLabel: string;
  shopLevelLabel: string;
  shopTierLabel: string;
  shopTierNames: Record<ShopTier, string>;
  salaryCycleLabel: string;
  carryingLabel: string;
  manageShopBtn: string;
  hideHudBtn: string;
  showHudBtn: string;
  cameraFirstPerson: string;
  cameraThirdPerson: string;
  switchCameraAria: string;
  fpLookHint: string;
  // Shop Open / Close Door system
  openShopTooltip: string;
  closeShopTooltip: string;
  shopOpenedToast: string;
  shopClosedToast: string;
  shopClosedBadge: string;
  // Tier 2 & Tier 3 Upgrade
  upgradeToTier2Btn: string;
  upgradeToTier3Btn: string;
  tier2CelebrationTitle: string;
  tier2CelebrationSubtitle: string;
  tier2RequirementsTitle: string;
  tier3CelebrationTitle: string;
  tier3CelebrationSubtitle: string;
  tier3RequirementsTitle: string;
  reqBlacksmithLabel: string;
  reqCashierLabel: string;
  reqShopLevelLabel: string;
  // Dedicated UI Screen Tabs
  tabCraft: string;
  tabSmiths: string;
  tabCashier: string;
  tabStaff: string;
  tabUpgrades: string;
  tabPrices: string;
  tabRacks: string;
  // Settings & Pause
  settingsTitle: string;
  audioSection: string;
  musicVolumeLabel: string;
  sfxVolumeLabel: string;
  muteAllLabel: string;
  graphicsSection: string;
  graphicsLow: string;
  graphicsMedium: string;
  graphicsHigh: string;
  fpsSection: string;
  fpsQualityPreservedHint: string;
  fpsDisplayCappedNote: (targetFps: number, screenHz: number) => string;
  fpsDisplayActiveNote: (targetFps: number, screenHz: number) => string;
  controlsSection: string;
  joystickSizeLabel: string;
  sizeSmall: string;
  sizeMedium: string;
  sizeLarge: string;
  joystickOpacityLabel: string;
  moveSensitivityLabel: string;
  languageSection: string;
  otherSection: string;
  showHintsLabel: string;
  restoreDefaultsBtn: string;
  versionLabel: string;
  settingsResetToast: string;
  craftBtn: string;
  queueBtn: string;
  rackFull: string;
  noGold: string;
  craftingNow: string;
  inQueue: string;
  costLabel: string;
  sellLabel: string;
  netLabel: string;
  durationLabel: string;
  secondsShort: string;
  levelLabel: string;
  maxLevel: string;
  upgradeBtn: string;
  upgradeItemBtn: string;
  effectLabel: string;
  pauseTitle: string;
  resumeBtn: string;
  restartShopBtn: string;
  confirmResetTitle: string;
  confirmResetBody: string;
  confirmYes: string;
  confirmCancel: string;
  backToTitleBtn: string;
  hideDock: string;
  showDock: string;
  resetCamera: string;
  zoomIn: string;
  zoomOut: string;
  muteSound: string;
  unmuteSound: string;
  pauseGame: string;
  switchLang: string;
  interactKeyHint: string;
  interactIdleLabel: string;
  interactServeCustomer: string;
  interactCheckoutEmpty: string;
  interactHammerSmith: (bayNum: number) => string;
  interactOpenSmith: (bayNum: number) => string;
  interactUnlockSmith: (bayNum: number, cost: number) => string;
  interactPickUpReady: string;
  interactPlaceOnRack: (weaponName: string) => string;
  interactCraftCategory: (catName: string) => string;
  interactUnlockOffice: (cost: number) => string;
  interactOpenOffice: string;
  checkoutProgressLabel: string;
  registerTitle: string;
  registerDesc: string;
  registerSpeedFormat: (lvl: number, sec: number) => string;
  officeTitle: string;
  officeLockedTitle: string;
  officeLockedDesc: string;
  unlockOfficeBtn: (cost: number) => string;
  officeUnlockedToast: string;
  registerUpgradedToast: (level: number) => string;
  staffHiredToast: (roleName: string) => string;
  staffUpgradedToast: (roleName: string, level: number) => string;
  salaryPaidToast: (amount: number) => string;
  pickedUpToast: (weaponName: string) => string;
  stockedRackToast: (weaponName: string) => string;
  craftedReadyToast: (weaponName: string) => string;
  soldToast: (weaponName: string, price: number) => string;
  craftedToast: (weaponName: string) => string;
  upgradedToast: (upgradeName: string, level: number) => string;
  productUpgradedToast: (weaponName: string, level: number) => string;
  smithUnlockedToast: (bayNum: number) => string;
  smithUpgradedToast: (bayNum: number, level: number, tierChanged: boolean) => string;
  hireCostLabel: string;
  salaryLabel: string;
  hireBtn: string;
  hiredBadge: string;
  autoProduceLabel: string;
  officeModalBtn: string;
  smithsModalBtn: string;
  smithsTitle: string;
  smithsSubtitle: string;
  smithBayTitle: (bayNum: number) => string;
  smithLockedBadge: string;
  smithUnlockBtn: (cost: number) => string;
  smithSpeedLabel: string;
  smithAutoToggle: string;
  smithAssignLabel: string;
  smithAssignAuto: string;
  smithCraftHereBtn: string;
  smithTierLabels: Record<1 | 2 | 3 | 4, string>;
  weaponTierLabels: Record<1 | 2 | 3 | 4, string>;
  smithNextTierHint: (nextLvl: number) => string;
  smithMaxTierHint: string;
  smithWoodStationLabel: string;
  smithStoneStationLabel: string;
  smithIronStationLabel: string;
  futureSmithsNote: string;
  closeBtn: string;
  categoryAll: string;
  categories: Record<RackCategoryId, string>;
  shortCategories: Record<RackCategoryId, string>;
  weapons: Record<WeaponId, { name: string; desc: string }>;
  upgrades: Record<UpgradeId, { name: string; desc: string; formatEffect: (level: number) => string }>;
  staffRoles: Record<StaffRole, { name: string; roleDesc: string; formatEffect: (level: number) => string }>;
  ledgerSummaryTitle: string;
  totalRevenueLabel: string;
  totalSalariesLabel: string;
  weaponsSoldLabel: string;
  activeCustomersLabel: string;
  forgeStatusIdle: string;
  forgeHint: string;
  activeCraftTitle: string;
  idleCraftNote: string;
  selectedWeaponTitle: string;
  craftNowBtn: string;
  craftCostShort: string;
  craftTimeShort: string;
  sellPriceShort: string;
  netProfitShort: string;
  stockAvailableLabel: string;
  upgradePriceBtn: string;
  quickCraftTitle: string;
  autoSpecialtyTitle: string;
  activeLabel: string;
  pausedLabel: string;
  notHiredLabel: string;
  inventoryOverviewTitle: string;
  registerSectionTitle: string;
  staffSectionTitle: string;
  officeIncludesLabel: string;
  lockedInTier1Badge: string;
  unlocksAtStoneShop: string;
  unlocksAtIronShop: string;
  racksScreenDesc: string;
  rackSlotsUsageLabel: string;
  pricesScreenDesc: string;
  cashierScreenDesc: string;
  staffScreenDesc: string;
  discontinuedInStoneShop: string;
  discontinuedInIronShop: string;
  woodClearanceNote: string;
  legacyClearanceNote: string;
  wrongRackMaterialToast: string;
  interactWoodClearanceRack: string;
  interactLegacyClearanceRack: string;
  waitingForStoneWeapon: string;
  waitingForIronWeapon: string;
  // Golden Customer
  goldenCustomerTitle: string;
  goldenCustomerBadge: string;
  goldenCustomerSubtitle: string;
  goldenNormalSellBtn: (price: number) => string;
  goldenTenXSellBtn: (price: number) => string;
  goldenWatchAdBtn: string;
  goldenPreviewBoxTitle: string;
  goldenPreviewBoxDesc: string;
  goldenSimulateSuccessBtn: string;
  goldenSimulateFailBtn: string;
  goldenBannerWaiting: string;
  goldenAdFailedToast: string;
  goldenRewardToast: (amount: number) => string;
  goldenRevealTitle: string;
  goldenRevealSubtitle: string;
  goldenNormalToast: (amount: number) => string;
  goldenAlreadyClaimedToast: string;
  // Special Orders
  specialOrdersBtn: string;
  specialOrdersTitle: string;
  specialTabActive: string;
  specialTabBoard: string;
  specialVisitorBannerTitle: string;
  specialArchetypes: Record<SpecialCustomerArchetype, string>;
  specialOrderTitles: Record<string, string>;
  specialTimedLabel: (sec: number) => string;
  specialUntimedLabel: string;
  specialMaxActiveWarning: string;
  specialAcceptBtn: string;
  specialDeclineBtn: string;
  specialRefreshBoardBtn: string;
  specialUseStockBtn: string;
  specialCraftBtn: string;
  specialDeliverBtn: string;
  specialCancelBtn: string;
  specialCancelConfirmTitle: string;
  specialCancelConfirmBody: string;
  specialCancelConfirmYes: string;
  specialReadyStatus: string;
  specialNoActiveOrders: string;
  specialNoBoardOrders: string;
  specialRewardLabel: string;
  specialOrderAcceptedToast: (title: string) => string;
  specialOrderDeliveredToast: (title: string, gold: number) => string;
  specialOrderExpiredToast: (title: string) => string;
  specialOrderCancelledToast: (title: string) => string;
  specialStockAssignedToast: (weaponName: string) => string;
  specialOrderPickedUpToast: (weaponName: string) => string;
  specialOrderPlacedZoneToast: (weaponName: string) => string;
  specialOrderCraftStartedToast: (weaponName: string) => string;
  interactOrderBoard: string;
  interactOrderCollectionInspect: string;
  interactPlaceOrderWeapon: (weaponName: string) => string;
  interactPickUpOrderReady: string;
  interactSpecialVisitor: string;
  // Management UI overhaul labels
  backBtn: string;
  detailsBtn: string;
  manageUpgradeBtn: string;
  expectedProfitLabel: string;
  queueWaitingLabel: string;
  benchStatusLabel: string;
  activeSmithsCountLabel: string;
  nextLevelLabel: string;
  fillPercentLabel: string;
  tapForDetailsHint: string;
  newSellPriceLabel: string;
  weaponsInRackLabel: string;
  moveCloserToCheckoutToast: string;
  tabForgeAndSmiths: string;
  tabSalesAndCashier: string;
  tabRacksAndPrices: string;
  tabStaffAndOffice: string;
  tabStoreAndTiers: string;
  shopOpenLabel: string;
  shopClosedLabel: string;
  // Sales & Customer Analytics
  salesAnalyticsTitle: string;
  salesCountLabel: string;
  netProfitTotalLabel: string;
  bestSellingWeaponLabel: string;
  noSalesYetLabel: string;
  customersBoughtLabel: string;
  customersLeftEmptyLabel: string;
  regularCustomersSalesLabel: string;
  goldenCustomersSalesLabel: string;
}

export const STRINGS: Record<LanguageCode, GameStrings> = {
  ar: {
    dir: 'rtl',
    gameTitle: 'إمبراطورية الأسلحة الوسطى',
    gameSubtitle:
      'ابدأ بمتجرك الخشبي البسيط واصنع السيوف والخناجر الخشبية بيديك، ثم طوّر حدادك وكاشيرك لترتقي إلى المتجر الحجري المزخرف وأسلحته الحجرية الفاخرة.',
    startGame: 'ابدأ اللعب',
    continueGame: 'متابعة التقدم',
    playBtn: 'ابدأ اللعب',
    continueBtn: 'متابعة اللعبة',
    settingsBtn: 'الإعدادات',
    controlHint:
      'عصا التحكم أو WASD للحركة · المسافة أو زر التفاعل للعمل · السحب/العجلة للتقريب',
    goldLabel: 'الذهب',
    profitLabel: 'الأرباح',
    spentLabel: 'التكلفة',
    stockLabel: 'المعروض',
    servedLabel: 'الزبائن',
    queueLabel: 'الطابور',
    ordersLabel: 'الطلبات',
    readyLabel: 'جاهز',
    smithsLabel: 'الحداد',
    shopLevelLabel: 'مستوى المتجر',
    shopTierLabel: 'مرحلة المتجر',
    shopTierNames: {
      1: 'المتجر الخشبي',
      2: 'المتجر الحجري',
      3: 'المتجر الحديدي',
      4: 'المتجر الملكي',
    },
    salaryCycleLabel: 'الرواتب/دورة',
    carryingLabel: 'تحمل الآن',
    manageShopBtn: 'إدارة المتجر',
    hideHudBtn: 'إخفاء الواجهة',
    showHudBtn: 'إظهار الواجهة',
    cameraFirstPerson: 'منظور أول',
    cameraThirdPerson: 'منظور ثالث',
    switchCameraAria: 'تبديل منظور الكاميرا',
    fpLookHint: 'اسحب الشاشة للدوران · زر التفاعل أو المسافة للعمل',
    openShopTooltip: 'فتح المتجر',
    closeShopTooltip: 'إغلاق المتجر',
    shopOpenedToast: 'تم فتح أبواب المتجر لاستقبال الزبائن',
    shopClosedToast: 'تم إغلاق المتجر — لن يدخل زبائن جدد حتى يُفتح',
    shopClosedBadge: 'مغلق',
    upgradeToTier2Btn: 'UPGRADE SHOP — LEVEL 2',
    upgradeToTier3Btn: 'UPGRADE SHOP — LEVEL 3',
    tier2CelebrationTitle: 'تم تطوير المتجر إلى المستوى الحجري!',
    tier2CelebrationSubtitle: 'انكشفت الزخارف الحجرية وفتحت أسلحة الحجر الأربعة',
    tier2RequirementsTitle: 'شروط التطوير إلى المتجر الحجري (المستوى 2)',
    tier3CelebrationTitle: 'تمت الترقية إلى إمبراطورية الحدادة الحديدية!',
    tier3CelebrationSubtitle: 'افتُتح مصهر الحديد المزدوج، وانضم الحداد الثاني، وفُتحت الأسلحة الحديدية الخمسة',
    tier3RequirementsTitle: 'شروط التطوير إلى المتجر الحديدي (المستوى 3)',
    reqBlacksmithLabel: 'الحداد الأول',
    reqCashierLabel: 'الكاشير',
    reqShopLevelLabel: 'مستوى المتجر',
    tabCraft: 'التصنيع',
    tabSmiths: 'الحداد',
    tabCashier: 'الكاشير',
    tabStaff: 'الطاقم',
    tabUpgrades: 'المتجر',
    tabPrices: 'الأسعار',
    tabRacks: 'الرفوف',
    settingsTitle: 'الإعدادات',
    audioSection: 'الصوت والموسيقى',
    musicVolumeLabel: 'صوت الموسيقى',
    sfxVolumeLabel: 'المؤثرات الصوتية',
    muteAllLabel: 'كتم جميع الأصوات',
    graphicsSection: 'جودة الرسومات',
    graphicsLow: 'منخفض',
    graphicsMedium: 'متوسط',
    graphicsHigh: 'مرتفع',
    fpsSection: 'معدل الإطارات (FPS)',
    fpsQualityPreservedHint: 'يضبط سقف الإطارات فقط دون خفض جودة الخامات أو الإضاءة أو الظلال.',
    fpsDisplayCappedNote: (targetFps, screenHz) =>
      `الحد المختار ${targetFps} FPS — معدل تحديث الشاشة المكتشف ~${screenHz}Hz، ولن يتجاوز العرض حد الشاشة.`,
    fpsDisplayActiveNote: (targetFps, screenHz) =>
      `سقف الإطارات الحالي ${targetFps} FPS (معدل تحديث الشاشة ~${screenHz}Hz).`,
    controlsSection: 'التحكم وعصا اللمس',
    joystickSizeLabel: 'حجم عصا التحكم',
    sizeSmall: 'صغير',
    sizeMedium: 'متوسط',
    sizeLarge: 'كبير',
    joystickOpacityLabel: 'شفافية العصا',
    moveSensitivityLabel: 'حساسية الحركة',
    languageSection: 'اللغة',
    otherSection: 'خيارات إضافية',
    showHintsLabel: 'إظهار التلميحات',
    restoreDefaultsBtn: 'استعادة الإعدادات الافتراضية',
    versionLabel: 'الإصدار',
    settingsResetToast: 'تمت استعادة الإعدادات الافتراضية',
    craftBtn: 'صناعة',
    queueBtn: '+ طابور',
    rackFull: 'الرف ممتلئ',
    noGold: 'ذهب غير كافٍ',
    craftingNow: 'قيد التصنيع',
    inQueue: 'في الانتظار',
    costLabel: 'التكلفة',
    sellLabel: 'البيع',
    netLabel: 'الربح',
    durationLabel: 'المدة',
    secondsShort: 'ث',
    levelLabel: 'المستوى',
    maxLevel: 'أقصى مستوى',
    upgradeBtn: 'ترقية',
    upgradeItemBtn: 'تطوير السعر',
    effectLabel: 'التأثير الحالي',
    pauseTitle: 'إيقاف مؤقت',
    resumeBtn: 'استئناف اللعب',
    restartShopBtn: 'إعادة ضبط المتجر',
    confirmResetTitle: 'تأكيد إعادة الضبط',
    confirmResetBody: 'هل تريد مسح التقدم المحفوظ والبدء بمتجر خشبي جديد برصيد 120 قطعة ذهبية؟',
    confirmYes: 'نعم، ابدأ من جديد',
    confirmCancel: 'إلغاء',
    backToTitleBtn: 'شاشة البداية',
    hideDock: 'إخفاء القائمة',
    showDock: 'إدارة المتجر',
    resetCamera: 'تركيز الكاميرا',
    zoomIn: 'تقريب',
    zoomOut: 'إبعاد',
    muteSound: 'كتم الصوت',
    unmuteSound: 'تشغيل الصوت',
    pauseGame: 'إيقاف مؤقت',
    switchLang: 'EN',
    interactKeyHint: 'مسافة / E',
    interactIdleLabel: 'اقترب من محطة',
    interactServeCustomer: 'خدمة الزبون',
    interactCheckoutEmpty: 'الكاشير',
    interactHammerSmith: (bayNum) => `عمل الحداد #${bayNum}`,
    interactOpenSmith: (bayNum) => `إدارة الحداد #${bayNum}`,
    interactUnlockSmith: (bayNum, cost) => `فتح حداد #${bayNum} (${cost})`,
    interactPickUpReady: 'حمل سلاح جاهز',
    interactPlaceOnRack: (weaponName) => `عرض ${weaponName}`,
    interactCraftCategory: (catName) => `رف ${catName}`,
    interactUnlockOffice: (cost) => `فتح المكتب (${cost})`,
    interactOpenOffice: 'إدارة الموظفين',
    checkoutProgressLabel: 'جاري إتمام البيع',
    registerTitle: 'جهاز الكاشير',
    registerDesc: 'يطوّر صندوق الدفع ويختصر وقت خدمة كل زبون.',
    registerSpeedFormat: (lvl, sec) => `المستوى ${lvl} · مدة الدفع ${sec.toFixed(2)}ث`,
    officeTitle: 'مكتب الإدارة والموظفون',
    officeLockedTitle: 'غرفة المكتب مغلقة',
    officeLockedDesc:
      'افتح باب المكتب في الجناح الأيمن لتوظيف الكاشير ومساعد التصنيع وعامل ترتيب الرفوف.',
    unlockOfficeBtn: (cost) => `فتح المكتب (${cost} ذهب)`,
    officeUnlockedToast: 'تم فتح غرفة المكتب! يمكنك الآن توظيف الكاشير والعمال',
    registerUpgradedToast: (level) => `تمت ترقية جهاز الكاشير إلى المستوى ${level}`,
    staffHiredToast: (roleName) => `تم توظيف ${roleName} بنجاح`,
    staffUpgradedToast: (roleName, level) => `تمت ترقية ${roleName} إلى المستوى ${level}`,
    salaryPaidToast: (amount) => `دفع رواتب الموظفين: -${amount} ذهب`,
    pickedUpToast: (weaponName) => `حملت ${weaponName} — توجه إلى الرف لعرضه`,
    stockedRackToast: (weaponName) => `تم وضع ${weaponName} على رف العرض`,
    craftedReadyToast: (weaponName) => `جهز ${weaponName} على طاولة العمل`,
    soldToast: (weaponName, price) => `تم بيع ${weaponName} مقابل +${price} ذهب`,
    craftedToast: (weaponName) => `تمت صناعة ${weaponName} وعرضه على الرف`,
    upgradedToast: (upgradeName, level) => `تمت ترقية ${upgradeName} إلى المستوى ${level}`,
    productUpgradedToast: (weaponName, level) =>
      `تطورت جودة ${weaponName} إلى المستوى ${level} (+20% سعر بيع)`,
    smithUnlockedToast: (bayNum) => `تم فتح الحداد #${bayNum}`,
    smithUpgradedToast: (bayNum, level, tierChanged) =>
      tierChanged
        ? `تطوّر الحداد #${bayNum} إلى المستوى ${level} واكتسب معدات أقوى!`
        : `ترقّى الحداد #${bayNum} إلى المستوى ${level}`,
    hireCostLabel: 'التوظيف',
    salaryLabel: 'الراتب',
    hireBtn: 'توظيف',
    hiredBadge: 'يعمل',
    autoProduceLabel: 'تصنيع تلقائي',
    officeModalBtn: 'المكتب',
    smithsModalBtn: 'الحداد',
    smithsTitle: 'طاولة الحداد والتصنيع',
    smithsSubtitle: 'الحداد الأول ينفّذ طلباتك ويزيد سرعة الصناعة مع كل ترقية.',
    smithBayTitle: (bayNum) => `الحداد #${bayNum}`,
    smithLockedBadge: 'مغلق',
    smithUnlockBtn: (cost) => `فتح الحداد (${cost} ذهب)`,
    smithSpeedLabel: 'سرعة العمل',
    smithAutoToggle: 'تلقائي',
    smithAssignLabel: 'التخصص',
    smithAssignAuto: 'متنوع (الأقل مخزوناً)',
    smithCraftHereBtn: 'صناعة هنا',
    smithTierLabels: {
      1: 'نجارة خشبية · طاولة نحت',
      2: 'موقد حجري · سندان وأدوات نحت',
      3: 'مصهر حديدي متقدم',
      4: 'مصهر ملكي فاخر',
    },
    weaponTierLabels: {
      1: 'إصدار أساسي',
      2: 'إتقان محسّن',
      3: 'حِرفي مزخرف',
      4: 'إصدار فاخر',
    },
    smithNextTierHint: (nextLvl) => `التطوير الشكلي عند المستوى ${nextLvl}`,
    smithMaxTierHint: 'بلغ أعلى مستوى إتقان!',
    smithWoodStationLabel: 'طاولة النجارة الخشبية',
    smithStoneStationLabel: 'موقد الحجر والسندان الحجري',
    smithIronStationLabel: 'مصهر الحديد المزدوج والسندان الفولاذي',
    futureSmithsNote: 'ستُفتح محطة حداد إضافية عند الترقية إلى المراحل الأعلى.',
    closeBtn: 'إغلاق',
    categoryAll: 'الكل',
    categories: {
      swords: 'رف السيوف والأنصال',
      daggers: 'رف الخناجر',
      heavy: 'رف الفؤوس والمطارق',
    },
    shortCategories: {
      swords: 'السيوف',
      daggers: 'الخناجر',
      heavy: 'الفؤوس',
    },
    weapons: {
      woodenDagger: {
        name: 'خنجر خشبي',
        desc: 'خنجر منحوت من الخشب الصلب للمبتدئين والتدريب.',
      },
      woodenSword: {
        name: 'سيف خشبي',
        desc: 'سيف تدريب خشبي خفيف ومتوازن بسعر مناسب.',
      },
      stoneDagger: {
        name: 'خنجر حجري',
        desc: 'خنجر بنصل حجري مصقول ومقبض ملفوف بالجلد.',
      },
      stoneAxe: {
        name: 'فأس حجري',
        desc: 'فأس قتالي برأس حجري منحوت وضربة قوية.',
      },
      stoneWarhammer: {
        name: 'مطرقة حجرية',
        desc: 'مطرقة حجرية ثقيلة بكتلة جرانيت صلبة.',
      },
      stoneSword: {
        name: 'سيف حجري',
        desc: 'سيف حجري مهيب بنصل عريض وزخارف منحوتة.',
      },
      ironDagger: {
        name: 'خنجر حديدي',
        desc: 'خنجر فولاذي مدبب بنصل مطروق، مقبض جلدي ومقبض حديدي مصقول.',
      },
      ironAxe: {
        name: 'فأس حديدي',
        desc: 'فأس حديدي هلالي ثقيل بحافة قاطعة لامعة ومقبض خشب دردار متين.',
      },
      ironWarhammer: {
        name: 'مطرقة حديدية',
        desc: 'مطرقة حرب حديدية ضخمة برأس مطروق وشوكة خلفية خارقة للدروع.',
      },
      ironSword: {
        name: 'سيف حديدي',
        desc: 'سيف طويل من الحديد المطروق مع واقي متقاطع وأخدود وسطي متوازن.',
      },
      ironSickle: {
        name: 'منجل حديدي',
        desc: 'منجل قتالي حديدي فاخر بنصل مقوس حاد كالشفر ومقبض متوازن.',
      },
      knightShield: {
        name: 'درع الفارس',
        desc: 'درع ملكي أرجواني مطعّم بالذهب لحماية نخبة الفرسان.',
      },
      battleAxe: {
        name: 'الرمح الملكي',
        desc: 'رمح ملكي حاد النصل مطعّم بالذهب وراية قرمزية فاخرة.',
      },
      royalBow: {
        name: 'القوس الملكي',
        desc: 'قوس زمردي مطلي بالذهب منحوت بدقة فائقة لأمهر الرماة.',
      },
      arcaneStaff: {
        name: 'العصا السحرية',
        desc: 'عصا سبجية مرصعة بكريستالة سماوية متوهجة بالطاقة الملكية.',
      },
    },
    upgrades: {
      craftSpeed: {
        name: 'كفاءة الورشة',
        desc: 'يزيد سرعة التصنيع في طاولة الحداد.',
        formatEffect: (lvl) => `سرعة التصنيع ×${(1 + 0.25 * (lvl - 1)).toFixed(2)}`,
      },
      displayCapacity: {
        name: 'سعة الرفوف',
        desc: 'يزيد عدد الأسلحة المعروضة لكل نوع في الرف.',
        formatEffect: (lvl) => `${lvl + 1} قطع لكل سلاح`,
      },
      serviceSpeed: {
        name: 'سرعة الخدمة',
        desc: 'يسرّع إتمام البيع ويزيد إقبال الزبائن.',
        formatEffect: (lvl) => `سرعة البيع ×${(1 + 0.3 * (lvl - 1)).toFixed(2)}`,
      },
    },
    staffRoles: {
      cashier: {
        name: 'الكاشير',
        roleDesc: 'يخدم طابور الزبائن عند الكاشير تلقائياً.',
        formatEffect: (lvl) => `سرعة الكاشير ×${(1 + 0.25 * (lvl - 1)).toFixed(2)}`,
      },
      producer: {
        name: 'مشرف الورشة',
        roleDesc: 'يرفع سرعة الحداد ويشغّل التصنيع التلقائي.',
        formatEffect: (lvl) => `تعزيز السرعة ×${(1.35 + 0.25 * (lvl - 1)).toFixed(2)}`,
      },
      stocker: {
        name: 'عامل الترتيب',
        roleDesc: 'ينقل الأسلحة الجاهزة من طاولة العمل إلى الرفوف.',
        formatEffect: (lvl) => `سرعة النقل ${(3.1 + 0.65 * (lvl - 1)).toFixed(1)} م/ث`,
      },
    },
    ledgerSummaryTitle: 'ملخص الأرباح والتجارة',
    totalRevenueLabel: 'إجمالي المبيعات',
    totalSalariesLabel: 'الرواتب المدفوعة',
    weaponsSoldLabel: 'الأسلحة المباعة',
    activeCustomersLabel: 'زبائن بالمتجر',
    forgeStatusIdle: 'طاولة العمل جاهزة — اختر سلاحاً للتصنيع',
    forgeHint: 'حرّك البطل لجمع الأسلحة أو افتح قائمة الإدارة',
    activeCraftTitle: 'حالة التصنيع الحالية',
    idleCraftNote: 'لا يوجد سلاح قيد التصنيع الآن',
    selectedWeaponTitle: 'بطاقة السلاح',
    craftNowBtn: 'اصنع الآن',
    craftCostShort: 'التكلفة',
    craftTimeShort: 'الوقت',
    sellPriceShort: 'سعر البيع',
    netProfitShort: 'الربح',
    stockAvailableLabel: 'المعروض',
    upgradePriceBtn: 'تطوير السعر',
    quickCraftTitle: 'تصنيع سريع',
    autoSpecialtyTitle: 'التخصص التلقائي',
    activeLabel: 'مفعّل',
    pausedLabel: 'متوقف',
    notHiredLabel: 'غير موظّف',
    inventoryOverviewTitle: 'توزيع الرفوف والمخزون',
    registerSectionTitle: 'الكاشير وصندوق الدفع',
    staffSectionTitle: 'تطوير الموظفين',
    officeIncludesLabel: 'يفتح توظيف الكاشير ومشرف الورشة وعامل الترتيب',
    lockedInTier1Badge: 'مقفل حالياً',
    unlocksAtStoneShop: 'يُفتح في المتجر الحجري (المستوى 2)',
    unlocksAtIronShop: 'يُفتح في المتجر الحديدي (المستوى 3)',
    racksScreenDesc: 'تابع امتلاء كل رف عرض والأسلحة الجاهزة على طاولة التسليم.',
    rackSlotsUsageLabel: 'السعة المشغولة',
    pricesScreenDesc: 'أسعار البيع الرسمية وإمكانية تحسين جودة كل سلاح (+20%).',
    cashierScreenDesc: 'إدارة الكاشير وصندوق الدفع لتسريع خدمة الزبائن.',
    staffScreenDesc: 'توظيف وترقية فريق العمل داخل المتجر.',
    discontinuedInStoneShop: 'توقّف تصنيعه في المتجر الحجري',
    discontinuedInIronShop: 'توقّف تصنيعه في المتجر الحديدي',
    woodClearanceNote: 'متبقي من المخزون الخشبي للبيع فقط — تصنيع الخشب متوقف في المتجر الحجري.',
    legacyClearanceNote: 'متبقي من مخزون المراحل السابقة للبيع فقط — التصنيع الآن للأسلحة الحديدية حصراً.',
    wrongRackMaterialToast: 'هذا السلاح لا يوضع على هذا الرف',
    interactWoodClearanceRack: 'رف الأسلحة الخشبية المتبقية',
    interactLegacyClearanceRack: 'رف الأسلحة السابقة المتبقية',
    waitingForStoneWeapon: 'بانتظار سلاح حجري',
    waitingForIronWeapon: 'بانتظار سلاح حديدي',
    // Golden Customer
    goldenCustomerTitle: 'الزبون الذهبي الملكي',
    goldenCustomerBadge: 'زبون ذهبي',
    goldenCustomerSubtitle: 'شخصية نبيلة ثرية! يمكنك البيع بالسعر الذهبي المضاعف (×10) أو السعر العادي أو مشاهدة إعلان لمكافأة مفاجئة.',
    goldenNormalSellBtn: (price) => `بيع عادي (+${price} ذهب)`,
    goldenTenXSellBtn: (price) => `بيع ذهبي ×10 (+${price} ذهب)`,
    goldenWatchAdBtn: 'مشاهدة إعلان لمكافأة مفاجئة',
    goldenPreviewBoxTitle: 'وضع الاختبار التجريبي (Preview Test Mode)',
    goldenPreviewBoxDesc: 'لا يوجد مزود إعلانات حقيقي هنا — يمكنك محاكاة إكمال الإعلان للحصول على مكافأة مفاجئة، أو محاكاة إلغائه/فشله:',
    goldenSimulateSuccessBtn: 'محاكاة نجاح الإعلان (مكافأة مفاجئة)',
    goldenSimulateFailBtn: 'محاكاة إلغاء / فشل الإعلان',
    goldenBannerWaiting: 'الزبون الذهبي ينتظر قرارك عند الكاشير',
    goldenAdFailedToast: 'تم إلغاء أو تعذّر الإعلان — لم تُمنح مكافأة',
    goldenRewardToast: (amount) => `مفاجأة الزبون الذهبي! +${amount} ذهب`,
    goldenRevealTitle: 'مفاجأة الزبون الذهبي!',
    goldenRevealSubtitle: 'تمت إضافة المكافأة السرية إلى رصيدك',
    goldenNormalToast: (amount) => `تم البيع للزبون الذهبي بالسعر العادي +${amount} ذهب`,
    goldenAlreadyClaimedToast: 'تم استلام مكافأة هذا الزبون الذهبي مسبقاً',
    // Special Orders
    specialOrdersBtn: 'الطلبات',
    specialOrdersTitle: 'الطلبات الخاصة ولوحة العقود',
    specialTabActive: 'الطلبات النشطة',
    specialTabBoard: 'لوحة الطلبات',
    specialVisitorBannerTitle: 'زبون خاص ينتظر عرضك داخل المتجر',
    specialArchetypes: {
      merchant: 'تاجر القوافل',
      traveler: 'رحّالة مغامر',
      warrior: 'محارب نبيل',
    },
    specialOrderTitles: {
      order_caravan_escort: 'تجهيز قافلة تجارية',
      order_guild_contract: 'عقد نقابة التجار',
      order_road_expedition: 'عتاد رحلة استكشاف',
      order_duelist_kit: 'عدة مبارز متمرس',
      order_watchtower_supply: 'إمداد برج الحراسة',
      order_vanguard_arsenal: 'ترسانة الطليعة',
    },
    specialTimedLabel: (sec) => `مؤقت · ${sec}ث`,
    specialUntimedLabel: 'بدون وقت محدد',
    specialMaxActiveWarning: 'وصلت للحد الأقصى (طلبان نشطان). أنجز أو ألغِ طلباً لقبول طلب جديد.',
    specialAcceptBtn: 'قبول الطلب',
    specialDeclineBtn: 'رفض',
    specialRefreshBoardBtn: 'تحديث اللوحة',
    specialUseStockBtn: 'من المخزون',
    specialCraftBtn: 'اصنع للطلب',
    specialDeliverBtn: 'تسليم الطلب',
    specialCancelBtn: 'إلغاء الطلب',
    specialCancelConfirmTitle: 'تأكيد إلغاء الطلب',
    specialCancelConfirmBody: 'هل تريد إلغاء هذا الطلب؟ لن تحصل على مكافأة، وستعود الأسلحة المجمّعة إلى مخزونك.',
    specialCancelConfirmYes: 'نعم، إلغاء الطلب',
    specialReadyStatus: 'جاهز للتسليم',
    specialNoActiveOrders: 'لا توجد طلبات خاصة نشطة الآن. اقبل طلباً من اللوحة أو من الزبائن الزائرين.',
    specialNoBoardOrders: 'لا توجد عروض متاحة حالياً.',
    specialRewardLabel: 'المكافأة',
    specialOrderAcceptedToast: (title) => `تم قبول الطلب: ${title}`,
    specialOrderDeliveredToast: (title, gold) => `تم تسليم "${title}" بنجاح! +${gold} ذهب`,
    specialOrderExpiredToast: (title) => `انتهى وقت الطلب "${title}" — أُعيدت الأسلحة المتبقية`,
    specialOrderCancelledToast: (title) => `تم إلغاء الطلب "${title}"`,
    specialStockAssignedToast: (weaponName) => `تم تحويل ${weaponName} إلى منطقة تجميع الطلبات`,
    specialOrderPickedUpToast: (weaponName) => `حملت ${weaponName} للطلب — ضعه على طاولة تجميع الطلبات`,
    specialOrderPlacedZoneToast: (weaponName) => `تم وضع ${weaponName} في منطقة تجميع الطلبات`,
    specialOrderCraftStartedToast: (weaponName) => `بدأ الحداد بتصنيع ${weaponName} للطلب الخاص`,
    interactOrderBoard: 'لوحة الطلبات الخاصة',
    interactOrderCollectionInspect: 'منطقة تجميع الطلبات',
    interactPlaceOrderWeapon: (weaponName) => `تسليم ${weaponName} للطلب`,
    interactPickUpOrderReady: 'حمل سلاح للطلب',
    interactSpecialVisitor: 'التحدث مع الزبون الخاص',
    backBtn: 'رجوع',
    detailsBtn: 'التفاصيل',
    manageUpgradeBtn: 'إدارة وترقية',
    expectedProfitLabel: 'الربح المتوقع',
    queueWaitingLabel: 'في الطابور',
    benchStatusLabel: 'حالة الطاولة',
    activeSmithsCountLabel: 'الحدادون',
    nextLevelLabel: 'المستوى التالي',
    fillPercentLabel: 'الامتلاء',
    tapForDetailsHint: 'اضغط للتفاصيل والترقية',
    newSellPriceLabel: 'السعر بعد الترقية',
    weaponsInRackLabel: 'الأنواع بالرف',
    moveCloserToCheckoutToast: 'اقترب من طاولة الكاشير لإتمام البيع',
    tabForgeAndSmiths: 'الورشة',
    tabSalesAndCashier: 'الكاشير',
    tabRacksAndPrices: 'الرفوف',
    tabStaffAndOffice: 'الطاقم',
    tabStoreAndTiers: 'المتجر',
    shopOpenLabel: 'المتجر مفتوح',
    shopClosedLabel: 'المتجر مغلق',
    salesAnalyticsTitle: 'سجل المبيعات وإحصائيات الزبائن',
    salesCountLabel: 'عدد عمليات البيع',
    netProfitTotalLabel: 'إجمالي الأرباح الصافية',
    bestSellingWeaponLabel: 'أكثر المنتجات مبيعاً',
    noSalesYetLabel: 'لا مبيعات بعد',
    customersBoughtLabel: 'الزبائن الذين اشتروا',
    customersLeftEmptyLabel: 'غادروا دون شراء',
    regularCustomersSalesLabel: 'مبيعات الزبائن العاديين',
    goldenCustomersSalesLabel: 'مبيعات الزبائن الذهبيين',
  },
  en: {
    dir: 'ltr',
    gameTitle: 'Medieval Weapons Empire',
    gameSubtitle:
      'Start in your humble wooden workshop crafting wooden swords & daggers by hand, then level up your smith & cashier to unlock the ornate Stone Armory.',
    startGame: 'PLAY',
    continueGame: 'CONTINUE',
    playBtn: 'PLAY',
    continueBtn: 'CONTINUE',
    settingsBtn: 'SETTINGS',
    controlHint:
      'Joystick or WASD to Move · Interact Button or Space · Pinch/Scroll to Zoom',
    goldLabel: 'Gold',
    profitLabel: 'Profit',
    spentLabel: 'Cost',
    stockLabel: 'Stock',
    servedLabel: 'Served',
    queueLabel: 'Queue',
    ordersLabel: 'Orders',
    readyLabel: 'Ready',
    smithsLabel: 'Smith',
    shopLevelLabel: 'Shop Lv.',
    shopTierLabel: 'Shop Tier',
    shopTierNames: {
      1: 'Wooden Shop',
      2: 'Stone Shop',
      3: 'Iron Armory',
      4: 'Royal Armory',
    },
    salaryCycleLabel: 'Wages/cycle',
    carryingLabel: 'Carrying',
    manageShopBtn: 'Manage Shop',
    hideHudBtn: 'Hide UI',
    showHudBtn: 'Show UI',
    cameraFirstPerson: '1st Person',
    cameraThirdPerson: '3rd Person',
    switchCameraAria: 'Toggle Camera View',
    fpLookHint: 'Drag to look around · Space / E to interact',
    openShopTooltip: 'Open Shop',
    closeShopTooltip: 'Close Shop',
    shopOpenedToast: 'Shop doors opened — customers may enter!',
    shopClosedToast: 'Shop closed — no new customers will enter',
    shopClosedBadge: 'Closed',
    upgradeToTier2Btn: 'UPGRADE SHOP — LEVEL 2',
    upgradeToTier3Btn: 'UPGRADE SHOP — LEVEL 3',
    tier2CelebrationTitle: 'Shop Upgraded to Stone Level!',
    tier2CelebrationSubtitle: 'Ornate dragon stonework & 4 Stone Weapons unlocked!',
    tier2RequirementsTitle: 'Stone Shop (Level 2) Upgrade Requirements',
    tier3CelebrationTitle: 'Upgraded to Iron Blacksmith Empire!',
    tier3CelebrationSubtitle: 'Realistic stone-iron forge, 2nd Master Blacksmith & 5 Iron Weapons unlocked!',
    tier3RequirementsTitle: 'Iron Shop (Level 3) Upgrade Requirements',
    reqBlacksmithLabel: 'Blacksmith #1',
    reqCashierLabel: 'Cashier',
    reqShopLevelLabel: 'Shop Level',
    tabCraft: 'Craft',
    tabSmiths: 'Smith',
    tabCashier: 'Cashier',
    tabStaff: 'Staff',
    tabUpgrades: 'Shop',
    tabPrices: 'Prices',
    tabRacks: 'Racks',
    settingsTitle: 'Settings',
    audioSection: 'Audio & Music',
    musicVolumeLabel: 'Music Volume',
    sfxVolumeLabel: 'Sound Effects',
    muteAllLabel: 'Mute Audio',
    graphicsSection: 'Graphics Quality',
    graphicsLow: 'Low',
    graphicsMedium: 'Medium',
    graphicsHigh: 'High',
    fpsSection: 'Frame Rate (FPS)',
    fpsQualityPreservedHint: 'Adjusts frame pacing only — never downgrades textures, lighting, or shadows.',
    fpsDisplayCappedNote: (targetFps, screenHz) =>
      `Target ${targetFps} FPS — detected screen refresh is ~${screenHz}Hz; output is capped by the display.`,
    fpsDisplayActiveNote: (targetFps, screenHz) =>
      `Frame cap set to ${targetFps} FPS (detected display ~${screenHz}Hz).`,
    controlsSection: 'Touch Controls',
    joystickSizeLabel: 'Joystick Size',
    sizeSmall: 'Small',
    sizeMedium: 'Medium',
    sizeLarge: 'Large',
    joystickOpacityLabel: 'Joystick Opacity',
    moveSensitivityLabel: 'Move Sensitivity',
    languageSection: 'Language',
    otherSection: 'General Options',
    showHintsLabel: 'Show Control Hints',
    restoreDefaultsBtn: 'Restore Defaults',
    versionLabel: 'Version',
    settingsResetToast: 'Settings restored to defaults',
    craftBtn: 'Craft',
    queueBtn: '+ Queue',
    rackFull: 'Rack Full',
    noGold: 'Low Gold',
    craftingNow: 'Crafting',
    inQueue: 'Queued',
    costLabel: 'Cost',
    sellLabel: 'Sell',
    netLabel: 'Profit',
    durationLabel: 'Time',
    secondsShort: 's',
    levelLabel: 'Level',
    maxLevel: 'Max Level',
    upgradeBtn: 'Upgrade',
    upgradeItemBtn: 'Price +20%',
    effectLabel: 'Current Effect',
    pauseTitle: 'Game Paused',
    resumeBtn: 'Resume',
    restartShopBtn: 'Reset Shop Progress',
    confirmResetTitle: 'Confirm Reset',
    confirmResetBody: 'Clear saved progress and start a fresh wooden shop with 120 gold?',
    confirmYes: 'Reset Shop',
    confirmCancel: 'Cancel',
    backToTitleBtn: 'Title Screen',
    hideDock: 'Hide Panel',
    showDock: 'Manage Shop',
    resetCamera: 'Center Camera',
    zoomIn: 'Zoom In',
    zoomOut: 'Zoom Out',
    muteSound: 'Mute Audio',
    unmuteSound: 'Unmute Audio',
    pauseGame: 'Pause',
    switchLang: 'AR',
    interactKeyHint: 'Space / E',
    interactIdleLabel: 'Move near station',
    interactServeCustomer: 'Serve Customer',
    interactCheckoutEmpty: 'Cashier',
    interactHammerSmith: (bayNum) => `Work Bay #${bayNum}`,
    interactOpenSmith: (bayNum) => `Blacksmith #${bayNum}`,
    interactUnlockSmith: (bayNum, cost) => `Unlock Smith #${bayNum} (${cost}g)`,
    interactPickUpReady: 'Pick Up Weapon',
    interactPlaceOnRack: (weaponName) => `Stock ${weaponName}`,
    interactCraftCategory: (catName) => `${catName}`,
    interactUnlockOffice: (cost) => `Unlock Office (${cost}g)`,
    interactOpenOffice: 'Staff Management',
    checkoutProgressLabel: 'Processing Sale',
    registerTitle: 'Cash Register',
    registerDesc: 'Upgrades the counter till and cuts checkout time per sale.',
    registerSpeedFormat: (lvl, sec) => `Level ${lvl} · ${sec.toFixed(2)}s checkout`,
    officeTitle: 'Management Office & Staff',
    officeLockedTitle: 'Office Room Locked',
    officeLockedDesc:
      'Unlock the right-wing office door to hire a Cashier, Workshop Overseer, and Stock Clerk.',
    unlockOfficeBtn: (cost) => `Unlock Office (${cost}g)`,
    officeUnlockedToast: 'Office unlocked! Hire your Cashier & team inside',
    registerUpgradedToast: (level) => `Cash Register upgraded to Lv.${level}`,
    staffHiredToast: (roleName) => `Hired ${roleName}`,
    staffUpgradedToast: (roleName, level) => `Upgraded ${roleName} to Lv.${level}`,
    salaryPaidToast: (amount) => `Staff wages paid: -${amount}g`,
    pickedUpToast: (weaponName) => `Picked up ${weaponName} — carry to its rack`,
    stockedRackToast: (weaponName) => `Placed ${weaponName} on display rack`,
    craftedReadyToast: (weaponName) => `${weaponName} ready on bench`,
    soldToast: (weaponName, price) => `Sold ${weaponName} for +${price}g`,
    craftedToast: (weaponName) => `Crafted ${weaponName} & placed on display`,
    upgradedToast: (upgradeName, level) => `Upgraded ${upgradeName} to Lv.${level}`,
    productUpgradedToast: (weaponName, level) =>
      `${weaponName} quality upgraded to Lv.${level} (+20% price)`,
    smithUnlockedToast: (bayNum) => `Unlocked Blacksmith #${bayNum}`,
    smithUpgradedToast: (bayNum, level, tierChanged) =>
      tierChanged
        ? `Blacksmith #${bayNum} reached Lv.${level} with upgraded tools!`
        : `Blacksmith #${bayNum} upgraded to Lv.${level}`,
    hireCostLabel: 'Hire',
    salaryLabel: 'Wage',
    hireBtn: 'Hire',
    hiredBadge: 'Active',
    autoProduceLabel: 'Auto-Craft',
    officeModalBtn: 'Office',
    smithsModalBtn: 'Smith',
    smithsTitle: 'Blacksmith Workstation',
    smithsSubtitle: 'Your primary craftsman builds weapons & grows faster with each upgrade.',
    smithBayTitle: (bayNum) => `Blacksmith #${bayNum}`,
    smithLockedBadge: 'Locked',
    smithUnlockBtn: (cost) => `Unlock Smith (${cost}g)`,
    smithSpeedLabel: 'Speed',
    smithAutoToggle: 'Auto',
    smithAssignLabel: 'Specialty',
    smithAssignAuto: 'Auto (Lowest Stock)',
    smithCraftHereBtn: 'Craft Here',
    smithTierLabels: {
      1: 'Wooden Workbench · Carving Tools',
      2: 'Stone Hearth · Anvil & Masonry',
      3: 'Iron Foundry',
      4: 'Royal Crucible',
    },
    weaponTierLabels: {
      1: 'Standard',
      2: 'Refined',
      3: 'Ornate',
      4: 'Masterwork',
    },
    smithNextTierHint: (nextLvl) => `Next visual stage at Lv.${nextLvl}`,
    smithMaxTierHint: 'Maximum master tier!',
    smithWoodStationLabel: 'Carpentry Workbench',
    smithStoneStationLabel: 'Stone Forge & Anvil',
    smithIronStationLabel: 'Dual Iron Hearth & Steel Anvil',
    futureSmithsNote: 'Additional blacksmith stations unlock in higher shop expansions.',
    closeBtn: 'Close',
    categoryAll: 'All',
    categories: {
      swords: 'Sword & Blade Rack',
      daggers: 'Dagger Rack',
      heavy: 'Axe & Hammer Rack',
    },
    shortCategories: {
      swords: 'Swords',
      daggers: 'Daggers',
      heavy: 'Axes',
    },
    weapons: {
      woodenDagger: {
        name: 'Wooden Dagger',
        desc: 'Light carved hardwood training dagger for new adventurers.',
      },
      woodenSword: {
        name: 'Wooden Sword',
        desc: 'Sturdy oak practice sword with leather-wrapped grip.',
      },
      stoneDagger: {
        name: 'Stone Dagger',
        desc: 'Chiseled dark-basalt blade with sinew hilt bindings.',
      },
      stoneAxe: {
        name: 'Stone Axe',
        desc: 'Heavy carved granite war axe bound to an ash haft.',
      },
      stoneWarhammer: {
        name: 'Stone Warhammer',
        desc: 'Massive monolithic stone maul with iron collars.',
      },
      stoneSword: {
        name: 'Stone Sword',
        desc: 'Broad carved-stone greatsword with bronze crossguard.',
      },
      ironDagger: {
        name: 'Iron Dagger',
        desc: 'Forged double-edged steel dagger with curved guard and leather grip.',
      },
      ironAxe: {
        name: 'Iron Axe',
        desc: 'Bearded forged-iron battle axe with honed bevel on an ash shaft.',
      },
      ironWarhammer: {
        name: 'Iron Warhammer',
        desc: 'Heavy chamfered iron war maul with armor-piercing rear spike.',
      },
      ironSword: {
        name: 'Iron Sword',
        desc: 'Balanced cruciform steel arming sword with deep central fuller.',
      },
      ironSickle: {
        name: 'Iron Sickle',
        desc: 'Deadly crescent forged-iron war sickle with mirror-honed inner edge.',
      },
      knightShield: {
        name: 'Knight Shield',
        desc: 'Royal purple-and-gold heater shield forged for elite knights.',
      },
      battleAxe: {
        name: 'Royal Spear',
        desc: 'Gilded royal pike with a honed steel spearhead and crimson tassel.',
      },
      royalBow: {
        name: 'Royal Bow',
        desc: 'Emerald and gold recurve war bow strung by master fletchers.',
      },
      arcaneStaff: {
        name: 'Arcane Staff',
        desc: 'Obsidian and gold staff crowned with a glowing cyan crystal.',
      },
    },
    upgrades: {
      craftSpeed: {
        name: 'Workshop Efficiency',
        desc: 'Speeds up weapon crafting at the workbench.',
        formatEffect: (lvl) => `Craft speed ×${(1 + 0.25 * (lvl - 1)).toFixed(2)}`,
      },
      displayCapacity: {
        name: 'Rack Capacity',
        desc: 'Adds display slots per weapon across shop racks.',
        formatEffect: (lvl) => `${lvl + 1} slots / weapon`,
      },
      serviceSpeed: {
        name: 'Service Speed',
        desc: 'Cuts checkout time and attracts more village buyers.',
        formatEffect: (lvl) => `Service speed ×${(1 + 0.3 * (lvl - 1)).toFixed(2)}`,
      },
    },
    staffRoles: {
      cashier: {
        name: 'Cashier',
        roleDesc: 'Stands at the counter and serves queued customers automatically.',
        formatEffect: (lvl) => `Checkout ×${(1 + 0.25 * (lvl - 1)).toFixed(2)}`,
      },
      producer: {
        name: 'Workshop Overseer',
        roleDesc: 'Boosts crafting speed and automates production.',
        formatEffect: (lvl) => `Craft boost ×${(1.35 + 0.25 * (lvl - 1)).toFixed(2)}`,
      },
      stocker: {
        name: 'Stock Clerk',
        roleDesc: 'Hauls finished weapons from the output bench to display racks.',
        formatEffect: (lvl) => `Carry speed ${(3.1 + 0.65 * (lvl - 1)).toFixed(1)} m/s`,
      },
    },
    ledgerSummaryTitle: 'Shop Economy Ledger',
    totalRevenueLabel: 'Gross Sales',
    totalSalariesLabel: 'Total Wages',
    weaponsSoldLabel: 'Weapons Sold',
    activeCustomersLabel: 'Customers Inside',
    forgeStatusIdle: 'Workbench ready — pick a weapon to craft',
    forgeHint: 'Walk the shop or manage stations here',
    activeCraftTitle: 'Live Crafting',
    idleCraftNote: 'No active weapon crafting',
    selectedWeaponTitle: 'Weapon Card',
    craftNowBtn: 'Craft Now',
    craftCostShort: 'Cost',
    craftTimeShort: 'Time',
    sellPriceShort: 'Sell Price',
    netProfitShort: 'Profit',
    stockAvailableLabel: 'In Stock',
    upgradePriceBtn: 'Upgrade Price',
    quickCraftTitle: 'Quick Craft',
    autoSpecialtyTitle: 'Auto Specialty',
    activeLabel: 'ON',
    pausedLabel: 'OFF',
    notHiredLabel: 'Not Hired',
    inventoryOverviewTitle: 'Rack Distribution',
    registerSectionTitle: 'Cashier & Register',
    staffSectionTitle: 'Staff Upgrades',
    officeIncludesLabel: 'Unlocks Cashier, Workshop Overseer, and Stock Clerk',
    lockedInTier1Badge: 'Locked',
    unlocksAtStoneShop: 'Unlocks in Stone Shop (Level 2)',
    unlocksAtIronShop: 'Unlocks in Iron Shop (Level 3)',
    racksScreenDesc: 'Monitor rack slots & weapons waiting on the output bench.',
    rackSlotsUsageLabel: 'Slots Used',
    pricesScreenDesc: 'Official weapon sell prices and +20% quality upgrades.',
    cashierScreenDesc: 'Hire & level your Cashier and upgrade the checkout register.',
    staffScreenDesc: 'Hire and upgrade your armory team.',
    discontinuedInStoneShop: 'Discontinued in Stone Shop',
    discontinuedInIronShop: 'Discontinued in Iron Shop',
    woodClearanceNote: 'Leftover wooden stock sells until cleared — wooden crafting is stopped in Stone Shop.',
    legacyClearanceNote: 'Leftover prior-tier stock sells until cleared — crafting is exclusive to Iron weapons.',
    wrongRackMaterialToast: 'Weapon does not match rack material',
    interactWoodClearanceRack: 'Wooden Clearance Rack',
    interactLegacyClearanceRack: 'Legacy Stock Clearance Rack',
    waitingForStoneWeapon: 'Awaiting stone weapon',
    waitingForIronWeapon: 'Awaiting iron weapon',
    // Golden Customer
    goldenCustomerTitle: 'Royal Golden Customer',
    goldenCustomerBadge: 'Golden VIP',
    goldenCustomerSubtitle: 'A wealthy noble patron! Sell at the Golden ×10 VIP rate, regular price, or watch an ad for a surprise golden reward.',
    goldenNormalSellBtn: (price) => `Normal Sell (+${price}g)`,
    goldenTenXSellBtn: (price) => `Golden VIP ×10 Sell (+${price}g)`,
    goldenWatchAdBtn: 'Watch Ad for Surprise Reward',
    goldenPreviewBoxTitle: 'Preview Test Mode (No Ad SDK Connected)',
    goldenPreviewBoxDesc: 'Test both paths honestly: simulate completing an ad for a surprise golden reward, or simulate cancel/fail:',
    goldenSimulateSuccessBtn: 'Simulate Ad Success (Surprise Reward)',
    goldenSimulateFailBtn: 'Simulate Ad Cancel / Fail',
    goldenBannerWaiting: 'Golden Customer waiting at checkout!',
    goldenAdFailedToast: 'Ad cancelled or failed — no reward awarded',
    goldenRewardToast: (amount) => `Golden Surprise! +${amount}g`,
    goldenRevealTitle: 'Golden Surprise Reward!',
    goldenRevealSubtitle: 'Added to your treasury',
    goldenNormalToast: (amount) => `Sold to Golden Customer for +${amount}g`,
    goldenAlreadyClaimedToast: 'This Golden Customer reward was already claimed',
    // Special Orders
    specialOrdersBtn: 'Orders',
    specialOrdersTitle: 'Special Orders & Contract Board',
    specialTabActive: 'Active Orders',
    specialTabBoard: 'Order Board',
    specialVisitorBannerTitle: 'A Special Patron is waiting with a custom order',
    specialArchetypes: {
      merchant: 'Caravan Merchant',
      traveler: 'Adventurer',
      warrior: 'Noble Warrior',
    },
    specialOrderTitles: {
      order_caravan_escort: 'Caravan Escort Contract',
      order_guild_contract: 'Merchant Guild Quota',
      order_road_expedition: 'Expedition Outfitting',
      order_duelist_kit: 'Duelist Gear Kit',
      order_watchtower_supply: 'Watchtower Requisition',
      order_vanguard_arsenal: 'Vanguard Arsenal',
    },
    specialTimedLabel: (sec) => `Timed · ${sec}s`,
    specialUntimedLabel: 'Untimed',
    specialMaxActiveWarning: 'Maximum 2 active orders reached! Deliver or cancel an order first.',
    specialAcceptBtn: 'Accept Order',
    specialDeclineBtn: 'Decline',
    specialRefreshBoardBtn: 'Refresh Board',
    specialUseStockBtn: 'Use Stock',
    specialCraftBtn: 'Craft for Order',
    specialDeliverBtn: 'Deliver Order',
    specialCancelBtn: 'Cancel Order',
    specialCancelConfirmTitle: 'Confirm Order Cancellation',
    specialCancelConfirmBody: 'Cancel this special order? You will receive 0 reward, and any collected items will return to stock.',
    specialCancelConfirmYes: 'Yes, Cancel Order',
    specialReadyStatus: 'Ready to Deliver',
    specialNoActiveOrders: 'No active special orders. Accept one from the Order Board or a visiting patron.',
    specialNoBoardOrders: 'No board contracts available right now.',
    specialRewardLabel: 'Reward',
    specialOrderAcceptedToast: (title) => `Accepted order: ${title}`,
    specialOrderDeliveredToast: (title, gold) => `Delivered "${title}"! +${gold}g`,
    specialOrderExpiredToast: (title) => `Order "${title}" expired — collected items returned`,
    specialOrderCancelledToast: (title) => `Cancelled order "${title}"`,
    specialStockAssignedToast: (weaponName) => `Moved ${weaponName} to Order Collection Zone`,
    specialOrderPickedUpToast: (weaponName) => `Carrying ${weaponName} for order — place at Collection Zone`,
    specialOrderPlacedZoneToast: (weaponName) => `Placed ${weaponName} in Order Collection Zone`,
    specialOrderCraftStartedToast: (weaponName) => `Smith started crafting ${weaponName} for special order`,
    interactOrderBoard: 'Special Order Board',
    interactOrderCollectionInspect: 'Order Collection Zone',
    interactPlaceOrderWeapon: (weaponName) => `Deposit ${weaponName} for Order`,
    interactPickUpOrderReady: 'Pick Up Order Weapon',
    interactSpecialVisitor: 'Speak with Special Patron',
    backBtn: 'Back',
    detailsBtn: 'Details',
    manageUpgradeBtn: 'Manage & Upgrade',
    expectedProfitLabel: 'Est. Profit',
    queueWaitingLabel: 'In Queue',
    benchStatusLabel: 'Workbench',
    activeSmithsCountLabel: 'Smiths',
    nextLevelLabel: 'Next Level',
    fillPercentLabel: 'Fill',
    tapForDetailsHint: 'Tap for details & upgrades',
    newSellPriceLabel: 'Upgraded Price',
    weaponsInRackLabel: 'Weapons',
    moveCloserToCheckoutToast: 'Move closer to the checkout counter to serve',
    tabForgeAndSmiths: 'Forge',
    tabSalesAndCashier: 'Cashier',
    tabRacksAndPrices: 'Racks',
    tabStaffAndOffice: 'Staff',
    tabStoreAndTiers: 'Store',
    shopOpenLabel: 'Shop Open',
    shopClosedLabel: 'Shop Closed',
    salesAnalyticsTitle: 'Sales & Customer Analytics',
    salesCountLabel: 'Completed Sales',
    netProfitTotalLabel: 'Total Net Profit',
    bestSellingWeaponLabel: 'Top Selling Weapon',
    noSalesYetLabel: 'No sales yet',
    customersBoughtLabel: 'Customers Purchased',
    customersLeftEmptyLabel: 'Left Without Buying',
    regularCustomersSalesLabel: 'Regular Customer Sales',
    goldenCustomersSalesLabel: 'Golden Customer Sales',
  },
};
