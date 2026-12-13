(() => {
  "use strict";
  const key = "el3rab-v2-ui-language";
  const styleKey = "el3rab-v2-language-toggle-style";
  const sourceText = new WeakMap();
  const sourceAttrs = new WeakMap();
  let titleSource = document.title;
  let lastTitleOutput = "";
  const fragments = Object.entries(window.EL3RAB_TRANSLATION_FRAGMENTS || {}).sort((a, b) => b[0].length - a[0].length);
  const translations = new Map(Object.entries({
    "مكتبة العرب":"EL 3RAB Library","على الرف":"3LA 2LRAF","مكتبة أونلاين":"Online library","مكتبتك أونلاين":"Your online library","مكتبتك أينما كنت":"Your library, wherever you are","اكتشف الكتب":"Explore books","رشّح لي كتابًا":"Recommend a book","الأكثر مبيعًا":"Best sellers","حسب مزاجك":"For your mood","خدمات المكتبة":"Library services","المقايضة":"Book exchange","ما يطلبه القراء":"Reader requests","تتبّع الطلب":"Track an order","السلاسل":"Series","حسابي":"My account","كل الكتب":"All books","ابحث في الكتب":"Search books","تغيير الثيم":"Change theme","عميل":"Reader","مالك":"Owner","الإدارة":"Management","السلة":"Cart","صفحتي":"My profile",
    "كل الكتب":"All books","كتب":"Books","رومانسي":"Romance","فانتازيا":"Fantasy","غموض":"Mystery","جريمة":"Crime","رعب":"Horror","ساخر":"Satire","استعارة":"Borrow","كتب PDF":"PDF books","الكتاب الصوتي":"Audiobooks","Book Mark":"Bookmarks","القهوة":"Coffee","كتب دراسية":"School books","السلاسل":"Series","المؤلفون":"Authors","فريق المكتبة":"Library team","المقايضة":"Book exchange","كل الكتب · عربي":"All books · Arabic","كل الكتب · English":"All books · English","كتب عربية":"Arabic books","English books":"English books","عربي":"Arabic","الأحدث":"Newest","الأقل سعرًا":"Lowest price","الأعلى سعرًا":"Highest price","مشاهدة المزيد":"View more",
    "الأكثر مبيعًا هذا الأسبوع":"Best sellers this week","الأكثر مبيعًا":"Best sellers","الصفقة الأسبوعية":"Weekly deal","حسب مزاجك":"For your mood","خدمات المكتبة":"Library services","آراء العملاء في المكتبة":"Library reviews","ترشيحات القراء للاستعارة":"Borrowing recommendations","نادي القراءة":"Reading club","الأسئلة الشائعة":"FAQ","Gift Card":"Gift card","إرجاع كتاب":"Return a book","شراء":"Purchase","كتب القراء":"Reader books","كل الرفوف":"All shelves","تسجيل / إنشاء حساب":"Sign in / create account","تسجيل الدخول":"Sign in","إنشاء حساب":"Create account","نسيت كلمة المرور؟":"Forgot password?","إعادة تعيين كلمة المرور":"Reset password","اسم المستخدم":"Username","كلمة المرور":"Password","تأكيد كلمة المرور":"Confirm password","البريد الإلكتروني":"Email","رقم الهاتف":"Phone number","الاسم":"Name","تأكيد الطلب":"Place order","إتمام الطلب":"Checkout","بيانات التوصيل":"Delivery details","المحافظة":"Governorate","المدينة أو المركز":"City","المنطقة أو الحي":"Area","الشارع":"Street","رقم المبنى":"Building number","الدور":"Floor","الشقة":"Apartment","طريقة الاستلام":"Delivery method","طريقة الدفع":"Payment method","الدفع عند الاستلام":"Cash on delivery","محفظة إلكترونية":"Mobile wallet","صورة إيصال الدفع":"Payment receipt image","استلام من المكتبة":"Pick up from library","InstaPay":"InstaPay","إضافة للسلة":"Add to cart","أضف للسلة":"Add to cart","أضف للسلة ·":"Add to cart ·","إضافة للمشغّل":"Add to player","تشغيل":"Play","تشغيل المقطع":"Play track","إغلاق":"Close","إزالة":"Remove","حفظ":"Save","تعديل":"Edit","حذف":"Delete","متاح":"Available","نفدت الكمية":"Out of stock","بلغني":"Notify me","بلغني عند التوفر":"Notify me when available",
    "الاسم الذي يظهر للقراء":"Display name","أنا عندي حساب":"I already have an account","عندي حساب":"I already have an account","حساب واحد لرفوفك وطلباتك":"One account for your books and orders","مساحتك في المكتبة":"Your library space","حسابي ورفّي":"My account and shelf","طلباتي السابقة":"Previous orders","رفّي — الكتب التي اشتريتها":"My shelf — purchased books","قائمة أريد قراءته":"Want to read","رصيد النقاط":"Points balance","النقاط":"Points","طلب جديد":"New order","حالة الطلب":"Order status","طلب الإرجاع":"Return request","تم التأكيد":"Confirmed","جاري الشحن":"Shipping","تم التسليم":"Delivered","مكتمل":"Complete","ملغي":"Cancelled",
    "كتب للاستعارة":"Books to borrow","اﻻستعارة":"Borrowing","كتب ورقية":"Printed books","نسخة ورقية":"Print edition","كتاب صوتي":"Audiobook","الكتاب الصوتي":"Audiobook","نسخة استعارة":"Borrowing copy","الأسعار":"Prices","السعر":"Price","المخزون المتاح":"Stock available","مخزون النسخ المتاحة":"Available stock","المؤلف":"Author","القسم":"Category","الوصف":"Description","صورة الغلاف":"Cover image","الغلاف":"Cover","أضف كتابًا جديدًا":"Add a book","قائمة الكتب":"Book list","إدارة المؤلفين":"Manage authors","أصحاب الحكايات":"Authors","لون":"Color","حركة خلفية":"Background animation","إظهار":"Show","إخفاء":"Hide","الأقسام والحركة":"Sections and motion","الكتب والأسعار":"Books and prices","الخصومات والنقاط":"Discounts and points","الطلبات والخدمات":"Orders and services","التواصل":"Contact","الثيمات والخلفيات":"Themes and backgrounds","حفظ إعدادات الرئيسية":"Save home settings","تغيير ألوان السماء حسب الوقت":"Change sky colors by time","تفعيل تأثير الطقس":"Enable weather effects",
    "اسم الكتاب":"Book title","عنوان الكتاب":"Book title","رقم الطلب":"Order number","كود الطلب":"Order code","مبلغ الضمان":"Deposit","رسوم الاستعارة":"Borrowing fee","مدة الاستعارة":"Borrowing period","طلبات شراء":"Purchase orders","طلبات استعارة":"Borrowing requests","طلبات إرجاع":"Return requests","طلبات أخرى":"Other requests","الموسيقى والفيديو":"Music and video","مقاطع أضافها العميل":"Customer-submitted tracks","من مكتبة الإدارة":"From the library","رابطك الخاص":"Your private link","أضف رابطًا لقائمتك":"Add a link to your list","اسم يظهر في القائمة":"Name shown in the list","واتساب":"WhatsApp","فيسبوك":"Facebook","إنستجرام":"Instagram","تيك توك":"TikTok","المساعد الشخصي":"Personal assistant","تغيير اللغة":"Change language","اختار لغة الكتب":"Choose book language","شكل مبدّل اللغة":"Language switch style","اختار شكلًا ينسجم مع ألوان وخلفية الموقع. التغيير يظهر في الموقع ولوحة الإدارة.":"Choose a shape that matches the site's colors and background. It applies to the storefront and admin.","زجاجي هادئ":"Soft glass","شفاف ومموّه، يندمج مع أي خلفية.":"Translucent and blurred to blend into any background.","شارة كتاب":"Bookmark badge","شكل محدد بزوايا مستوحاة من علامة الصفحة.":"Defined corners inspired by a page marker.","عربي":"Arabic","English":"English"
  }));
  Object.entries(window.EL3RAB_TRANSLATIONS_EN || {}).forEach(([arabic, english]) => translations.set(arabic, english));

  function language() { return localStorage.getItem(key) === "en" ? "en" : "ar"; }
  function hasArabic(value) { return /[\u0600-\u06FF]/.test(value); }
  function translate(value, lang) {
    if (lang !== "en") return value;
    if (translations.has(value)) return translations.get(value);
    const publicEnglish = window.RAF_PUBLIC_TRANSLATE?.lookup?.(value);
    if (publicEnglish) return publicEnglish;
    if (!hasArabic(value)) return value;
    let output = value;
    fragments.forEach(([arabic, english]) => {
      let offset = 0, next = "", match;
      const pattern = new RegExp(arabic.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g");
      while ((match = pattern.exec(output))) {
        const before = output[match.index - 1] || "", after = output[match.index + arabic.length] || "";
        if (/[\u0600-\u06FF]/.test(before) || /[\u0600-\u06FF]/.test(after)) continue;
        next += output.slice(offset, match.index) + english;
        offset = match.index + arabic.length;
      }
      if (offset) output = next + output.slice(offset);
    });
    return output;
  }
  function preserveUserContent(node) {
    const parent = node.parentElement;
    if (!parent) return false;
    return Boolean(parent.closest("script,style,noscript,textarea,[data-i18n-ignore],#brandName,#heroName,#footerBrandName,#footerCopyrightBrand,#adminBrandTitle,.daily-quote blockquote,.book-author,.book-detail-author,.edition-title,.author-card strong,.team-card h3,.team-card strong,.team-member h3,.team-member strong,.trade-listing h3,.review-text,.user-review,.gift-card-design .recipient-name"));
  }
  function apply() {
    const lang = language();
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "en" ? "ltr" : "rtl";
    if (document.title !== lastTitleOutput) titleSource = document.title;
    const titleOutput = translate(titleSource, lang);
    if (document.title !== titleOutput) { lastTitleOutput = titleOutput; document.title = titleOutput; }
    if (document.body) document.body.dataset.uiLanguage = lang;
    applyToggleStyle();
    const textWalker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = textWalker.nextNode())) {
      if (!node.nodeValue.trim() || preserveUserContent(node)) continue;
      // Keep a stable source between switches, but accept fresh text from app renders.
      // The previous version cached the first string forever: subsequent stock/order
      // status updates were overwritten with stale translations on the next apply().
      const current = node.nodeValue;
      let record = sourceText.get(node);
      if (!record || (current !== record.source && current !== record.rendered)) {
        record = { source: current, rendered: current };
        sourceText.set(node, record);
      }
      const original = record.source;
      const trimmed = original.trim();
      const leading = original.slice(0, original.indexOf(trimmed));
      const trailing = original.slice(original.indexOf(trimmed) + trimmed.length);
      const output = leading + translate(trimmed, lang) + trailing;
      record.rendered = output;
      if (node.nodeValue !== output) node.nodeValue = output;
    }
    document.querySelectorAll("[placeholder],[title],[aria-label]").forEach(element => {
      let originals = sourceAttrs.get(element);
      if (!originals) { originals = new Map(); sourceAttrs.set(element, originals); }
      for (const attr of ["placeholder", "title", "aria-label"]) {
        if (!element.hasAttribute(attr)) continue;
        const current = element.getAttribute(attr);
        let record = originals.get(attr);
        if (!record || (current !== record.source && current !== record.rendered)) {
          record = { source: current, rendered: current };
          originals.set(attr, record);
        }
        const output = translate(record.source, lang);
        record.rendered = output;
        if (current !== output) element.setAttribute(attr, output);
      }
    });
    document.querySelectorAll("#siteLanguageToggle,#adminLanguageToggle").forEach(button => {
      const label=lang === "en" ? "EN · AR" : "عربي · EN";if(button.textContent!==label)button.textContent=label;
      const aria=lang === "en" ? "Switch site language to Arabic" : "تغيير لغة الموقع إلى الإنجليزية";if(button.getAttribute("aria-label")!==aria)button.setAttribute("aria-label",aria);
      const title=lang === "en" ? "Switch to Arabic" : "التبديل إلى الإنجليزية";if(button.getAttribute("title")!==title)button.setAttribute("title",title);
      button.setAttribute("aria-pressed", lang === "en" ? "true" : "false");
    });
    if(window.__rafLastDispatchedLanguage!==lang){window.__rafLastDispatchedLanguage=lang;document.dispatchEvent(new CustomEvent("el3rab-language-change", { detail: { language: lang } }));}
  }
  function applyToggleStyle() {
    const style = localStorage.getItem(styleKey) === "bookmark" ? "bookmark" : "glass";
    if (document.body) document.body.dataset.languageToggleStyle = style;
    document.querySelectorAll('input[name="languageToggleStyle"]').forEach(input => { input.checked = input.value === style; });
  }
  function setLanguage(lang) { localStorage.setItem(key, lang === "en" ? "en" : "ar"); apply(); }
  document.addEventListener("click", event => {
    if (event.target.closest("#siteLanguageToggle,#adminLanguageToggle")) setLanguage(language() === "en" ? "ar" : "en");
  });
  document.addEventListener("change", event => {
    const choice = event.target.closest('input[name="languageToggleStyle"]');
    if (!choice) return;
    localStorage.setItem(styleKey, choice.value === "bookmark" ? "bookmark" : "glass");
    applyToggleStyle();
    window.dispatchEvent(new CustomEvent("el3rab-language-toggle-style-change", { detail: { style: choice.value } }));
  });
  window.addEventListener("storage", event => { if (event.key === key) apply(); if (event.key === styleKey) applyToggleStyle(); });
  window.addEventListener("raf:public-translation-ready", () => { if(language()==="en")queueApply(); });
  let queued = false;
  const queueApply = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; apply(); });
  };
  if (document.body) new MutationObserver(queueApply).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "title", "aria-label"] });
  const titleElement = document.querySelector("title");
  if (titleElement) new MutationObserver(queueApply).observe(titleElement, { subtree: true, childList: true, characterData: true });
  window.EL3RAB_I18N = { language, translate: value => translate(String(value), language()), apply, setLanguage, applyToggleStyle };
  apply();
})();
