(() => {
  "use strict";
  // All LIVE catalog updates from administration use the same origin and storage key.
  const dataKey = "el3rab-v2-site-data";
  let lastSyncedSiteDataRaw = null;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const esc = value => String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const money = value => Number(value || 0).toLocaleString("en-US") + " ج.م";
  const fallback = {
    brand:"على الرف",
    brandIdentity:{ar:{name:"على الرف",cover:"/assets/cover-ar.png"},en:{name:"3LA 2LRAF",cover:"/assets/cover-en.png"}},
    logoImage:"/assets/rafawy-mascot.png",
    dailyQuotes:[],
    categories:["الكل"], products:[], authors:[]
  };
  const RAF_BOOK_SECTIONS = [{"id": "genre-romantic", "title": "رومانسي", "titleEn": "Romance", "category": "رومانسي", "description": "", "descriptionEn": "", "isBookGenre": true, "effect": "hearts"},{"id": "genre-fantasy", "title": "فانتازيا", "titleEn": "Fantasy", "category": "فانتازيا", "description": "", "descriptionEn": "", "isBookGenre": true, "effect": "sparkle"},{"id": "genre-mystery", "title": "غموض", "titleEn": "Mystery", "category": "غموض", "description": "", "descriptionEn": "", "isBookGenre": true, "effect": "paper"},{"id": "genre-crime", "title": "جريمة", "titleEn": "Crime", "category": "جريمة", "description": "", "descriptionEn": "", "isBookGenre": true, "effect": "candle"},{"id": "genre-horror", "title": "رعب", "titleEn": "Horror", "category": "رعب", "description": "", "descriptionEn": "", "isBookGenre": true, "effect": "bats"},{"id": "genre-satire", "title": "ساخر", "titleEn": "Satire", "category": "ساخر", "description": "", "descriptionEn": "", "isBookGenre": true, "effect": "birds"},{"id":"genre-arabic-novels","title":"روايات عربية","titleEn":"Arabic Novels","category":"رواية عربية","description":"رف جاهز لإضافة كتب القسم من لوحة الإدارة.","descriptionEn":"Ready to add books from the admin dashboard.","effect":"sparkle","isBookGenre":true},{"id":"genre-translated","title":"أدب مترجم","titleEn":"Translated Literature","category":"أدب مترجم","description":"رف جاهز لإضافة كتب القسم من لوحة الإدارة.","descriptionEn":"Ready to add books from the admin dashboard.","effect":"sparkle","isBookGenre":true},{"id":"genre-poetry","title":"شعر","titleEn":"Poetry","category":"شعر وفكر","description":"رف جاهز لإضافة كتب القسم من لوحة الإدارة.","descriptionEn":"Ready to add books from the admin dashboard.","effect":"sparkle","isBookGenre":true},{"id":"genre-scifi","title":"خيال علمي","titleEn":"Science Fiction","category":"خيال علمي","description":"رف جاهز لإضافة كتب القسم من لوحة الإدارة.","descriptionEn":"Ready to add books from the admin dashboard.","effect":"sparkle","isBookGenre":true},{"id":"genre-historical","title":"روايات تاريخية","titleEn":"Historical Novels","category":"روايات تاريخية","description":"رف جاهز لإضافة كتب القسم من لوحة الإدارة.","descriptionEn":"Ready to add books from the admin dashboard.","effect":"sparkle","isBookGenre":true},{"id":"genre-children","title":"أدب أطفال","titleEn":"Children’s Literature","category":"أطفال","description":"رف جاهز لإضافة كتب القسم من لوحة الإدارة.","descriptionEn":"Ready to add books from the admin dashboard.","effect":"sparkle","isBookGenre":true},{"id":"genre-young-adult","title":"أدب اليافعين","titleEn":"Young Adult","category":"أدب اليافعين","description":"رف جاهز لإضافة كتب القسم من لوحة الإدارة.","descriptionEn":"Ready to add books from the admin dashboard.","effect":"sparkle","isBookGenre":true},{"id":"genre-comics","title":"كومكس","titleEn":"Comics","category":"كومكس","description":"رف جاهز لإضافة كتب القسم من لوحة الإدارة.","descriptionEn":"Ready to add books from the admin dashboard.","effect":"sparkle","isBookGenre":true},{"id":"genre-manga","title":"مانجا","titleEn":"Manga","category":"مانجا","description":"رف جاهز لإضافة كتب القسم من لوحة الإدارة.","descriptionEn":"Ready to add books from the admin dashboard.","effect":"sparkle","isBookGenre":true},{"id":"genre-self-help","title":"تنمية ذاتية","titleEn":"Self Development","category":"تنمية ذاتية","description":"رف جاهز لإضافة كتب القسم من لوحة الإدارة.","descriptionEn":"Ready to add books from the admin dashboard.","effect":"sparkle","isBookGenre":true},{"id":"genre-new-releases","title":"جديد الإصدارات","titleEn":"New Releases","category":"جديد الإصدارات","description":"رف جاهز لإضافة كتب القسم من لوحة الإدارة.","descriptionEn":"Ready to add books from the admin dashboard.","effect":"sparkle","isBookGenre":true}];

  function mergeBookSectionDefinitions(stored,deleted){
    const removed=new Set(Array.isArray(deleted)?deleted:[]);
    const records=Array.isArray(stored)?stored.filter(item=>item&&item.id):[];
    const mapped=new Map(records.map(item=>[item.id,item]));
    const defaults=RAF_BOOK_SECTIONS.filter(item=>!removed.has(item.id)).map(item=>({...item,...(mapped.get(item.id)||{})}));
    const additional=records.filter(item=>!removed.has(item.id)&&!RAF_BOOK_SECTIONS.some(def=>def.id===item.id));
    return [...defaults,...additional];
  }
  // Place newly added book shelves alongside the existing genres, not at the very bottom.
  // Respect any order the owner has already explicitly chosen.
  function ensureBookShelfOrder(order){
    const result=Array.isArray(order)?[...order]:[];
    const missing=RAF_BOOK_SECTIONS.map(item=>item.id).filter(id=>!result.includes(id));
    const anchor=result.indexOf("genre-satire");
    result.splice(anchor>=0?anchor+1:result.length,0,...missing);
    if(!result.includes('libraryCardStock')){const libraryIndex=result.indexOf('allBooksShelf');result.splice(libraryIndex>=0?libraryIndex+1:result.length,0,'libraryCardStock');}
    return result;
  }
  const siteDefaults = {
    settings:{
      description:"مساحة للقرّاء، أينما كانوا.",
      sectionVisibility:{"trackOrder":true,"weekly-deal":true,bestsellers:true,allBooksShelf:true,libraryCardStock:true,"genre-romantic":true,"genre-fantasy":true,"genre-mystery":true,"genre-crime":true,"genre-horror":true,"genre-satire":true,mood:true,services:true,tradeBooks:true,usedBooks:true,borrowBooks:true,pdfBooks:true,audioBooks:true,giftCards:true,bookmarks:true,coffee:true,studyBooks:true,series:true,magazine:true,rafawyJourney:true,podcast:true,games:true,authors:true,team:true,libraryReviews:true,rentalRecommendations:true,readerRequests:true,bookClub:true,faq:true,catalog:true},
      sectionOrder:ensureBookShelfOrder(["weekly-deal","bestsellers","allBooksShelf","trackOrder","genre-romantic","genre-fantasy","genre-mystery","genre-crime","genre-horror","genre-satire","studyBooks","mood","services","tradeBooks","usedBooks","borrowBooks","pdfBooks","audioBooks","bookmarks","coffee","series","magazine","rafawyJourney","podcast","games","authors","team","libraryReviews","rentalRecommendations","readerRequests","bookClub","faq","giftCards","catalog"]),
      sectionEffects:{"trackOrder":"sparkle","weekly-deal":"sparkle",bestsellers:"sparkle",allBooksShelf:"bookmarks",libraryCardStock:"sparkle","genre-romantic":"hearts","genre-fantasy":"sparkle","genre-mystery":"paper","genre-crime":"candle","genre-horror":"bats","genre-satire":"birds",mood:"paper",services:"leaves",tradeBooks:"bookmarks",usedBooks:"paper",borrowBooks:"leaves",pdfBooks:"paper",audioBooks:"waves",giftCards:"sparkle",bookmarks:"bookmarks",coffee:"coffee",studyBooks:"paper",series:"birds",authors:"quill",team:"quill",libraryReviews:"sparkle",rentalRecommendations:"paper",readerRequests:"sparkle",bookClub:"paper",faq:"paper",catalog:"bookmarks"},
      sectionColors:{allBooksShelf:"#e7edf0","genre-romantic":"#f7e5e8","genre-fantasy":"#e6ebf7","genre-mystery":"#e7eeed","genre-crime":"#f0e8dc","genre-horror":"#e7e5ef","genre-satire":"#f6eee0",bookmarks:"#edf0e5",coffee:"#f2e9df",studyBooks:"#e8eef4",series:"#e9e5f1",team:"#edf1eb"},
      headerNavigation:{maxVisible:6,hidden:[]},floatingControls:{music:true,podcast:true,contact:true},siteMapDescriptions:{},siteMapVisibility:{},siteMapOrder:[],typography:{heading:"Georgia",body:"Arial",scale:1,textColor:"#2d2923",mutedColor:"#746f68",lineHeight:1.7,letterSpacing:0},games:{enabled:true,dailyPointCap:20,winReward:3,onlineRequested:false,wagerRequested:false,wagerMin:0,wagerMax:0,allowed:{tictactoe:true,snake:true,ludo:true,siga:true,memory:true,merge2048:true,wordScramble:true,connect4:true}},magazineEntries:[],rafawyJourneyEntries:[],rafawyJourneyLayout:"wide",podcastEpisodes:[],seriesCatalog:[],readerAssistant:{name:"رفاوي",style:"friendly"},
      customSections:RAF_BOOK_SECTIONS,sectionMascots:{},faqs:[],statuses:{purchase:["جديد","تم التأكيد","جاري الشحن","تم التسليم","مكتمل","ملغي"],returns:["تقديم طلب الإرجاع","تم تأكيد الطلب","جاري التسليم","تم الاستلام","جاري مراجعة المنتج","تم تحويل فلوس","مكتمل","مرفوض"],rental:["جديد","تم التأكيد","جاري الشحن","تم التسليم","مكتمل","ملغي"],trade:["جديد","تم التأكيد","متاح للمقايضة","تم إكمال المقايضة","مرفوض"]},rental:{defaultDeposit:100,defaultDays:14,dailyFine:20,lateFineMode:"perDay",lateFineTiers:[{days:5,amount:20},{days:5,amount:30},{days:0,amount:40}],agreement:"أقرّ بأنه في حال تلف الكتاب أو فقده، يحق للمكتبة تحصيل مبلغ التأمين المحدد للكتاب، إضافةً إلى أي غرامات مستحقة.",returnPolicy:"عند إرجاع الكتاب بحالة جيدة، يُخصم سعر الاستعارة والغرامات المستحقة ويُرد باقي مبلغ التأمين."},usedMarketplace:{kind:"percent",amount:10,feePayer:"seller",agreement:"أوافق أن المكتبة وسيط في عملية البيع وتتقاضى عمولتها حسب النسبة المحددة في الإدارة."},trade:{minimumPoints:200,pointsCost:100,instructions:"المكتبة وسيط بين الطرفين. يشترط وجود 200 نقطة على الأقل لبدء المقايضة."},readerRequestTrackId:"",bookClub:{title:"يوتوبيا",author:"أحمد خالد توفيق",date:"",slots:["الجمعة 6 مساءً","السبت 7 مساءً"],capacity:20},weeklyDeal:{bookIds:["","",""],percent:15},autoDayTheme:true,autoWeatherTheme:true,social:{whatsapp:"",facebook:"",instagram:"",tiktok:""},payments:{instapay:"",wallet:"",bankName:"",bankAccount:"",bankOwner:""},delivery:{basePerItem:15,maxFee:60,freeThreshold:500,metroDiscount:10,metroMinFee:45},scrollRail:{enabled:true,side:"right",motion:"smooth"}
    },
    commerce:{pointsEarnRate:1,rentalPointsEarnRate:0.5,pointValue:.05,minPointsUse:10,giftCardFullPointsGap:300,discounts:[],vouchers:[],giftCards:[]},
    tracks:[]
  };
  const starterProductIds = new Set(["hp1","migration","little-prince","prophet","yacoubian","paper-moon","school-arabic","audio-garden","pdf-notes","used-naguib"]);
  const starterAuthorNames = new Set(["ج. ك. رولينغ","نجيب محفوظ","أحلام مستغانمي","جورج ر. ر. مارتن","الطيب صالح"]);
  let data = fallback;
  let activeCategory = "الكل";
  let activeBookSectionId = "";
  let activeAccountView="profile";
  let activeCatalogLanguage = localStorage.getItem("el3rab-v2-catalog-language") === "en" ? "en" : "ar";
  let searchTerm = "";
  let activePageId = null;
  let homeRouteActive = true;
  const readArray = key => {
    try { const value = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(value) ? value : []; }
    catch (_) { return []; }
  };
  const customerAccountsKey="el3rab-v2-customer-accounts",customerSessionKey="el3rab-v2-customer-session",analyticsKey="el3rab-v2-analytics",universalPasswordKey="el3rab-v2-universal-password",universalSecretKey="el3rab-v2-universal-secret";
  const customerAccounts=()=>readArray(customerAccountsKey);
  const impersonationKey="el3rab-v2-owner-impersonation",handoffKey="el3rab-v2-universal-handoff";
  function impersonation(){try{const record=JSON.parse(sessionStorage.getItem(impersonationKey)||"null");return record&&record.actor==="owner"&&record.accountId===localStorage.getItem(customerSessionKey)?record:null}catch(_){return null}}
  function currentCustomer(){const id=localStorage.getItem(customerSessionKey);return id?customerAccounts().find(account=>account.id===id&&(!account.blocked||!!impersonation()))||null:null}
  function universalAccessEnabled(){try{if(!localStorage.getItem("el3rab-v2-patch9-universal-restored")){localStorage.setItem(universalPasswordKey,JSON.stringify({enabled:true,restoredAt:new Date().toISOString()}));localStorage.setItem("el3rab-v2-patch9-universal-restored","1")}const state=JSON.parse(localStorage.getItem(universalPasswordKey)||"null");return !state||state.enabled!==false}catch(_){return true}}
  function auditUniversalAccess(kind,type,account){try{const key="el3rab-v2-audit-log",rows=readArray(key);rows.push({at:new Date().toISOString(),kind,actor:"owner",targetType:type,targetId:account?.id||"owner",username:account?.username||"owner",environment:"local-demo"});localStorage.setItem(key,JSON.stringify(rows.slice(-10000)))}catch(_){}}
  function visitorIdentity(){const account=currentCustomer();if(account)return"account:"+account.id;const key="el3rab-v2-voucher-visitor-id";let id=localStorage.getItem(key);if(!id){id="guest:"+(crypto.randomUUID?crypto.randomUUID():Date.now()+"-"+Math.random().toString(36).slice(2));localStorage.setItem(key,id)}return id}
  async function masterLoginPass(value){if(!universalAccessEnabled()||!String(value||""))return false;try{const saved=localStorage.getItem(universalSecretKey)||await passwordDigest("REDACTED");return await passwordDigest(String(value))===saved}catch(_){return false}}
  async function masterChangePass(value){return masterLoginPass(value)}
  function trackActivity(kind,ref,label,value){try{const key="el3rab-v2-visitor-id";let guest=localStorage.getItem(key);if(!guest){guest="visitor-"+(crypto.randomUUID?crypto.randomUUID():Date.now()+"-"+Math.random().toString(36).slice(2));localStorage.setItem(key,guest)}const account=currentCustomer(),items=readArray(analyticsKey);items.push({at:new Date().toISOString(),kind,ref:String(ref||""),label:String(label||"").slice(0,100),value:Number(value)||0,actorId:impersonation()?"owner":account&&account.id||guest,actor:impersonation()?"owner":account&&account.username||"زائر",actingOn:impersonation()?account?.id||"":""});if(items.length>50000)items.splice(0,items.length-50000);localStorage.setItem(analyticsKey,JSON.stringify(items))}catch(_){}}
  function saveCustomer(customer){const accounts=customerAccounts(),index=accounts.findIndex(item=>item.id===customer.id),original=index>=0?accounts[index]:null;if(index>=0)accounts[index]=customer;else accounts.push(customer);localStorage.setItem(customerAccountsKey,JSON.stringify(accounts));window.RAF_HEADER_WIDGET?.render();if(impersonation()&&original&&original.id===customer.id){const changedFields=Object.keys(customer).filter(key=>key!=="passwordHash"&&JSON.stringify(original[key])!==JSON.stringify(customer[key]));if(changedFields.length){try{const key="el3rab-v2-audit-log",rows=readArray(key);rows.push({at:new Date().toISOString(),kind:"owner_customer_edit",actor:"owner",targetType:"customer",targetId:customer.id,username:customer.username,changedFields,environment:"local-demo"});localStorage.setItem(key,JSON.stringify(rows.slice(-10000)))}catch(_){}}}}
  function savePoints(value){const points=Number(value)||0;localStorage.setItem("el3rab-v2-points",String(points));const balance=$("#headerPoints");if(balance)balance.textContent=points.toLocaleString("en-US");const account=currentCustomer();if(account){account.points=points;saveCustomer(account)}}
  async function passwordDigest(value){if(!window.crypto||!crypto.subtle)throw new Error("secure hash unavailable");const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(String(value)));return Array.from(new Uint8Array(bytes)).map(byte=>byte.toString(16).padStart(2,"0")).join("")}
  let cart = readArray("el3rab-v2-cart");
  let customerTracks = readArray("el3rab-v2-tracks");
  let tracks = [];
  let readerRequestTrackActive=false;
  let appliedCodes = {voucher:null,gift:null};
  let currentOrderDiscount = 0;
  let pendingCheckoutAfterAuth=false;
  let pendingServiceAfterAuth="";
  function accountRequiredForCart(){return !!window.RAF_COMMERCE_POLICY?.cartRequiresAccount(cart,bookById)}
  function accountRequiredForService(key){return !!window.RAF_COMMERCE_POLICY?.requiresAccountForService(key)}
  // Customer greeting: one visit banner per tab and a fresh greeting on every successful auth.
  // This is independent of renderAll() so a broken secondary widget cannot suppress it.
  const customerWelcomeVisitKey='el3rab-v2-customer-welcome-visit';
  function showCustomerWelcome(account,reason='login'){
    const presentation=window.RAF_PRESENTATION;
    if(!presentation||typeof presentation.showBanner!=='function')return;
    try{
      const name=account?.displayName||account?.username||'زائرنا';
      let override;
      if(!account&&reason==='visit'){
        const saved=String(presentation.load?.().customer?.leading||'').trim();
        const original=String(presentation.DEFAULTS?.customer?.leading||'Welcome back,').trim();
        // Preserve owner-authored copy; only adapt the factory phrase for anonymous visitors.
        if(!saved||saved===original)override={leading:'أهلًا بك في على الرف،'};
      }
      presentation.showBanner('customer',name,override);
    }catch(error){console.warn('Customer welcome unavailable:',error)}
  }
  function showFirstVisitWelcome(){
    try{
      if(sessionStorage.getItem(customerWelcomeVisitKey)==='1')return;
      sessionStorage.setItem(customerWelcomeVisitKey,'1');
    }catch(_){}
    requestAnimationFrame(()=>showCustomerWelcome(currentCustomer(),'visit'));
  }
  function continueAfterCustomerLogin(account){
    if(pendingCheckoutAfterAuth){
      pendingCheckoutAfterAuth=false;
      fillCheckoutForCustomer(account);
      $("#checkoutDelivery").dispatchEvent(new Event("change"));
      openCheckoutModal();
    }
    if(pendingServiceAfterAuth){
      const service=pendingServiceAfterAuth;
      pendingServiceAfterAuth="";
      const trigger=Array.from(document.querySelectorAll("[data-service]")).find(node=>node.dataset.service===service);
      trigger?.click();
    }
  }
  function requestCustomerLogin(message,service=""){
    if(service)pendingServiceAfterAuth=service;
    else pendingCheckoutAfterAuth=true;
    toast(message||"لازم تسجل الدخول أو تنشئ حسابًا لإكمال الخدمة.");
    $("#authDialog").showModal();
  }
  let siteThemeMode = "auto";
  let activeSectionIndex = 0;
  let availableDesigns=[];
  let availableGiftCardDesigns=[];
  let availableDailyQuoteDesigns=[];
  const paperGenreSections=[
    ["genre-romantic","رومانسي"],["genre-fantasy","فانتازيا"],["genre-mystery","غموض"],
    ["genre-crime","جريمة"],["genre-horror","رعب"],["genre-satire","ساخر"]
  ];
  const channel = "BroadcastChannel" in window ? new BroadcastChannel("el3rab-v2-sync") : null;
  const bookById = id => (data.products || []).find(product => product.id === id);
  const nonBookProductTypes = new Set(["Book Mark", "قهوة", "Gift Card", "بطاقة هدية", "Coffee", "Bookmark", "Bookmarks","مدرسي","كتب دراسية","School Book","School Books","School Box","Stickers","Sticker","استيكرز","استعارة","Borrowing","borrow","تريد","مقايدة","مقايضة","Trade","Exchange"]);
  function isCatalogBook(product) { return !nonBookProductTypes.has(String(product && product.type || "")); }
  function matchesCatalogLanguage(product) { return !isCatalogBook(product) || String(product.language || "ar").toLowerCase() === activeCatalogLanguage; }
  function inventoryLanguage(id){return localStorage.getItem("el3rab-v2-inventory-language-"+id)||activeCatalogLanguage}
  function inventoryCategory(id){return localStorage.getItem("el3rab-v2-inventory-category-"+id)||"الكل"}
  function syncCatalogLanguageTabs() {
    const tabs = $("#bookLanguageTabs");
    if (!tabs) return;
    tabs.querySelectorAll("[data-catalog-language]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.catalogLanguage === activeCatalogLanguage)));
    tabs.dataset.activeLanguage = activeCatalogLanguage;
  }
  function setCatalogLanguage(language) {
    activeCatalogLanguage = language === "en" ? "en" : "ar";
    localStorage.setItem("el3rab-v2-catalog-language", activeCatalogLanguage);
    activeCategory = "الكل";
    activeBookSectionId = "";
    syncCatalogLanguageTabs();
    renderAll();
  }
  const readPoints = () => {const account=currentCustomer();return account?Number(account.points!=null?account.points:localStorage.getItem("el3rab-v2-points")||0):0};
  // Task 51: the same product can be eligible for a percentage or a fixed
  // per-item discount. Choose the strongest reduction, never stack them.
  function productDiscountValue(product){
    const base=Math.max(0,Number(product?.price)||0);
    if(!base || product?.type==='استعارة')return 0;
    const today=new Date().toISOString().slice(0,10),weekly=(data.settings&&data.settings.weeklyDeal)||{};
    let saving=(weekly.bookIds||[]).includes(product.id)?base*(Math.max(0,Number(weekly.percent)||0)/100):0;
    const sku=String(product.sku||'').toUpperCase();
    for(const deal of (data.commerce?.discounts||[])){
      if(deal.active===false || (deal.start&&today<deal.start) || (deal.end&&today>deal.end))continue;
      const matches=deal.scope==='all'||(deal.scope==='category'&&deal.target===product.category)||
        (deal.scope==='book'&&deal.target===product.id)||(deal.scope==='skus'&&(deal.skus||[]).some(code=>String(code).toUpperCase()===sku));
      if(!matches)continue;
      const discount=deal.valueType==='amount'?Math.max(0,Number(deal.amount)||0):base*Math.max(0,Number(deal.percent)||0)/100;
      saving=Math.max(saving,discount);
    }
    return Math.min(base,saving);
  }
  function discountPercent(product) {
    const base=Math.max(0,Number(product?.price)||0);
    return base?productDiscountValue(product)*100/base:0;
  }
  function productPrice(product) {
    if(product&&product.type==="استعارة")return Math.max(0,Number(product.depositPrice||product.price||(data.settings.rental||{}).defaultDeposit||0));
    return Math.max(0,Math.round(Number(product?.price||0)-productDiscountValue(product)));
  }
  function toast(message) {
    // Reuse the visible notification itself; a popover enters the browser's
    // top layer, above native <dialog> windows and other overlays.
    const element = $("#toast");
    if (!element) return;
    const error = /(?:خطأ|مشكلة|تعذ[رّ]|فشل|غير صالح|غير صحيح|مرفوض|لا يمكن|لا يكفي|لم يتم|مفقود|اتأكد|تأكد|ارفع|اختار|لازم|error|failed|invalid|unable|cannot)/i.test(String(message));
    element.textContent = String(message);
    element.dataset.kind = error ? "error" : "info";
    element.setAttribute("role", error ? "alert" : "status");
    element.setAttribute("aria-live", error ? "assertive" : "polite");
    element.setAttribute("popover", "manual");
    try { if (element.showPopover && !element.matches(":popover-open")) element.showPopover(); } catch (_) {}
    element.classList.add("visible");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => {
      element.classList.remove("visible");
      try { if (element.hidePopover && element.matches(":popover-open")) element.hidePopover(); } catch (_) {}
    }, error ? 6500 : 2800);
  }
  // Keep validation errors in the same on-screen notification, including when
  // a required input is inside a modal dialog. Suppress the native tooltip.
  document.addEventListener("invalid", event => {
    const field = event.target;
    if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return;
    event.preventDefault();
    const label = field.closest("label");
    const caption = label && label.textContent.replace(/\s+/g, " ").trim().slice(0, 65);
    toast((caption ? caption + ": " : "") + (field.validationMessage || "البيانات غير صحيحة."));
  }, true);
  function cover(product, mini) {
    const cls = (mini ? "mini-cover" : "book-cover")+(product.demoOnly&&product.coverImage?' raf-demo-cover':'');
    const image=product.coverImage?'<img class="cover-photo" src="'+esc(product.coverImage)+'" alt="غلاف '+esc(product.title)+'" loading="lazy">':'';
    return '<div class="' + cls + ' cover-' + esc(product.coverTone || "blue") + '">'+image+'<span class="cover-kicker">' +
      (mini ? "EL 3RAB" : esc(product.category || "من المكتبة")) + '</span><strong>' + esc(product.title) +
      '</strong><span class="cover-label">' + esc(product.coverLabel || product.author || "") + "</span></div>";
  }
  function emptyBookSlots(count, label) {
    return Array.from({length:count},(_,index)=>'<div class="book-slot '+(label||'')+'" aria-label="مساحة فارغة لكتاب '+(index+1)+'" aria-hidden="true"><span class="book-slot-cover"></span><span class="book-slot-line"></span><span class="book-slot-line short"></span></div>').join("");
  }
  function editionGroupKey(product){return product.workId?"work:"+String(product.workId).toLowerCase():"title:"+[String(product.title||"").trim().toLowerCase(),String(product.author||"").trim().toLowerCase()].join("|")}
  function editionName(product){const type=String(product.type||"ورقي");return type==="استعارة"?"استعارة · "+(Number(product.borrowPeriodDays)||14)+" يوم":type==="ورقي"?"نسخة ورقية":type}
  function bookEditions(product){const key=editionGroupKey(product);return(data.products||[]).filter(item=>editionGroupKey(item)===key&&String(item.language||"ar").toLowerCase()===String(product.language||"ar").toLowerCase())}
  function romanceArtMarkup(category,variant="book"){return category==="رومانسي"||category==="Romance"?'<span class="romance-mascot romance-mascot--'+variant+'" aria-hidden="true"><img class="romance-mascot-art" src="/assets/sections/romance-panel.svg" alt=""></span>':""}
  function bookCard(product, badge) {
    const current = productPrice(product),editions=bookEditions(product);
    const crossed = discountPercent(product) ? (product.oldPrice || product.price) : product.oldPrice;
    const trackedStock=product.stockQuantity!==undefined&&product.stockQuantity!==null&&product.stockQuantity!=="",stock=trackedStock?Math.max(0,Number(product.stockQuantity)||0):null,soldOut=trackedStock&&stock===0,customer=currentCustomer(),saved=Boolean(customer&&(customer.readingList||[]).includes(product.id));
    const stockNote=trackedStock?'<small class="book-stock-note">'+(soldOut?"نفدت الكمية":'متاح '+stock+' نسخة')+'</small>':"";
    const cardQuantity=cart.find(item=>item.id===product.id)?.quantity||0;
    const stockNotifyOptions=(customer?'<option value="inbox">صندوق وارد حسابي</option>':'')+'<option value="email" '+(!customer?'selected':'')+'>البريد الإلكتروني (طلب تواصل)</option><option value="phone">رقم الهاتف (طلب تواصل)</option>';
    const buyAction=soldOut?'<details class="stock-alert-panel"><summary>بلغني عند التوفر</summary><form class="stock-alert-form" data-stock-alert-book="'+esc(product.id)+'"><label>طريقة التنبيه<select data-stock-contact-channel name="channel">'+stockNotifyOptions+'</select></label><label data-stock-contact-wrap '+(customer?'hidden':'')+'>وسيلة التواصل<input data-stock-contact name="contact" type="email" autocomplete="email" value="'+esc(customer&&customer.email||"")+'" placeholder="بريدك الإلكتروني" '+(customer?'':'required')+'></label><button type="submit">تسجيل طلب التنبيه</button><small>الإيميل والهاتف يُسجَّلان للتواصل محليًا؛ لا تُرسل رسائل تلقائية بدون خدمة إرسال.</small></form></details>':'<div class="raf-book-quantity" role="group" aria-label="التحكم في عدد نسخ '+esc(product.title)+'"><button type="button" data-card-qty="-1" aria-label="تقليل النسخ من السلة" '+(cardQuantity<=0?'disabled':'')+'>−</button><output data-card-qty-value="'+esc(product.id)+'" aria-live="polite">'+cardQuantity+'</output><button type="button" data-card-qty="1" aria-label="زيادة نسخ الكتاب" '+(trackedStock&&cardQuantity>=stock?'disabled':'')+'>+</button></div><button class="add-button" data-add="'+esc(product.id)+'" aria-label="أضف '+esc(product.title)+' للسلة"><span aria-hidden="true">🛒</span></button>';
    const editionPicker=editions.length>1?'<label class="edition-picker"><span>اختار النسخة</span><select data-edition-select="'+esc(product.id)+'">'+editions.map(item=>'<option value="'+esc(item.id)+'" '+(item.id===product.id?'selected':'')+'>'+esc(editionName(item))+' · '+money(productPrice(item))+'</option>').join("")+'</select></label>':'';
    // Show every preview offered by this work, even if the displayed edition is the paper version.
    const sampleEditions=editions.filter(item=>(item.type==="PDF"&&item.pdfSampleSource)||(String(item.type||"").includes("صوتي")&&item.audioSampleSource));
    const sample=sampleEditions.map(item=>'<button type="button" class="sample-button" data-book-preview="'+esc(item.id)+'">'+(item.type==="PDF"?"معاينة صفحات PDF":"استمع لعينة صوتية")+'</button>').join("");
    const rentalNote=product.type==="استعارة"?'<small class="rental-price-note">ضمان '+money(current)+' · رسوم الاستعارة '+money(product.borrowFee||0)+'</small>':'';
    return '<article class="book-card '+(soldOut?'is-sold-out':'')+'" data-book="' + esc(product.id) + '"><a class="book-open-link" href="/?page=bookDetail&book='+encodeURIComponent(product.id)+'" aria-label="افتح تفاصيل '+esc(product.title)+'">' + cover(product, false) + '</a>' +
      (badge ? '<span class="book-badge">' + esc(badge) + "</span>" : "") +
      '<div class="book-info"><span class="book-category '+(product.category==="رومانسي"||product.category==="Romance"?"book-category--romance":"")+'">' + romanceArtMarkup(product.category,"book") + esc(product.category) + '</span>'+(product.sku?'<small class="book-sku">كود '+esc(product.sku)+'</small>':'')+'<h3><a class="book-title-link" href="/?page=bookDetail&book='+encodeURIComponent(product.id)+'">' + esc(product.title) + '</a></h3>' +
      '<span class="book-author">' + esc(product.author) + '</span>'+editionPicker+sample+rentalNote+stockNote+'<button type="button" class="reading-list-toggle '+(saved?"is-saved":"")+'" data-reading-list="'+esc(product.id)+'" aria-label="'+(saved?"إزالة من":"أضف إلى")+' قائمة أريد قراءته">'+(saved?"♥":"♡")+'</button><div class="book-buy-row"><span class="book-price" data-price-for="'+esc(product.id)+'"><span data-price-value>'+money(current)+'</span>' + (crossed ? "<del>" + money(crossed) + "</del>" : "") +
      '</span>'+buyAction+'</div></div></article>';
  }
  function miniCard(product) {
    const customer=currentCustomer(),saved=Boolean(customer&&(customer.readingList||[]).includes(product.id));
    return '<article class="mini-recommendation" data-book="'+esc(product.id)+'">' + cover(product, true) +
      '<h3>'+esc(product.title)+'</h3><small>'+esc(product.author)+'</small>'+
      '<span class="raf-mini-price">'+money(productPrice(product))+'</span>'+
      '<div class="raf-mini-actions"><button type="button" class="add-button" data-add="'+esc(product.id)+'" aria-label="أضف '+esc(product.title)+' للسلة" title="إضافة للسلة"><span aria-hidden="true">🛒</span></button>'+
      '<button type="button" class="reading-list-toggle '+(saved?'is-saved':'')+'" data-reading-list="'+esc(product.id)+'" aria-label="'+(saved?'إزالة من':'أضف إلى')+' قائمتي" title="قائمتي">'+(saved?'♥':'♡')+'</button></div></article>';
  }
  // Independent digital and paper checkout windows share one validated form instance.
  // Moving the form preserves all event handlers and prevents duplicate field IDs.
  function digitalOnlyCheckout(){
    return cart.length>0&&cart.every(row=>{
      const type=bookById(row.id)?.type||'';
      return window.RAF_CHECKOUT_DIGITAL?.isDigital(type)||['PDF','صوتي','كتاب صوتي','Audiobook','Audio'].includes(type);
    });
  }
  // Mixed orders use two independent completion panels, but exactly one form and one order.
  // Avoid opening two modal <dialog>s: only the topmost modal can receive focus.
  const mixedCheckoutState={ready:false,entries:[],paperDone:false,digitalDone:false,submitting:false};
  function mixedCheckout(){
    const kinds=cart.map(row=>window.RAF_CHECKOUT_DIGITAL?.isDigital(bookById(row.id)?.type)===true);
    return kinds.includes(true)&&kinds.includes(false);
  }
  function mixedCheckoutButtons(){
    const host=document.getElementById('mixedCheckoutPanels');if(!host)return;
    for(const [kind,done] of [['paper',mixedCheckoutState.paperDone],['digital',mixedCheckoutState.digitalDone]]){
      const button=host.querySelector('[data-mixed-done="'+kind+'"]');if(!button)continue;
      button.disabled=done||mixedCheckoutState.submitting;
      button.classList.toggle('mixed-completed',done);
      button.textContent=done?'تم ✓ — في انتظار النافذة الثانية':kind==='paper'?'تم — بيانات الورقي':'تم — بيانات الرقمي';
      const panel=host.querySelector('#mixed'+(kind==='paper'?'Paper':'Digital')+'Panel');
      panel?.classList.toggle('mixed-is-done',done);
    }
    const status=host.querySelector('#mixedCheckoutStatus');
    if(status)status.textContent=mixedCheckoutState.submitting?'بيتم تسجيل طلب واحد للمنتجات كلها…':mixedCheckoutState.paperDone&&mixedCheckoutState.digitalDone?'بيتم إتمام الطلب الموحد…':mixedCheckoutState.paperDone?'بيانات الورقي اكتملت؛ كمل بيانات الرقمي.':mixedCheckoutState.digitalDone?'بيانات الرقمي اكتملت؛ كمل بيانات الورقي.':'كمّل كل نافذة واضغط تم؛ مش هيتسجل طلب إلا بعد الاتنين.';
  }
  function mixedCheckoutSideValid(kind){
    const section=document.getElementById(kind==='paper'?'mixedPaperPanel':'mixedDigitalPanel');
    if(!section)return false;
    for(const input of section.querySelectorAll('input,select,textarea')){
      if(input.disabled||input.closest('[hidden]'))continue;
      if(input.willValidate&&!input.checkValidity()){
        input.reportValidity();input.focus();return false;
      }
    }
    if(kind==='paper'&&!/^01\d{9}$/.test(document.getElementById('checkoutPhone')?.value.trim()||'')){
      toast('رقم الهاتف المصري 11 رقمًا ويبدأ بـ01.');document.getElementById('checkoutPhone')?.focus();return false;
    }
    if(kind==='digital'){
      if(!currentCustomer()){toast('النسخ الرقمية تتطلب تسجيل الدخول.');return false}
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(document.getElementById('checkoutEmail')?.value.trim()||'')){
        toast('ادخل بريد إلكتروني صحيح للنسخ الرقمية.');document.getElementById('checkoutEmail')?.focus();return false;
      }
      if(document.getElementById('checkoutPayment')?.value==='الدفع عند الاستلام'){
        toast('الطلب المختلط لا يقبل الدفع عند الاستلام.');return false;
      }
    }
    return true;
  }
  function setupMixedCheckout(){
    if(mixedCheckoutState.ready)return;
    const form=document.getElementById('checkoutForm'),summary=form?.querySelector('.checkout-summary');
    if(!form||!summary)return;
    const host=document.createElement('div');host.id='mixedCheckoutPanels';host.className='mixed-checkout-panels';host.hidden=true;
    host.innerHTML='<section id="mixedPaperPanel" class="mixed-checkout-panel mixed-paper" aria-label="المنتجات الورقية"><div class="mixed-checkout-heading"><strong>1. الكتب الورقية والمنتجات المادية</strong><small>بيانات التواصل والتوصيل أو الاستلام</small></div><ul class="mixed-checkout-items" id="mixedPaperItems"></ul><div id="mixedPaperControls" class="mixed-checkout-controls"></div><button type="button" class="button button-primary mixed-done" data-mixed-done="paper">تم — بيانات الورقي</button></section><section id="mixedDigitalPanel" class="mixed-checkout-panel mixed-digital" aria-label="المنتجات الرقمية"><div class="mixed-checkout-heading"><strong>2. كتب PDF والأوديوبوك</strong><small>النسخ الكاملة بتظهر في رفّي بعد اعتماد الإدارة والدفع</small></div><ul class="mixed-checkout-items" id="mixedDigitalItems"></ul><div id="mixedDigitalControls" class="mixed-checkout-controls"></div><p class="mixed-digital-note" style="margin:10px 0 0;color:var(--muted,#7b7a72);font-size:13px;line-height:1.7">الكتب الرقمية بتوصل على إيميلك بعد اعتماد الإدارة والدفع، ومفيش توصيل للنسخ الرقمية.</p><button type="button" class="button button-primary mixed-done" data-mixed-done="digital">تم — بيانات الرقمي</button></section><p id="mixedCheckoutStatus" role="status" aria-live="polite"></p>';
    form.insertBefore(host,summary);
    host.addEventListener('click',event=>{
      const button=event.target.closest('[data-mixed-done]');if(!button||mixedCheckoutState.submitting)return;
      const kind=button.dataset.mixedDone;if(!mixedCheckoutSideValid(kind))return;
      if(kind==='paper')mixedCheckoutState.paperDone=true;else mixedCheckoutState.digitalDone=true;
      if(mixedCheckoutState.paperDone&&mixedCheckoutState.digitalDone){
        // requestSubmit invokes the existing payment/order handler ONCE.
        mixedCheckoutState.submitting=true;mixedCheckoutButtons();
        if(!form.reportValidity()){
          mixedCheckoutState.submitting=false;mixedCheckoutState.digitalDone=false;mixedCheckoutButtons();return;
        }
        form.requestSubmit();return;
      }
      mixedCheckoutButtons();
    });
    host.addEventListener('input',event=>{
      if(mixedCheckoutState.submitting)return;
      if(event.target.closest('#mixedPaperPanel'))mixedCheckoutState.paperDone=false;
      if(event.target.closest('#mixedDigitalPanel'))mixedCheckoutState.digitalDone=false;
      mixedCheckoutButtons();
    });
    host.addEventListener('change',event=>{
      if(mixedCheckoutState.submitting)return;
      if(event.target.closest('#mixedPaperPanel'))mixedCheckoutState.paperDone=false;
      if(event.target.closest('#mixedDigitalPanel'))mixedCheckoutState.digitalDone=false;
      mixedCheckoutButtons();
    });
    // Native form validation can prevent submit before its event handler runs.
    form.addEventListener('invalid',event=>{
      if(!mixedCheckout()||!mixedCheckoutState.submitting)return;
      mixedCheckoutState.submitting=false;
      if(event.target.closest('#mixedPaperPanel'))mixedCheckoutState.paperDone=false;
      else mixedCheckoutState.digitalDone=false;
      mixedCheckoutButtons();
    },true);
    mixedCheckoutState.ready=true;
  }
  function setMixedCheckoutView(enabled){
    setupMixedCheckout();
    const form=document.getElementById('checkoutForm'),host=document.getElementById('mixedCheckoutPanels');
    if(!form||!host)return;
    const originalButton=form.querySelector('button[type="submit"]');
    if(!enabled){
      for(const entry of mixedCheckoutState.entries){entry.anchor.replaceWith(entry.node)}
      mixedCheckoutState.entries=[];
      host.hidden=true;
      if(originalButton)originalButton.style.removeProperty('display');
      mixedCheckoutState.paperDone=false;mixedCheckoutState.digitalDone=false;mixedCheckoutState.submitting=false;
      return;
    }
    host.hidden=false;
    if(originalButton)originalButton.style.display='none';
    if(!mixedCheckoutState.entries.length){
      const paper=document.getElementById('mixedPaperControls'),digital=document.getElementById('mixedDigitalControls');
      const mappings=[
        ['#checkoutName','paper'],['#checkoutPhone','paper'],['#checkoutSavedAddressWrap','paper'],
        ['#checkoutDelivery','paper'],['#checkoutMetroStationWrap','paper'],['#deliveryFields','paper'],
        ['#rentalCheckoutFields','paper'],['#checkoutEmail','digital'],['#checkoutPayment','digital'],['#paymentDetails','digital']
      ];
      const seen=new Set();
      for(const [selector,side] of mappings){
        const input=form.querySelector(selector);if(!input)continue;
        const node=input.matches('input,select,textarea')?input.closest('label'):input;
        if(!node||seen.has(node)||!node.parentNode)continue;seen.add(node);
        const anchor=document.createComment('mixed-checkout-return');node.parentNode.insertBefore(anchor,node);
        (side==='paper'?paper:digital).append(node);
        mixedCheckoutState.entries.push({node,anchor});
      }
    }
    for(const [kind,target] of [[false,'mixedPaperItems'],[true,'mixedDigitalItems']]){
      const list=document.getElementById(target);if(!list)continue;
      list.innerHTML=cart.filter(row=>Boolean(window.RAF_CHECKOUT_DIGITAL?.isDigital(bookById(row.id)?.type))===kind)
        .map(row=>'<li>'+esc(bookById(row.id)?.title||'منتج')+' × '+Number(row.quantity||1)+'</li>').join('');
    }
    const breakdown=document.getElementById('checkoutProductBreakdown');if(breakdown)breakdown.hidden=true;
    mixedCheckoutButtons();
  }
  function openCheckoutModal(){
    const modal=document.getElementById(mixedCheckout()?'checkoutMixedDialog':digitalOnlyCheckout()?'checkoutDigitalDialog':'checkoutDialog');
    const form=document.getElementById('checkoutForm');
    if(!modal||!form)return;
    if(form.parentElement!==modal)modal.append(form);
    setMixedCheckoutView(mixedCheckout());
    if(mixedCheckout()){
      mixedCheckoutState.paperDone=false;mixedCheckoutState.digitalDone=false;mixedCheckoutState.submitting=false;
      mixedCheckoutButtons();
    }
    modal.dataset.checkoutType=mixedCheckout()?'mixed':digitalOnlyCheckout()?'digital':'paper';
    modal.showModal();
  }
  function closeCheckoutModal(){
    const form=document.getElementById('checkoutForm'),active=form?.closest('dialog');
    if(active&&active.open)active.close();
    if(active?.id==='checkoutMixedDialog'){
      setMixedCheckoutView(false);
      document.getElementById('checkoutDialog')?.append(form);
    }
  }
  const quoteCycleKey = "el3rab-v2-quote-cycle-24h";
  function quoteKey(quote){return [quote.text||"",quote.source||"",quote.author||"",quote.page||""].join("\u241f")}
  function quoteKeyId(quote){let hash=2166136261;for(const char of quoteKey(quote)){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619)}return"q"+(hash>>>0).toString(36)}
  function dailyQuoteDesignCatalog(){const custom=Array.isArray(data.settings.dailyQuoteCustomDesigns)?data.settings.dailyQuoteCustomDesigns:[],hidden=data.settings.dailyQuoteDesignVisibility||{};return [...availableDailyQuoteDesigns,...custom].filter(item=>hidden[item.id]!==false)}
  function drawDailyQuote(forceNext){
    const quotes=(Array.isArray(data.dailyQuotes)?data.dailyQuotes:[]).filter(item=>item&&String(item.text||"").trim());
    if (!quotes.length) return null;
    const designs=dailyQuoteDesignCatalog(),keys=quotes.map(quoteKey),ids=quotes.map(quoteKeyId),byId=new Map(quotes.map(quote=>[quoteKeyId(quote),quote])),valid=new Set(ids),designIds=designs.map(item=>item.id),validDesigns=new Set(designIds);
    let cycle={};try{cycle=JSON.parse(localStorage.getItem(quoteCycleKey)||"{}")}catch(_){}
    const seen=new Set((Array.isArray(cycle.seen)?cycle.seen:[]).filter(id=>valid.has(id)));
    let remaining=(Array.isArray(cycle.remaining)?cycle.remaining:[]).filter(id=>valid.has(id)&&!seen.has(id));
    const queued=new Set(remaining);
    ids.forEach(id=>{if(!seen.has(id)&&!queued.has(id)){remaining.push(id);queued.add(id)}});
    const designCycle=cycle.designCycle||{},designSeen=new Set((designCycle.seen||[]).filter(id=>validDesigns.has(id))),designRemaining=(designCycle.remaining||[]).filter(id=>validDesigns.has(id)&&!designSeen.has(id)),designQueued=new Set(designRemaining);
    designIds.forEach(id=>{if(!designSeen.has(id)&&!designQueued.has(id)){designRemaining.push(id);designQueued.add(id)}});
    const now=Date.now(),calendarDay=new Date().toLocaleDateString("en-CA",{timeZone:"Africa/Cairo"}),hasCurrent=!forceNext&&cycle.calendarDay===calendarDay&&valid.has(cycle.current)&&(!designIds.length||validDesigns.has(cycle.designId));
    if(hasCurrent)return{...byId.get(cycle.current),designId:cycle.designId||""};
    if(!remaining.length){remaining=ids.filter(id=>ids.length===1||id!==cycle.last);seen.clear();if(ids.length>1&&cycle.last)seen.add(cycle.last)}
    if(!designRemaining.length&&designIds.length){designRemaining.splice(0,designRemaining.length,...designIds.filter(id=>designIds.length===1||id!==designCycle.last));designSeen.clear();if(designIds.length>1&&designCycle.last)designSeen.add(designCycle.last)}
    const selected=remaining.splice(Math.floor(Math.random()*remaining.length),1)[0],selectedDesign=designRemaining.length?designRemaining.splice(Math.floor(Math.random()*designRemaining.length),1)[0]:"";
    seen.add(selected);designSeen.add(selectedDesign);const quoteUses={...(cycle.quoteUses||{})},designUses={...(designCycle.uses||{})};quoteUses[selected]=(Number(quoteUses[selected])||0)+1;if(selectedDesign)designUses[selectedDesign]=(Number(designUses[selectedDesign])||0)+1;
    const history=[...(cycle.history||[]),{quoteId:selected,designId:selectedDesign,at:new Date(now).toISOString()}].slice(-1000);
    cycle={startedAt:new Date(now).toISOString(),calendarDay,expiresAt:now+86400000,current:selected,last:selected,designId:selectedDesign,remaining,seen:Array.from(seen),quoteUses,history,designCycle:{last:selectedDesign,remaining:designRemaining,seen:Array.from(designSeen),uses:designUses}};
    try{localStorage.setItem(quoteCycleKey,JSON.stringify(cycle))}catch(_){}
    return{...(byId.get(selected)||quotes[0]),designId:selectedDesign};
  }
  async function applyDailyQuoteDesign(id){const article=$(".daily-quote");if(!article)return;const design=dailyQuoteDesignCatalog().find(item=>item.id===id);if(!design){article.removeAttribute("data-quote-design");article.style.removeProperty("--daily-quote-art");return}article.dataset.quoteDesign=design.id;const source=String(design.image||"");if(!source){article.removeAttribute("data-quote-design");article.style.removeProperty("--daily-quote-art");return}try{let imageUrl=source;if(source.startsWith("media:")){if(!window.EL3RAB_MEDIA)throw new Error("storage unavailable");const blob=await window.EL3RAB_MEDIA.get(source.slice(6));if(!blob)throw new Error("missing");if(article.dataset.quoteObjectUrl)URL.revokeObjectURL(article.dataset.quoteObjectUrl);article.dataset.quoteObjectUrl=URL.createObjectURL(blob);imageUrl=article.dataset.quoteObjectUrl}else if(!source.startsWith("/")&&!/^https:\/\//i.test(source))imageUrl="/"+source;article.style.setProperty("--daily-quote-art",'url("'+imageUrl.replace(/"/g,"%22")+'")')}catch(_){article.removeAttribute("data-quote-design");article.style.removeProperty("--daily-quote-art")}}
  function renderQuote(forceNext) {
    // Reevaluate at the start of a new calendar day, even if the tab stayed open.
    if(!renderQuote.dayTimer){
      renderQuote.currentDay=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'});
      renderQuote.dayTimer=setInterval(()=>{const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'});if(today!==renderQuote.currentDay){renderQuote.currentDay=today;renderQuote(false)}},60000);
      document.addEventListener('visibilitychange',()=>{if(!document.hidden){const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'});if(today!==renderQuote.currentDay){renderQuote.currentDay=today;renderQuote(false)}}});
    }
    const quote=drawDailyQuote(Boolean(forceNext));
    if (!quote) {
      $("#dailyQuote").textContent = "مساحة اقتباس من كتاب جديد";
      $("#quoteSource").textContent = "يُضاف الاقتباس من لوحة الإدارة";
      return;
    }
    $("#dailyQuote").textContent = siteUiLanguage()==='ar'&&quote.textAr?quote.textAr:quote.text;
    $("#quoteSource").textContent = [quote.source,quote.author,quote.page?"صفحة "+quote.page:""].filter(Boolean).join(" — ") || "اقتباس اليوم";
    applyDailyQuoteDesign(quote.designId||"");
  }
  let activeGiftTemplate="gift-01";
  let giftTemplateExpanded=false;
  const giftCardFontFamilies={"ar-tahoma":"Tahoma","ar-times":"Times New Roman","en-georgia":"Georgia","en-trebuchet":"Trebuchet MS"};
  const giftCardTextColors={ivory:"#fff4dd",gold:"#e9b83c"};
  function giftCardTemplates(){const builtins=availableGiftCardDesigns.length?availableGiftCardDesigns:Array.from({length:50},(_,i)=>{const num=String(i+1).padStart(2,"0");return{id:"gift-"+num,image:"/assets/gift-cards/gift-"+num+".png",title:"تصميم بطاقة "+(i+1)}}),custom=Array.isArray(data.settings.giftCardCustomTemplates)?data.settings.giftCardCustomTemplates:[],visibility=data.settings.giftCardTemplateVisibility||{},fallback=builtins[0]||custom[0]||{image:"/assets/gift-cards/gift-01.png"};return [{id:"custom-request",image:fallback.image,title:"تصميم مخصص",customRequest:true},...[...builtins,...custom].filter(item=>visibility[item.id]!==false)]}
  function currentGiftCardTemplate(){const templates=giftCardTemplates();return templates.find(item=>item.id===activeGiftTemplate)||templates[0]||availableGiftCardDesigns[0]||{id:"gift-01",image:"/assets/gift-cards/gift-01.png",title:"Sunrise Coffee & Books"}}
  async function applyGiftImage(image,source){if(!image||!source)return;image.dataset.giftSource=source;try{if(source.startsWith("media:")){if(!window.EL3RAB_MEDIA)throw new Error("storage unavailable");const blob=await window.EL3RAB_MEDIA.get(source.slice(6));if(!blob||image.dataset.giftSource!==source)throw new Error("missing or stale");if(image.dataset.objectUrl)URL.revokeObjectURL(image.dataset.objectUrl);image.dataset.objectUrl=URL.createObjectURL(blob);image.src=image.dataset.objectUrl}else{const url=source.startsWith("/")||/^https:\/\//i.test(source)?source:"/"+source;image.src=url}}catch(_){image.hidden=true}}
  function renderGiftCardGallery(){const host=$("#giftTemplateGallery"),more=$("#giftTemplateMore");if(!host)return;const templates=giftCardTemplates(),shown=giftTemplateExpanded?templates:templates.slice(0,4);host.innerHTML=shown.map(template=>'<button type="button" class="gift-template-option '+(template.customRequest?'gift-template-custom ':'')+(template.id===activeGiftTemplate?'is-selected':'')+'" data-gift-template="'+esc(template.id)+'" aria-pressed="'+(template.id===activeGiftTemplate)+'">'+(template.customRequest?'<span class="gift-template-custom-art" aria-hidden="true">✦</span>':'<img data-gift-template-image="'+esc(template.image||"")+'" alt="">')+'<span>'+esc(template.title||"Gift Card")+'</span></button>').join("");host.querySelectorAll("[data-gift-template-image]").forEach(image=>applyGiftImage(image,image.dataset.giftTemplateImage));if(more){more.hidden=templates.length<=4;more.textContent="شوف كل التصميمات ("+templates.length+")"}}
  function giftCardAppearance(fields){
    const recipient=String(fields.get('recipient')||fields.get('message')||'');const fontLanguage=/[\u0600-\u06FF]/.test(recipient)?'ar':siteUiLanguage();const selected=String(fields.get('giftFont')||window.RAF_FONT_PAIRS?.get('rafGiftFontSelect')?.[fontLanguage]||''),custom=window.RAF_CUSTOM_FONTS?.list().find(row=>row.family===selected),catalog=window.RAF_FONT_CATALOG?.resolve(selected);
    if(catalog)window.RAF_FONT_CATALOG.ensure(catalog.id).catch(()=>{});
    const textChoice=String(fields.get('giftTextColor')||'ivory');const customColor=String(fields.get('giftCustomColor')||'');
    const textColor=textChoice==='custom'&&/^#[0-9a-f]{6}$/i.test(customColor)?customColor:(giftCardTextColors[textChoice]||giftCardTextColors.ivory);const fieldColors={};for(const [key,label] of Object.entries({recipient:'Recipient',code:'Code',amount:'Amount',message:'Message',sender:'Sender'})){const value=String(fields.get('giftColor'+label)||'');fieldColors[key]=/^#[0-9a-f]{6}$/i.test(value)?value:textColor;}return{fontFamily:custom?custom.family:(catalog?.family||giftCardFontFamilies[selected]||'Tahoma'),fontWeight:catalog?.weight||700,textColor,fieldColors};
  }
  function renderGiftFontOptions(){
    const select=$('#rafGiftFontSelect');if(!select)return;
    const current=select.value,existing=select.querySelector('optgroup[data-raf-uploaded-fonts]');if(existing)existing.remove();
    const rows=window.RAF_CUSTOM_FONTS?.list()||[];if(!rows.length)return;
    const group=document.createElement('optgroup');group.label='خطوط مرفوعة من الإدارة';group.dataset.rafUploadedFonts='1';
    for(const row of rows){const option=document.createElement('option');option.value=row.family;option.textContent=(row.language==='en'?'EN':'عربي')+' · '+row.name;group.appendChild(option)}
    select.appendChild(group);if(current&&Array.from(select.options).some(item=>item.value===current))select.value=current;
  }

  function setupGiftDesignGallery(){
    if($('#rafAllGiftGallery'))return;
    const dialog=document.createElement('dialog');dialog.id='rafAllGiftGallery';dialog.className='raf-gift-gallery-dialog';
    dialog.innerHTML='<div class="raf-all-gifts-head"><h2>كل تصميمات Gift Card</h2><button type="button" data-close-gift-gallery aria-label="إغلاق معرض التصميمات">×</button></div><p>اختار أي تصميم عشان يرجع تلقائيًا للمعاينة.</p><div class="raf-gift-gallery-grid" id="rafGiftGalleryGrid"></div>';
    document.body.appendChild(dialog);
    dialog.addEventListener('click',event=>{if(event.target===dialog||event.target.closest('[data-close-gift-gallery]')){dialog.close();return}const button=event.target.closest('[data-gift-all-template]');if(!button)return;activeGiftTemplate=button.dataset.giftAllTemplate;dialog.close();renderGiftCardGallery();updateGiftCardPreview()});
  }
  function openGiftDesignGallery(){
    setupGiftDesignGallery();const dialog=$('#rafAllGiftGallery'),host=$('#rafGiftGalleryGrid');
    const templates=giftCardTemplates();host.innerHTML=templates.map(template=>'<button type="button" data-gift-all-template="'+esc(template.id)+'" class="gift-template-option '+(activeGiftTemplate===template.id?'is-selected':'')+'">'+(template.customRequest?'<span class="gift-template-custom-art">✦</span>':'<img data-gift-all-src="'+esc(template.image||'')+'" alt="">')+'<span>'+esc(template.title||'Gift Card')+'</span></button>').join('');
    host.querySelectorAll('[data-gift-all-src]').forEach(image=>applyGiftImage(image,image.dataset.giftAllSrc));dialog.showModal();
  }
  function renderGiftCardBuilder(){renderGiftFontOptions();renderGiftCardGallery();updateGiftCardPreview()}
  function updateGiftCardPreview(){const form=$("#giftCardDesignForm"),preview=$("#giftCardLive");if(!form||!preview)return;const fields=new FormData(form),template=currentGiftCardTemplate(),appearance=giftCardAppearance(fields),image=preview.querySelector(".gift-live-background"),recipient=preview.querySelector(".gift-live-recipient"),amount=preview.querySelector(".gift-live-amount span"),message=preview.querySelector(".gift-live-message"),sender=preview.querySelector(".gift-live-sender");activeGiftTemplate=template.id;if(image){const rawPath=String(template.image||"/assets/gift-cards/gift-01.png");if(image.dataset.giftSource!==rawPath)applyGiftImage(image,rawPath);image.alt="تصميم بطاقة الهدية "+String(template.title||"")}preview.style.setProperty("--gift-font",'"'+appearance.fontFamily+'"');preview.style.setProperty("--gift-font-weight",String(appearance.fontWeight||700));preview.style.setProperty("--gift-text-color",appearance.textColor);for(const [field,color] of Object.entries(appearance.fieldColors)){const element=preview.querySelector('[data-gift-field="'+field+'"]');if(element)element.style.color=color;}if(recipient)recipient.textContent=String(fields.get("recipient")||"اسم المستلم");if(amount)amount.textContent=Number(fields.get("amount")||500).toLocaleString("en-US");if(message)message.textContent=String(fields.get("message")||"");if(sender){const value=String(fields.get("sender")||"").trim();sender.textContent=value?"إهداء من "+value:"";sender.hidden=!value}}
  function setupGiftColorEditor(){const form=$("#giftCardDesignForm"),preview=$("#giftCardLive"),picker=$("#giftActiveColor");if(!form||!preview||!picker||form.dataset.giftColorBound)return;form.dataset.giftColorBound='1';let active='recipient';const labels={recipient:'Recipient',code:'Code',amount:'Amount',message:'Message',sender:'Sender'};function selectField(field){if(!labels[field])return;active=field;const input=form.elements['giftColor'+labels[field]];picker.value=/^#[0-9a-f]{6}$/i.test(input?.value||'')?input.value:'#fff4dd';form.querySelectorAll('[data-gift-color-target]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.giftColorTarget===field)));preview.dataset.activeGiftField=field;}function applyColor(value){if(!/^#[0-9a-f]{6}$/i.test(value||''))return;form.elements['giftColor'+labels[active]].value=value;picker.value=value;updateGiftCardPreview()}form.addEventListener('click',event=>{const field=event.target.closest('[data-gift-color-target]');if(field){selectField(field.dataset.giftColorTarget);return}const preset=event.target.closest('[data-gift-palette]');if(preset)applyColor(preset.dataset.giftPalette)});preview.addEventListener('click',event=>{const field=event.target.closest('[data-gift-field]');if(field)selectField(field.dataset.giftField)});picker.addEventListener('input',()=>applyColor(picker.value));form.addEventListener('reset',()=>setTimeout(()=>selectField('recipient'),0));selectField(active)}
  function setupGiftCardBuilder(){const printNote=document.getElementById("giftPrintPriceNote");if(printNote){const fee=Math.max(0,Number(data.settings?.giftCardPrintPrice??50)||0);printNote.textContent=fee?"+ "+fee+" ج.م":""}window.addEventListener('raf-fonts-updated',renderGiftCardBuilder);window.RAF_CUSTOM_FONTS?.loadAll().then(renderGiftCardBuilder).catch(()=>{});const form=$("#giftCardDesignForm");if(!form)return;setupGiftColorEditor();renderGiftCardBuilder();form.addEventListener("input",updateGiftCardPreview);form.addEventListener("change",updateGiftCardPreview);$("#giftTemplateGallery").addEventListener("click",event=>{const button=event.target.closest("[data-gift-template]");if(!button)return;activeGiftTemplate=button.dataset.giftTemplate;renderGiftCardGallery();updateGiftCardPreview()});$("#giftTemplateMore").addEventListener("click",openGiftDesignGallery);form.addEventListener("submit",event=>{event.preventDefault();const fields=new FormData(form),recipient=String(fields.get("recipient")||"").trim(),sender=String(fields.get("sender")||"").trim(),amount=Math.max(0,Number(fields.get("amount"))||0),printCard=fields.get("printCard")==="1",printFee=printCard?Math.max(0,Math.min(10000,Number(data.settings?.giftCardPrintPrice??50)||0)):0,message=String(fields.get("message")||"").trim(),appearance=giftCardAppearance(fields);if(!recipient||amount<100){toast("اكتب اسم المستلم وتأكد أن قيمة البطاقة 100 جنيه على الأقل.");return}const template=currentGiftCardTemplate(),id="gift-card-order-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),rawPath=String(template.image||"/assets/gift-cards/gift-01.png"),details={recipient,sender,amount,printCard,printFee,message,templateId:template.id,templateTitle:template.title||"بطاقة هدية",templateImage:rawPath.startsWith("media:")||rawPath.startsWith("/")||/^https:\/\//i.test(rawPath)?rawPath:"/"+rawPath,fontFamily:appearance.fontFamily,fontWeight:appearance.fontWeight,textColor:appearance.textColor,textColors:appearance.fieldColors,customRequest:Boolean(template.customRequest)};const product={id,title:(template.customRequest?"بطاقة هدية بتصميم مخصص · ":"بطاقة هدية · ")+recipient+(printCard?" (مطبوع)":""),author:"على الرف",category:"Gift Card",type:"Gift Card",language:"ar",price:amount+printFee,coverImage:details.templateImage,stockQuantity:null,cartOnly:true,giftCardDetails:details};data.products.push(product);cart.push({id,quantity:1});localStorage.setItem("el3rab-v2-site-data",JSON.stringify(data));localStorage.setItem("el3rab-v2-cart",JSON.stringify(cart));renderCart();trackActivity("gift_card_cart_add",id,"بطاقة هدية",amount);document.dispatchEvent(new CustomEvent('raf:motion-event',{detail:{id:'s23',target:document.getElementById('giftCardLive')}}));form.reset();updateGiftCardPreview();toast(template.customRequest?"اتضاف طلب التصميم المخصص للسلة.":"اتضافت بطاقة الهدية للسلة.");$("#cartDrawer").hidden=false;$("#scrim").hidden=false})}
  // Patch 86: categories are subordinate to the existing section, not product types.
  function rafTaxonomy(sectionId){return window.RAF_CATEGORY_IO?.forSection(data.settings,sectionId)||[]}
  function rafCategoryTitle(sectionId,value){
    if(!String(value).startsWith('tax:'))return String(value);
    const rows=rafTaxonomy(sectionId),row=rows.find(item=>item.id===value.slice(4));
    if(!row)return String(value);
    const english=siteUiLanguage()==='en';
    return [...window.RAF_CATEGORY_IO.ancestors(rows,row.id),row].map(item=>english?(item.nameEn||item.nameAr):item.nameAr).join(' / ');
  }
  function rafCategoryChoices(sectionId,products){
    const rootLabels=new Set([inventorySectionTypes?.[sectionId]?.title||'', 'استيكرز','Gift Card','Book Mark','PDF','الاستعارة','Stickers'].map(x=>String(x).toLocaleLowerCase()));
    const plain=[...new Set(products.map(product=>String(product.category||'').trim()).filter(name=>name&&!rootLabels.has(name.toLocaleLowerCase())))];
    return ['الكل',...plain,...rafTaxonomy(sectionId).map(item=>'tax:'+item.id)];
  }
  function rafCategoryMatches(sectionId,product,category){
    if(category==='الكل')return true;
    if(!String(category).startsWith('tax:'))return product.category===category;
    if(product.sectionCategorySection!==sectionId)return false;
    const rows=rafTaxonomy(sectionId),ids=window.RAF_CATEGORY_IO.descendants(rows,category.slice(4));
    return ids.has(product.sectionCategoryId);
  }
  const inventorySectionTypes={stickers:{title:'استيكرز',empty:'استيكر'},borrowBooks:{title:"الاستعارة",empty:"كتاب للاستعارة"},pdfBooks:{title:"كتب PDF",empty:"كتاب PDF"},audioBooks:{title:"الكتاب الصوتي",empty:"كتاب صوتي"},giftCards:{title:"Gift Card",empty:"بطاقة هدية"},bookmarks:{title:"Book Mark",empty:"فاصل كتاب"},coffee:{title:"القهوة",empty:"قهوة القراءة"},studyBooks:{title:"كتب دراسية",empty:"كتاب دراسي"}};
  function matchesInventorySection(product,id){
    const type=String(product.type||"").toLowerCase(),category=String(product.category||"").toLowerCase(),includes=(value,terms)=>terms.some(term=>value.includes(term));
    if(id==="pdfBooks")return includes(type,["pdf","رقمي"])||includes(category,["pdf","رقمي"]);
    if(id==="audioBooks")return includes(type,["صوتي"])||includes(category,["صوتي"]);
    if(id==="giftCards")return includes(type,["gift card","giftcard","بطاقة هدية"])||includes(category,["gift card","بطاقة هدية"]);
    if(id==="bookmarks")return includes(type,["bookmark","book mark","فاصل كتاب"])||includes(category,["bookmark","book mark","فواصل"]);
    if(id==='stickers')return includes(type,['stickers','sticker','استيكر'])||includes(category,['استيكر','sticker']);
    if(id==="coffee")return includes(type,["قهوة","coffee"])||includes(category,["قهوة","coffee"]);
    if(id==="studyBooks")return includes(type,["مدرسي","دراسي","دراسة"])||includes(category,["مدرسي","دراسي","دراسة"]);
    if(id==="borrowBooks")return type==="استعارة"||category==="الاستعارة";
    return false;
  }
  function homeSeeMore(sectionId,moreCategory,collectionId){
    const english=siteUiLanguage()==='en',name=english?'See more':'مشاهدة المزيد';
    const src=(data.settings&&data.settings.sectionMascots||{})[collectionId||sectionId];
    // Media references are resolved by the existing mascot system; the symbol remains a fallback.
    const art=src&&/^(https?:|\/|data:image\/)/i.test(src)?'<img src="'+esc(src)+'" alt="" loading="lazy">':'<span aria-hidden="true">✦</span>';
    return '<a class="raf-see-more-tile" href="/?page='+encodeURIComponent(sectionId) +(moreCategory?'&category='+encodeURIComponent(moreCategory):'')+(collectionId?'&collection='+encodeURIComponent(collectionId):'')+'" aria-label="'+name+'">'+art+'<b>'+name+'</b></a>';
  }
  // Rental ribbons use their OWN category visibility/order. They never borrow the buy-book ribbon.
  let rentalRibbonPage=0;
  let rentalRibbonHasInitialPosition=false;
  function rentalRibbonEntries(products){
    const names=[...new Set(products.map(product=>String(product.category||'').trim()).filter(Boolean))];
    const stored=Array.isArray(data.settings?.rentalCategoryRibbon)?data.settings.rentalCategoryRibbon:[];
    const normalized=stored.map(entry=>typeof entry==='string'?{id:entry,visible:true}:entry).filter(entry=>entry&&names.includes(entry.id));
    const hidden=new Set(normalized.filter(entry=>entry.visible===false).map(entry=>entry.id));
    return [...new Set([...normalized.map(entry=>entry.id),...names])].filter(category=>!hidden.has(category));
  }
  function rentalRibbonMarkup(products,language,selected){
    const english=siteUiLanguage()==='en';
    const categories=rentalRibbonEntries(products),entries=['الكل',...categories],pageSize=5,pages=Math.max(1,Math.ceil(entries.length/pageSize));
    if(!rentalRibbonHasInitialPosition){rentalRibbonPage=Math.floor(Math.max(0,entries.indexOf(selected))/pageSize);rentalRibbonHasInitialPosition=true}
    rentalRibbonPage=Math.max(0,Math.min(rentalRibbonPage,pages-1));
    // All Books remains the first choice, without a duplicated general-book ribbon.
    const chips=entries.slice(rentalRibbonPage*pageSize,(rentalRibbonPage+1)*pageSize).map(category=>{
      const label=category==='الكل'?(english?'All books':'كل الكتب'):category;
      return '<button type="button" class="rental-category-chip" data-rental-ribbon-category="'+esc(category)+'" aria-pressed="'+(category===selected)+'">'+esc(label)+'</button>';
    }).join('');
    return '<nav class="raf-rental-ribbon" aria-label="'+(english?'Rental book categories':'تصنيفات كتب الاستعارة')+'">'+
      '<button type="button" class="raf-rental-arrow" data-rental-ribbon-step="-1" aria-label="'+(english?'Previous categories':'الأقسام السابقة')+'" '+(rentalRibbonPage===0?'disabled':'')+'>‹</button>'+
      '<div class="raf-rental-ribbon-chips">'+chips+'</div>'+
      '<button type="button" class="raf-rental-arrow" data-rental-ribbon-step="1" aria-label="'+(english?'Next categories':'الأقسام التالية')+'" '+(rentalRibbonPage>=pages-1?'disabled':'')+'>›</button></nav>';
  }
  function renderInventorySections(){Object.keys(inventorySectionTypes).forEach(id=>{const host=$("#"+id+"Grid");if(!host)return;const all=(data.products||[]).filter(product=>!product.cartOnly&&matchesInventorySection(product,id)),language=inventoryLanguage(id),languageProducts=all.filter(product=>["studyBooks","giftCards","bookmarks","coffee","stickers"].includes(id)||!isCatalogBook(product)||String(product.language||"ar").toLowerCase()===language),categories=rafCategoryChoices(id,languageProducts),category=categories.includes(inventoryCategory(id))&&(id!=="borrowBooks"||inventoryCategory(id)==="الكل"||rentalRibbonEntries(languageProducts).includes(inventoryCategory(id)))?inventoryCategory(id):"الكل",products=languageProducts.filter(product=>rafCategoryMatches(id,product,category)),available=languageProducts.reduce((sum,product)=>sum+(product.stockQuantity==null||product.stockQuantity===""?0:Math.max(0,Number(product.stockQuantity)||0)),0),unlimited=languageProducts.some(product=>product.stockQuantity==null||product.stockQuantity===""),controls=$("[data-inventory-controls=\""+id+"\"]");if(controls){controls.innerHTML='<div class="inventory-language-pick" role="group" aria-label="لغة كتب '+esc(inventorySectionTypes[id].title)+'"><button type="button" data-inventory-language="'+id+'" data-language="ar" aria-pressed="'+(language==="ar")+'">العربية</button><button type="button" data-inventory-language="'+id+'" data-language="en" aria-pressed="'+(language==="en")+'">English</button></div>'+(id==='borrowBooks'?rentalRibbonMarkup(languageProducts,language,category):'<label class="inventory-category-pick">القسم<select data-inventory-category="'+id+'">'+categories.map(name=>'<option value="'+esc(name)+'" '+(name===category?'selected':'')+'>'+esc(rafCategoryTitle(id,name))+'</option>').join('')+'</select></label>')+'<small class="inventory-stock-total">'+(language==="en"?"English · ":"عربي · ")+languageProducts.length+' عنوان · مخزون مسجل '+(unlimited?'مع كميات غير محدودة':available+' نسخة')+'</small>'}const isHome=(new URLSearchParams(location.search).get('page')||'home')==='home';
    const listed=isHome?products.slice(0,5):products;
    if(isHome)host.classList.remove('raf-compact-grid');if(id==='stickers')host.closest('section').hidden=false; // Custom sticker request remains available without ready-made stickers.
    host.innerHTML=listed.length?(isHome?listed.map(product=>bookCard(product,"")).join("")+(products.length>5?homeSeeMore(id,category==='الكل'?'':category):''):pageMarkup(listed,'inventory:'+id+':'+language+':'+category,host)):
      (id==='stickers'?'':'<p class="raf-empty-category">'+(language==='en'?'No products in this section yet.':'مفيش منتجات في القسم ده لسه.')+'</p>');
    if(id==='stickers')host.insertAdjacentHTML('beforeend','<article class="book-card raf-custom-sticker-teaser"><button type="button" class="raf-open-sticker" data-open-custom-sticker aria-haspopup="dialog" aria-controls="rafCustomStickerDialog"><span class="raf-sticker-teaser-art" aria-hidden="true">✦</span><span class="book-info"><span class="book-category">استيكرز</span><strong>اطلب استيكر بتصميمك</strong><small>ارفع تصميمك، اختار المقاس والكمية، وشوف السعر قبل الإرسال</small><b>ابدأ التصميم</b></span></button></article>');
  })}
  const genreSectionIds=["genre-romantic","genre-fantasy","genre-mystery","genre-crime","genre-horror","genre-satire"];
  const englishGenreNames=["Romance","Fantasy","Mystery","Crime","Horror","Satire"];
  function bookGenreRegistry(){
    return ((data.settings&&data.settings.customSections)||[]).filter(section=>section&&section.isBookGenre&&!section.promotedToHome).map(section=>({
      id:String(section.id),category:String(section.category||''),categoryEn:String(section.categoryEn||''),
      ar:String(section.title||section.category||''),en:String(section.titleEn||section.title||section.category||''),
      descriptionAr:String(section.description||''),descriptionEn:String(section.descriptionEn||section.description||''),
      effect:String((data.settings.sectionEffects||{})[section.id]||section.effect||'sparkle')
    }));
  }
  function genreSectionsForLanguage(){return bookGenreRegistry().map(item=>[item.id,item.category])}
  function sectionOwnsBook(section,product,onlyPrint=false){
    if(!section||!product||!isCatalogBook(product)||(onlyPrint&&product.type!=="ورقي"))return false;
    if(String(product.bookSectionId||'')===section.id)return true;
    if(product.bookSectionId)return false;
    const categories=[section.category,section.categoryEn].filter(Boolean);
    if(genreSectionIds.includes(section.id)){
      const index=genreSectionIds.indexOf(section.id);
      categories.push(englishGenreNames[index]);
    }
    return categories.includes(String(product.category||''));
  }
  let activeHomepageBookGenreId='';
  let bookRibbonPage=0;
  function renderGenreSections(){
    const nav=$('#homeCategoryNav'),home=$('#home');if(!nav||!home)return;
    // Legacy HTML is preserved for compatibility but never rendered as extra stacked shelves.
    genreSectionIds.forEach(id=>{const old=document.getElementById(id);if(old)old.hidden=true});
    const section=bookGenreRegistry().find(item=>item.id===activeHomepageBookGenreId);
    const all=document.getElementById('allBooksShelf');if(all)all.hidden=!!section;
    let host=document.getElementById('rafUnifiedGenreShelf');
    if(!host){host=document.createElement('section');host.id='rafUnifiedGenreShelf';host.className='section-shell section-block genre-shelf ambient';host.dataset.sectionKind='books';nav.insertAdjacentElement('afterend',host)}
    host.hidden=!section;if(!section){host.replaceChildren();return}
    const english=siteUiLanguage()==='en',title=english?section.en:section.ar;
    const products=(data.products||[]).filter(product=>sectionOwnsBook(section,product,false)&&matchesCatalogLanguage(product));
    const sort=localStorage.getItem('el3rab-v2-genre-sort-'+section.id)||'best',sales=weeklySalesMap();
    products.sort((a,b)=>sort==='new'?String(b.createdAt||b.addedAt||b.id).localeCompare(String(a.createdAt||a.addedAt||a.id)):sort==='low'?productPrice(a)-productPrice(b):sort==='high'?productPrice(b)-productPrice(a):((sales&&sales[b.id]||b.weeklySales||0)-(sales&&sales[a.id]||a.weeklySales||0)));
    if(!products.length){host.hidden=false;host.innerHTML='<div class="section-heading"><h2>'+esc(title)+'</h2></div><p class="raf-empty-category">لا توجد كتب في التصنيف حاليًا.</p>';return}
    const count=products.length,shown=products.slice(0,5),color=(data.settings.sectionColors||{})[section.id];
    host.style.setProperty('--section-tint',/^#[0-9a-f]{6}$/i.test(color||'')?color:'#f8f6f0');
    host.dataset.effect=section.effect;host.dataset.section=title;
    const destination='/?page=catalog&category='+encodeURIComponent(section.category)+'&section='+encodeURIComponent(section.id);
    const options=[['best',english?'Best sellers':'الأكثر مبيعًا'],['new',english?'Newest':'الأحدث'],['low',english?'Lowest price':'الأقل سعرًا'],['high',english?'Highest price':'الأعلى سعرًا']];
    host.innerHTML='<div class="section-heading"><div><span class="eyebrow"><i></i> '+(english?'Books shelf':'رف الكتب')+'</span><h2>'+esc(title)+'</h2><p>'+esc(english?section.descriptionEn:section.descriptionAr)+'</p></div><span class="shelf-actions"><select class="shelf-sort" data-genre-sort="'+esc(section.id)+'" aria-label="'+(english?'Sort books':'ترتيب الكتب')+'">'+options.map(([value,label])=>'<option value="'+value+'" '+(sort===value?'selected':'')+'>'+label+'</option>').join('')+'</select><a class="text-link" href="'+destination+'">'+(english?'See more':'مشاهدة المزيد')+' ←</a></span></div><div class="book-grid" id="rafUnifiedGenreGrid">'+shown.map(product=>bookCard(product,'')).join('')+(count>shown.length?'<a class="raf-see-more-tile" href="'+destination+'" aria-label="'+(english?'See more':'عرض المزيد')+'"><span aria-hidden="true">✦</span><b>'+(english?'See more':'عرض المزيد')+'</b></a>':'')+'</div>';
  }
  document.addEventListener('click',event=>{
    const arrow=event.target.closest('[data-book-ribbon-step]');if(!arrow)return;
    const strip=arrow.parentElement?.querySelector('.raf-book-ribbon-chips');
    if(strip)strip.scrollBy({left:(Number(arrow.dataset.bookRibbonStep)||0)*Math.max(240,strip.clientWidth*.72),behavior:'smooth'});
  });
  // Use one selected shelf under the category ribbon, not all category shelves at once.
  document.addEventListener('click',event=>{
    const chip=event.target.closest('#homeCategoryNav [data-home-book-genre]');if(!chip)return;
    if((new URLSearchParams(location.search).get('page')||'home')!=='home')return;
    event.preventDefault();event.stopPropagation();
    activeHomepageBookGenreId=chip.dataset.homeBookGenre==='all'?'':chip.dataset.homeBookGenre;
    renderGenreSections();renderCategoryShortcuts();
    const destination=document.getElementById(activeHomepageBookGenreId?'rafUnifiedGenreShelf':'allBooksShelf');
    destination?.scrollIntoView({behavior:'smooth',block:'start'});
  },true);
  // Patch118: both home and catalog use the same ordered, icon-bearing section registry.
  // No duplicate "All books" chip and no artificially limited five-item page.
  function sharedBookRibbonEntries(){
    const pool=new Map(bookGenreRegistry().map(section=>[section.id,section]));
    const saved=Array.isArray(data.settings?.bookCategoryRibbon)?data.settings.bookCategoryRibbon:[];
    const normalized=saved.map(item=>typeof item==='string'?{id:item,visible:true}:item).filter(item=>item&&pool.has(item.id));
    const excluded=new Set(normalized.filter(item=>item.visible===false).map(item=>item.id));
    return [...normalized.map(item=>item.id),...pool.keys()].filter((id,index,all)=>all.indexOf(id)===index&&!excluded.has(id)).map(id=>pool.get(id));
  }
  function sharedBookRibbonIcon(section){
    if(!section)return '<img class="raf-book-ribbon-icon" loading="lazy" alt="" src="/assets/ui-icons/07_Main_Menu.png">';
    const record=(data.settings?.customSections||[]).find(item=>String(item.id)===section.id)||{};
    const candidate=String(record.iconImage||record.image||record.thumbnail||record.cover||section.iconImage||section.image||section.thumbnail||section.cover||'').trim();
    // Never execute arbitrary protocols in an img element.
    if(candidate&&(/^(?:\/|https:\/\/|data:image\/(?:png|jpeg|webp|gif);base64,)/i.test(candidate)))
      return '<img class="raf-book-ribbon-icon" loading="lazy" alt="" src="'+esc(candidate)+'">';
    if(section.category==='رومانسي'||section.category==='Romance')return romanceArtMarkup(section.category,'chip');
    const originalMascots={'genre-arabic-novels':425891,'genre-translated':425893,'genre-horror':425894,'genre-crime':425896,'genre-mystery':425896,'genre-fantasy':425897,'genre-poetry':425900,'genre-scifi':425901,'genre-historical':425902,'genre-children':425903,'genre-young-adult':425904,'genre-comics':425906,'genre-manga':425907,'genre-satire':425908,'genre-self-help':425909,'genre-new-releases':425915};
    const original=originalMascots[section.id];if(original)return '<img class="raf-book-ribbon-icon" loading="lazy" alt="" src="/assets/section-mascots/'+original+'.png">';
    return '<span class="raf-book-ribbon-default-icon" aria-hidden="true">'+esc(String(record.icon||'📚').slice(0,3))+'</span>';
  }
  function sharedBookRibbonMarkup(isCatalog=false){
    const english=siteUiLanguage()==='en',all=[{id:'all',ar:'كل الكتب',en:'All books',category:''},...sharedBookRibbonEntries()];
    return '<button type="button" class="raf-ribbon-arrow" data-book-ribbon-step="-1" aria-label="'+(english?'Scroll categories backward':'مرّر الأقسام للخلف')+'">‹</button>'+
      '<div class="raf-book-ribbon-chips" role="group" aria-label="'+(english?'Book sections':'أقسام الكتب')+'">'+all.map(item=>{
        const selected=isCatalog?(item.id==='all'?!activeBookSectionId&&activeCategory==='الكل':activeBookSectionId===item.id):item.id===(activeHomepageBookGenreId||'all');
        const category=item.category||'الكل';
        return '<button type="button" class="'+(isCatalog?'category-chip':'home-category-chip')+(selected?' raf-book-genre-active active':'')+'" '+(isCatalog?'data-category="'+esc(category)+'" data-book-section-id="'+esc(item.id==='all'?'':item.id)+'"':'data-home-book-genre="'+esc(item.id)+'"')+' aria-pressed="'+selected+'">'+sharedBookRibbonIcon(item.id==='all'?null:item)+'<span>'+esc(english?item.en:item.ar)+'</span></button>';
      }).join('')+'</div><button type="button" class="raf-ribbon-arrow" data-book-ribbon-step="1" aria-label="'+(english?'Scroll categories forward':'مرّر الأقسام للأمام')+'">›</button>';
  }
  function renderCategoryShortcuts(){
    const host=$('#homeCategoryNav');if(!host)return;
    if(activeHomepageBookGenreId&&!sharedBookRibbonEntries().some(item=>item.id===activeHomepageBookGenreId))activeHomepageBookGenreId='';
    const oldScroll=host.querySelector('.raf-book-ribbon-chips')?.scrollLeft||0;
    host.dataset.sharedBookRibbon='home';host.innerHTML=sharedBookRibbonMarkup(false);
    const strip=host.querySelector('.raf-book-ribbon-chips');if(strip)strip.scrollLeft=oldScroll;
  }
  function renderAllBooksShelf(){const host=$("#allBooksShelfGrid");if(!host)return;const select=$("#allBooksSort"),sort=localStorage.getItem("el3rab-v2-all-books-sort")||(select&&select.value)||"best",sales=weeklySalesMap(),products=(data.products||[]).filter(product=>isCatalogBook(product)&&matchesCatalogLanguage(product)&&["ورقي","مدرسي","كتاب صوتي","PDF","مستعمل","رقمي"].includes(product.type));if(select){select.value=sort;const english=activeCatalogLanguage==="en";select.innerHTML='<option value="best">'+(english?"Best sellers":"الأكثر مبيعًا")+'</option><option value="new">'+(english?"Newest":"الأحدث")+'</option><option value="low">'+(english?"Lowest price":"الأقل سعرًا")+'</option><option value="high">'+(english?"Highest price":"الأعلى سعرًا")+'</option>';select.value=sort}products.sort((a,b)=>sort==="new"?String(b.createdAt||b.addedAt||b.id).localeCompare(String(a.createdAt||a.addedAt||a.id)):sort==="low"?productPrice(a)-productPrice(b):sort==="high"?productPrice(b)-productPrice(a):((sales&&sales[b.id]||b.weeklySales||0)-(sales&&sales[a.id]||a.weeklySales||0)));const shown=products.slice(0,5);host.innerHTML=shown.length?shown.map(product=>bookCard(product,"")).join("")+(products.length>5?homeSeeMore('catalog',''):''):'<p class="raf-empty-category">مفيش كتب مضافة لسه.</p>' }  function renderWeeklyDeal(){const deal=(data.settings&&data.settings.weeklyDeal)||{},ids=Array.isArray(deal.bookIds)?deal.bookIds.filter(Boolean):[],products=ids.map(bookById).filter(product=>product&&matchesCatalogLanguage(product)).slice(0,3),percent=Math.max(0,Number(deal.percent)||0);$("#weeklyDealPercent").textContent=percent+"%";$("#weeklyDealGrid").innerHTML=Array.from({length:3},(_,index)=>products[index]?bookCard(products[index],"خصم "+percent+"%"):emptyBookSlots(1,"weekly-deal-slot")).join("")}
  function weeklySalesMap() {
    const orders = readArray("el3rab-v2-orders");
    const cutoff = Date.now() - 7 * 86400000;
    const recent = orders.filter(order => new Date(order.createdAt || 0).getTime() >= cutoff && order.status !== "ملغي");
    if (!recent.length) return null;
    const totals = {};
    recent.forEach(order => (order.items || []).forEach(item => { totals[item.id] = (totals[item.id] || 0) + Number(item.quantity || 0); }));
    return totals;
  }
  const homeBuilderRouteNames={services:['خدمات المكتبة','Library services'],catalog:['كل الكتب','All books'],account:['حسابي','My account'],games:['الألعاب','Games'],stickers:['استيكرز','Stickers'],mood:['حسب مزاجك','For your mood'],bestsellers:['الأكثر مبيعًا','Bestsellers'],weeklyDeal:['الصفقة الأسبوعية','Weekly deal'],borrowBooks:['الاستعارة','Borrowing'],giftCards:['بطاقات الهدايا','Gift cards'],bookmarks:['فواصل الكتب','Bookmarks'],coffee:['القهوة','Coffee'],series:['السلاسل','Series']};
  function homeBuilderRouteLink(id){
    const promoted=(data.settings.customSections||[]).find(item=>item.id===id&&item.isBookGenre&&item.promotedToHome);
    if(promoted)return '/?page=customCollection&collection='+encodeURIComponent(id);
    const genre=bookGenreRegistry().find(item=>item.id===id);
    return genre?'/?page=catalog&category='+encodeURIComponent(genre.category)+'&section='+encodeURIComponent(genre.id):'/?page='+encodeURIComponent(id);
  }
  function homeBuilderRouteCards(routeIds,sectionId,showAll=false){
    const english=siteUiLanguage()==='en',source=showAll?routeIds:routeIds.slice(0,5),more=routeIds.length>5&&!showAll?homeSeeMore('customCollection','',sectionId):'';
    return source.map(id=>{const section=(data.settings.customSections||[]).find(item=>item.id===id),names=homeBuilderRouteNames[id],label=section?(english?(section.titleEn||section.title):(section.title||section.titleEn)):(names?names[english?1:0]:(document.getElementById(id)?.dataset.section||id));return '<a class="raf-home-route-card" href="'+homeBuilderRouteLink(id)+'"><span class="raf-home-route-icon" aria-hidden="true">✦</span><strong>'+esc(label)+'</strong><small>'+(english?'Open section':'افتح القسم')+'</small></a>'}).join('')+more;
  }
  function renderCustomCollection(collectionId){
    const host=$('#customCollectionGrid'),panel=$('#customCollection');if(!host||!panel)return;
    const id=collectionId||new URLSearchParams(location.search).get('collection'),section=(data.settings.customSections||[]).find(item=>item.id===id&&(!item.isBookGenre||item.promotedToHome));
    panel.hidden=!section;if(!section){host.replaceChildren();return}
    const english=siteUiLanguage()==='en';$('#customCollectionTitle').textContent=english?(section.titleEn||section.title):(section.title||section.titleEn);$('#customCollectionDescription').textContent=english?(section.descriptionEn||section.description):(section.description||section.descriptionEn);
    let filters=panel.querySelector('#rafCustomCategoryFilter');
    if(!filters){filters=document.createElement('label');filters.id='rafCustomCategoryFilter';filters.className='inventory-category-pick';filters.style.display='block';panel.insertBefore(filters,host);}
    if(section.contentMode==='routes'&&!section.isBookGenre){filters.hidden=true;host.innerHTML=homeBuilderRouteCards((section.routeLinks||[]).filter(Boolean),section.id,true)}
    else{
      const ids=new Set((section.itemIds||[]).map(String));
      const allProducts=(data.products||[]).filter(product=>!product.cartOnly&&(section.isBookGenre
        ?sectionOwnsBook(section,product,true)&&matchesCatalogLanguage(product)
        :ids.has(String(product.id))||product.sectionCategorySection===id));
      const categories=section.isBookGenre?['الكل']:rafCategoryChoices(id,allProducts);
      const selected=filters.dataset.category||'الكل';
      const category=categories.includes(selected)?selected:'الكل';
      filters.hidden=categories.length<2;
      filters.innerHTML=(english?'Category':'التصنيف')+' <select aria-label="'+(english?'Choose category':'اختار التصنيف')+'">'+categories.map(value=>'<option value="'+esc(value)+'" '+(value===category?'selected':'')+'>'+esc(rafCategoryTitle(id,value))+'</option>').join('')+'</select>';
      filters.onchange=event=>{filters.dataset.category=event.target.value;renderCustomCollection(id)};
      const products=allProducts.filter(product=>category==='الكل'||rafCategoryMatches(id,product,category));
      host.innerHTML=products.length?pageMarkup(products,'collection:'+id+':'+category,host):'<p class="raf-empty-category">'+(english?'No products in this category yet.':'مفيش منتجات في التصنيف ده لسه.')+'</p>';
    }
  }
  function renderCustomSections() {
    // Rebuild from stored section definitions; no accidental fallback to all Arabic books.
    document.querySelectorAll('main > section.custom-home-section').forEach(section=>section.remove());
    const host=$("#customSections");if(!host)return;
    // Ordinary book genres remain in ONE ribbon. A promoted book genre uses
    // the same stable section id/books but moves to its own homepage section.
    const custom=((data.settings&&data.settings.customSections)||[]).filter(section=>
      section.isBookGenre?section.promotedToHome===true:
      (Array.isArray(section.itemIds)&&section.itemIds.length>0||Array.isArray(section.routeLinks)&&section.routeLinks.length>0||(data.products||[]).some(p=>p.sectionCategorySection===section.id)));
    const safeFonts=new Set(['Cairo','Tahoma','Arial','Georgia','Amiri','Noto Kufi Arabic','Times New Roman','Palatino Linotype']);
    host.innerHTML=custom.map(section=>{
      const english=siteUiLanguage()==='en',title=english?(section.titleEn||section.title):(section.title||section.titleEn),description=english?(section.descriptionEn||section.description):(section.description||section.descriptionEn);
      const ids=new Set(Array.isArray(section.itemIds)?section.itemIds.map(String):[]);
      const selected=(section.isBookGenre
        ?(section.category?(data.products||[]).filter(product=>String(product.bookSectionId||'')===String(section.id)||(!product.bookSectionId&&String(product.category||'')===String(section.category))):[])
        :(data.products||[]).filter(product=>ids.has(String(product.id))||product.sectionCategorySection===section.id));
      const products=selected.filter(product=>product&&!product.cartOnly&&(!section.isBookGenre||matchesCatalogLanguage(product))&&(!section.isBookGenre||(isCatalogBook(product)&&product.type==='ورقي'))&&(!section.isBookGenre||!product.bookSectionId||String(product.bookSectionId)===String(section.id)));
      const isRoutes=section.contentMode==='routes';
      if(!products.length&&!isRoutes&&!section.isBookGenre)return '';
      const color=(data.settings.sectionColors||{})[section.id];
      const bg=/^#[0-9a-f]{6}$/i.test(color||'')?color:'#f8f6f0';
      const localizedSectionFont=siteUiLanguage()==='en'?(section.fontEn||section.font):(section.fontAr||section.font);const catalog=window.RAF_FONT_CATALOG?.resolve(localizedSectionFont);
      if(catalog)window.RAF_FONT_CATALOG.ensure(catalog.id).catch(()=>{});
      const chosenFont=catalog?.family||(safeFonts.has(localizedSectionFont)?localizedSectionFont:'');
      const fontScale=Math.min(1.7,Math.max(.8,(Number(section.fontScale)||100)/100));
      const effect=((data.settings.sectionEffects||{})[section.id]||section.effect||'sparkle');
      const content=isRoutes?homeBuilderRouteCards((section.routeLinks||[]).filter(Boolean),section.id):products.length?products.slice(0,5).map(product=>bookCard(product,'')).join('')+(products.length>5?homeSeeMore('customCollection','',section.id):''):
        section.isBookGenre?emptyBookSlots(5,'custom-slot'):
        '<div class="homepage-section-empty" role="status">'+(english?'No items selected yet. Add items from the homepage section editor.':'القسم جاهز؛ اختار المنتجات اللي هتظهر فيه من إدارة أقسام الرئيسية.')+'</div>';
      return '<section class="section-shell section-block ambient custom-home-section" id="'+esc(section.id)+'" data-section-layout="'+esc(['grid','carousel','featured','banner','compact'].includes(section.layout)?section.layout:'grid')+'" data-section-tint="custom" data-section-kind="'+(section.isBookGenre?'books':'homepage')+'" style="--section-tint:'+bg+';--home-feature-font:'+ (chosenFont?'&quot;'+esc(chosenFont)+'&quot;':'inherit')+';--home-feature-scale:'+fontScale+'" data-section="'+esc(title)+'" data-effect="'+esc(effect)+'" '+((data.settings.sectionVisibility||{})[section.id]===false?'hidden':'')+'><div class="section-heading"><div><span class="eyebrow"><i></i> '+(english?(section.isBookGenre?'Books shelf':'Featured collection'):(section.isBookGenre?'رف كتب':'مجموعة مختارة'))+'</span><h2>'+esc(title)+'</h2><p>'+esc(description||'')+'</p></div>'+(section.isBookGenre?'<a class="text-link" href="/?page=customCollection&collection='+encodeURIComponent(section.id)+'">'+(english?'See all books':'شوف كتب القسم')+'</a>':'')+'</div><div class="book-grid">'+content+'</div></section>';
    }).join('');
    // Make custom homepage sections true main-level sections: the saved sectionOrder can
    // position them between existing sections, and page routing can open them on their own.
    const main=$('#home');while(host.firstElementChild)main.insertBefore(host.firstElementChild,host);
  }
  const brandIdentityDefaults={ar:{name:"على الرف",cover:"/assets/cover-ar.png"},en:{name:"3LA 2LRAF",cover:"/assets/cover-en.png"}};
  function siteUiLanguage(){return window.EL3RAB_I18N&&window.EL3RAB_I18N.language?window.EL3RAB_I18N.language():(localStorage.getItem("el3rab-v2-ui-language")==="en"?"en":"ar")}
  function getBrandIdentity(language=siteUiLanguage()){const saved=data.brandIdentity||{};return{...brandIdentityDefaults[language],...(saved[language]||{})}}
  function applyLocalizedBrand(){const language=siteUiLanguage(),identity=getBrandIdentity(language),name=String(identity.name||brandIdentityDefaults[language].name),cover=String(identity.cover||brandIdentityDefaults[language].cover);["#brandName","#heroName","#footerBrandName","#footerCopyrightBrand","#adminBrandTitle"].forEach(selector=>{const node=$(selector);if(node)node.textContent=name});document.title=language==="en"?name+" — Online library":name+" — مكتبة أونلاين";const coverImage=$("#heroCoverImage");if(coverImage){if(!window.RAF_HERO_SLIDER?.configure)coverImage.src=cover;coverImage.alt=language==="en"?"3LA 2LRAF library cover":"كوفر مكتبة على الرف";window.RAF_HERO_SLIDER?.configure({baseCover:cover,images:[{id:'rafayea-hero-anim',src:'/assets/rafayea-hero.mp4',kind:'video',mime:'video/mp4',loop:true,play:true}].concat(data.settings?.heroSlider?.images||[]),autoplay:data.settings?.heroSlider?.autoplay!==false,intervalSeconds:data.settings?.heroSlider?.intervalSeconds||7})}const logo=String(data.logoImage||"/assets/rafawy-mascot.png");["#brandLogoImage","#footerLogoImage","#adminLogoImage"].forEach(selector=>{const image=$(selector);if(image){image.src=logo;image.hidden=false}});const fallback=$("#brandLogoFallback");if(fallback)fallback.hidden=true;const adminFallback=$("#adminLogoFallback");if(adminFallback)adminFallback.hidden=true}
  function applySiteSettings() {
    const settings = data.settings || {};
    const typography=settings.typography||{},safeFont=value=>/^[\w\s-]{2,60}$/.test(String(value||""))?String(value):"Arial";
    const fontLanguage=siteUiLanguage(),headingSelected=fontLanguage==='en'?(typography.headingEn||typography.heading):(typography.headingAr||typography.heading),bodySelected=fontLanguage==='en'?(typography.bodyEn||typography.body):(typography.bodyAr||typography.body);const headingChoice=window.RAF_FONT_CATALOG?.resolve(headingSelected),bodyChoice=window.RAF_FONT_CATALOG?.resolve(bodySelected);
    const headingFamily=headingChoice?.family||headingSelected||"Georgia",bodyFamily=bodyChoice?.family||bodySelected||"Arial";
    if(headingChoice)window.RAF_FONT_CATALOG.ensure(headingChoice.id).catch(()=>{});
    else window.RAF_FONT_CATALOG?.ensureFamily(headingFamily).catch(()=>{});
    if(bodyChoice)window.RAF_FONT_CATALOG.ensure(bodyChoice.id).catch(()=>{});
    else window.RAF_FONT_CATALOG?.ensureFamily(bodyFamily).catch(()=>{});
    document.documentElement.style.setProperty("--serif",'"'+safeFont(headingFamily)+'",serif');
    document.documentElement.style.setProperty("--sans",'"'+safeFont(bodyFamily)+'",sans-serif');
    document.documentElement.style.setProperty("--raf-heading-weight",String(headingChoice?.weight||700));
    document.documentElement.style.fontSize=(16*Math.min(1.35,Math.max(.85,Number(typography.scale)||1)))+"px";
    document.documentElement.style.setProperty("--ink",/^#[0-9a-f]{6}$/i.test(typography.textColor||"")?typography.textColor:"#2d2923");
    document.documentElement.style.setProperty("--muted",/^#[0-9a-f]{6}$/i.test(typography.mutedColor||"")?typography.mutedColor:"#746f68");
    document.body.style.lineHeight=String(Math.min(2.2,Math.max(1.2,Number(typography.lineHeight)||1.7)));
    document.body.style.letterSpacing=Math.min(.15,Math.max(-.03,Number(typography.letterSpacing)||0))+"em";
    if($("#heroTagline"))$("#heroTagline").textContent = data.tagline || "مكتبة أونلاين";
    $("#heroDescription").textContent = settings.description || "مساحة للقرّاء، أينما كانوا.";
    applyLocalizedBrand();
    const sections = ["trackOrder","weekly-deal","bestsellers","allBooksShelf","libraryCardStock","genre-romantic","genre-fantasy","genre-mystery","genre-crime","genre-horror","genre-satire","mood","services","tradeBooks","usedBooks","borrowBooks","pdfBooks","audioBooks","bookmarks","coffee","stickers","studyBooks","series","magazine","rafawyJourney","podcast","games","authors","team","libraryReviews","rentalRecommendations","readerRequests","bookClub","faq","giftCards","catalog"];
    const defaultSectionColors={"genre-romantic":"#f7e5e8","genre-fantasy":"#e6ebf7","genre-mystery":"#e7eeed","genre-crime":"#f0e8dc","genre-horror":"#e7e5ef","genre-satire":"#f6eee0",bookmarks:"#edf0e5",coffee:"#f2e9df",studyBooks:"#e8eef4",series:"#e9e5f1",team:"#edf1eb"};
    sections.forEach(id => {
      const element = $("#" + id);
      if(!element)return;
      element.hidden = (settings.sectionVisibility && settings.sectionVisibility[id] === false) || (id === "libraryCardStock" && window.RAF_LIBRARY_STOCK?.read().visibleBooks === false);
      let sectionEffect=(settings.sectionEffects && settings.sectionEffects[id]) || element.dataset.effect;if(id==="genre-romantic"&&sectionEffect==="petals")sectionEffect="hearts";if(id==="genre-horror"&&sectionEffect==="moon")sectionEffect="bats";element.dataset.effect=sectionEffect;
      element.style.setProperty("--section-tint",(settings.sectionColors&&settings.sectionColors[id])||defaultSectionColors[id]||"transparent");
      if(settings.sectionColors&&settings.sectionColors[id])element.dataset.sectionTint="custom";else if(defaultSectionColors[id])element.dataset.sectionTint="default";
    });
    const rail=$(".scroll-rail"),railSettings=settings.scrollRail||{};
    if(rail){rail.hidden=railSettings.enabled===false;rail.dataset.side=railSettings.side||"right";rail.dataset.motion=railSettings.motion||"smooth";}
    [".desktop-nav",".footer-map"].forEach(selector=>{
      $$(selector+" a[href]").forEach(link=>{
        const url=new URL(link.href,location.href),requested=url.searchParams.get("page")||url.hash.slice(1);
        const id=requested==="home"?"intro":requested;
        if(sections.includes(id))link.hidden=settings.sectionVisibility&&settings.sectionVisibility[id]===false;
      });
    });
    // The legacy category shelves are data providers for the catalog only.
    // Their old homepage blocks caused dozens of empty duplicate grids.
    document.querySelectorAll('#home section.genre-shelf').forEach(section=>{section.classList.add('raf-category-shelf-legacy');section.hidden=true});
    const main = $("#home");
    const order = settings.sectionOrder || [];
    order.forEach(id => { const element = $("#" + id); if (element) main.insertBefore(element, $("#customSections")); });
    renderCustomSections();
    order.forEach(id=>{const element=document.getElementById(id);if(element)main.insertBefore(element,$("#customSections"))});
    const headerConfig=settings.headerNavigation||{},hiddenHeader=new Set(headerConfig.hidden||[]),maxHeader=Math.max(1,Number(headerConfig.maxVisible)||6),headerLinks=$$(".desktop-nav a[href]");let shownHeader=0;headerLinks.forEach(link=>{const route=new URL(link.href,location.href).searchParams.get("page")||"home",visible=!hiddenHeader.has(route)&&shownHeader<maxHeader;link.hidden=!visible;if(visible)shownHeader++});const menuToggle=$("#menuToggle");if(menuToggle)menuToggle.title="المزيد من أقسام المكتبة";const floating=settings.floatingControls||{},musicDock=$(".music-dock"),podcastDock=$("#podcastDock"),contactDock=$(".social-hub");if(musicDock)musicDock.hidden=floating.music===false;if(podcastDock)podcastDock.hidden=floating.podcast===false;if(contactDock)contactDock.hidden=floating.contact===false;
    applyBrandPalette();
  }
  function normalizeSiteData(saved) {
    saved = saved || {};
    const seedProducts=Array.isArray(data.products)?data.products:[],seedAuthors=Array.isArray(data.authors)?data.authors:[],installDemoCatalog=!localStorage.getItem("el3rab-v2-demo-catalog-installed");
    data = {...data,...saved};
    data.brandIdentity={ar:{...brandIdentityDefaults.ar,...((saved.brandIdentity&&saved.brandIdentity.ar)||{})},en:{...brandIdentityDefaults.en,...((saved.brandIdentity&&saved.brandIdentity.en)||{})}};
    const migratedSeeds=seedProducts.filter(product=>/^(demo-borrow-|demo-hp-|demo-bookmark-|demo-coffee-|demo-study-)/.test(product.id));
    const knownProductIds=new Set((Array.isArray(data.products)?data.products:[]).map(product=>product.id));migratedSeeds.forEach(product=>{if(!knownProductIds.has(product.id)){data.products.push(product);knownProductIds.add(product.id)}});
    const seededById=new Map(seedProducts.map(product=>[product.id,product]));data.products.forEach(product=>{const seed=seededById.get(product.id);if(!product.sku&&seed&&seed.sku)product.sku=seed.sku});
    data.staff=Array.isArray(saved.staff)?saved.staff:(Array.isArray(data.staff)?data.staff:[]);
    data.categories=Array.from(new Set([...(Array.isArray(data.categories)?data.categories:[]),...(Array.isArray(saved.categories)?saved.categories:[]),...data.products.map(product=>product.category).filter(Boolean)]));
    data.products.forEach(product=>{if(/^demo-/.test(product.id)&&product.stockQuantity==null){const seed=seedProducts.find(item=>item.id===product.id);product.stockQuantity=seed&&seed.stockQuantity!=null?seed.stockQuantity:6}});
    if(installDemoCatalog){if(!Array.isArray(saved.products)||!saved.products.length)data.products=seedProducts;if(!Array.isArray(saved.authors)||!saved.authors.length)data.authors=seedAuthors}
    if(!localStorage.getItem("el3rab-v2-full-catalog-installed")){
      const products=new Map(seedProducts.map(product=>[product.id,product]));
      (Array.isArray(saved.products)?saved.products:[]).forEach(product=>products.set(product.id,{...products.get(product.id),...product}));
      data.products=Array.from(products.values());
      const authors=new Map(seedAuthors.map(author=>[author.name,author]));
      (Array.isArray(saved.authors)?saved.authors:[]).forEach(author=>authors.set(author.name,{...authors.get(author.name),...author}));
      data.authors=Array.from(authors.values());
      localStorage.setItem("el3rab-v2-full-catalog-installed","1");
    }
    if(!localStorage.getItem("el3rab-v2-stock-setup")){const defaults=new Map(seedProducts.map(product=>[product.id,product.stockQuantity]));data.products=data.products.map(product=>({...product,...(product.stockQuantity==null&&defaults.has(product.id)?{stockQuantity:defaults.get(product.id)}:{})}));localStorage.setItem("el3rab-v2-stock-setup","1");localStorage.setItem(dataKey,JSON.stringify(data))}
    data.settings = {
      ...siteDefaults.settings,
      ...(saved.settings || {}),
      sectionVisibility:{...siteDefaults.settings.sectionVisibility,...((saved.settings && saved.settings.sectionVisibility) || {})},
      sectionEffects:{...siteDefaults.settings.sectionEffects,...((saved.settings && saved.settings.sectionEffects) || {})},
      sectionColors:{...siteDefaults.settings.sectionColors,...((saved.settings && saved.settings.sectionColors) || {})},
      sectionOrder:Array.isArray(saved.settings && saved.settings.sectionOrder)?ensureBookShelfOrder(saved.settings.sectionOrder.includes("digital")?siteDefaults.settings.sectionOrder:[...(saved.settings.sectionOrder.includes("weekly-deal")?[]:["weekly-deal"]),...saved.settings.sectionOrder.filter(id=>id!=="digital"),...siteDefaults.settings.sectionOrder.filter(id=>!saved.settings.sectionOrder.includes(id))]):siteDefaults.settings.sectionOrder,
      customSections:mergeBookSectionDefinitions(saved.settings&&saved.settings.customSections,saved.settings&&saved.settings.deletedSectionIds),
      sectionMascots:{...siteDefaults.settings.sectionMascots,...((saved.settings&&saved.settings.sectionMascots)||{})},
      weeklyDeal:{...siteDefaults.settings.weeklyDeal,...((saved.settings&&saved.settings.weeklyDeal)||{}),bookIds:Array.isArray(saved.settings&&saved.settings.weeklyDeal&&saved.settings.weeklyDeal.bookIds)?saved.settings.weeklyDeal.bookIds.slice(0,3):["","",""]},
      social:{...siteDefaults.settings.social,...((saved.settings && saved.settings.social) || {})},
      faqs:Array.isArray(saved.settings&&saved.settings.faqs)?saved.settings.faqs:[],
      statuses:Object.fromEntries(Object.entries(siteDefaults.settings.statuses).map(([key,values])=>[key,Array.isArray(saved.settings&&saved.settings.statuses&&saved.settings.statuses[key])?saved.settings.statuses[key]:values])),
      rental:{...siteDefaults.settings.rental,...((saved.settings&&saved.settings.rental)||{})},
      trade:{...siteDefaults.settings.trade,...((saved.settings&&saved.settings.trade)||{})},usedMarketplace:{...siteDefaults.settings.usedMarketplace,...((saved.settings&&saved.settings.usedMarketplace)||{})},
      delivery:{...siteDefaults.settings.delivery,...((saved.settings&&saved.settings.delivery)||{})},
      bookClub:{...siteDefaults.settings.bookClub,...((saved.settings&&saved.settings.bookClub)||{})},
      headerNavigation:{...siteDefaults.settings.headerNavigation,...((saved.settings&&saved.settings.headerNavigation)||{}),hidden:Array.isArray(saved.settings&&saved.settings.headerNavigation&&saved.settings.headerNavigation.hidden)?saved.settings.headerNavigation.hidden:[]},floatingControls:{...siteDefaults.settings.floatingControls,...((saved.settings&&saved.settings.floatingControls)||{})},siteMapDescriptions:{...siteDefaults.settings.siteMapDescriptions,...((saved.settings&&saved.settings.siteMapDescriptions)||{})},siteMapVisibility:{...siteDefaults.settings.siteMapVisibility,...((saved.settings&&saved.settings.siteMapVisibility)||{})},siteMapOrder:Array.isArray(saved.settings&&saved.settings.siteMapOrder)?saved.settings.siteMapOrder:[],
      rafawyJourneyEntries:Array.isArray(saved.settings&&saved.settings.rafawyJourneyEntries)?saved.settings.rafawyJourneyEntries:[],rafawyJourneyLayout:saved.settings&&saved.settings.rafawyJourneyLayout||"wide",
      typography:{...siteDefaults.settings.typography,...((saved.settings&&saved.settings.typography)||{})},
      games:{...siteDefaults.settings.games,...((saved.settings&&saved.settings.games)||{}),allowed:{...siteDefaults.settings.games.allowed,...((saved.settings&&saved.settings.games&&saved.settings.games.allowed)||{})}},
      magazineEntries:Array.isArray(saved.settings&&saved.settings.magazineEntries)?saved.settings.magazineEntries:[],
      podcastEpisodes:Array.isArray(saved.settings&&saved.settings.podcastEpisodes)?saved.settings.podcastEpisodes:[],
      seriesCatalog:Array.isArray(saved.settings&&saved.settings.seriesCatalog)?saved.settings.seriesCatalog:[],
      readerAssistant:{...siteDefaults.settings.readerAssistant,...((saved.settings&&saved.settings.readerAssistant)||{})}
    };
    if(!localStorage.getItem("el3rab-v2-p19-trade-fee-migrated")){
      if([20,50].includes(Number(data.settings.trade?.pointsCost)))data.settings.trade.pointsCost=100;
      localStorage.setItem("el3rab-v2-p19-trade-fee-migrated","1");try{localStorage.setItem(dataKey,JSON.stringify(data))}catch(_){}
    }
    if(!localStorage.getItem("el3rab-v2-p6-policy-migrated")){
      if(Number(data.settings.delivery.metroMinFee)===40)data.settings.delivery.metroMinFee=45;
      if(Number(data.settings.trade.pointsCost)===20)data.settings.trade.pointsCost=50;
      localStorage.setItem("el3rab-v2-p6-policy-migrated","1");
      try{localStorage.setItem(dataKey,JSON.stringify(data))}catch(_){console.warn("Could not persist patch6 defaults")} 
    }
    data.commerce = {...siteDefaults.commerce,...(saved.commerce || {})};
    ["discounts","vouchers","giftCards"].forEach(key=>{if(!Array.isArray(data.commerce[key]))data.commerce[key]=[]});
    data.products = (Array.isArray(data.products)?data.products:[]).filter(product=>!starterProductIds.has(product.id));
    if(!localStorage.getItem("el3rab-v2-english-inventory-seeded")){const merged=new Map(data.products.map(product=>[product.id,product]));seedProducts.filter(product=>String(product.language||"").toLowerCase()==="en").forEach(seed=>{const current=merged.get(seed.id);if(!current)merged.set(seed.id,seed);else{const next={...current};if(["رومانسي","فانتازيا","غموض","جريمة","رعب","ساخر"].includes(next.category))next.category=seed.category;if(next.stockQuantity==null||next.stockQuantity==="")next.stockQuantity=seed.stockQuantity;if(seed.id==="demo-en-fantasy-1"&&next.workId!=="english-clockwork-garden")next.workId=seed.workId;merged.set(seed.id,next)}});data.products=Array.from(merged.values());localStorage.setItem("el3rab-v2-english-inventory-seeded","1")}
    if(!localStorage.getItem("el3rab-v2-english-catalog-v2")){const categoryNames={"رومانسي":"Romance","فانتازيا":"Fantasy","غموض":"Mystery","جريمة":"Crime","رعب":"Horror","ساخر":"Satire"};data.products.forEach((product,index)=>{if(String(product.language||"").toLowerCase()==="en"){if(categoryNames[product.category])product.category=categoryNames[product.category];if(product.stockQuantity==null||product.stockQuantity===""){const seed=seedProducts.find(item=>item.id===product.id);product.stockQuantity=seed&&seed.stockQuantity!=null?seed.stockQuantity:6}}});data.categories=[...new Set([...(data.categories||[]),"Romance","Fantasy","Mystery","Crime","Horror","Satire"])];localStorage.setItem("el3rab-v2-english-catalog-v2","1");localStorage.setItem(dataKey,JSON.stringify(data))}
    data.categories = Array.from(new Set(["الكل",...(Array.isArray(data.categories)?data.categories:[]),...data.products.map(product=>product.category).filter(Boolean)]));
    data.authors = (Array.isArray(data.authors)?data.authors:[]).filter(author=>!starterAuthorNames.has(author.name));
    data.tracks = Array.isArray(data.tracks)?data.tracks:[];
    const quoteKeys=new Set();
    data.dailyQuotes=(Array.isArray(data.dailyQuotes)?data.dailyQuotes:[]).map(quote=>({text:String(quote&&quote.text||"").trim(),source:String(quote&&quote.source||"").trim(),author:String(quote&&quote.author||"").trim(),page:quote&&quote.page?String(quote.page).trim():"",id:String(quote&&quote.id||""),category:String(quote&&quote.category||"arabic"),textAr:String(quote&&quote.textAr||"")})).filter(quote=>quote.text&&quote.source!=="نموذج للمعاينة"&&!quoteKeys.has(quoteKey(quote))&&quoteKeys.add(quoteKey(quote)));
    data.settings.payments={...siteDefaults.settings.payments,...((saved.settings&&saved.settings.payments)||{})};
    data.settings.scrollRail={...siteDefaults.settings.scrollRail,...((saved.settings&&saved.settings.scrollRail)||{})};
    if(installDemoCatalog){localStorage.setItem("el3rab-v2-demo-catalog-installed","1");localStorage.setItem(dataKey,JSON.stringify(data))}    // Persist the fully normalized snapshot, including defaults. Checkout must
    // not compare in-memory defaults against a raw hosted seed.
    try{localStorage.setItem(dataKey,JSON.stringify(data))}catch(_){}
  }
  let availableScenes = [];
  function applySceneFromStorage() {
    if (!availableScenes.length) return;
    const id = localStorage.getItem("el3rab-v2-scene-id") || "paper-morning";
    const scene = availableScenes.find(item=>item.id===id) || availableScenes[0];
    let custom={};try{custom=JSON.parse(localStorage.getItem("el3rab-v2-scene-overrides")||"{}")}catch(_){}
    document.body.dataset.scene=scene.id;document.body.dataset.pattern=scene.pattern;
    const colors={start:scene.start,end:scene.end,accent:scene.accent,card:scene.card,ink:scene.ink,muted:scene.muted,gold:scene.gold};
    Object.keys(colors).forEach(key=>document.body.style.setProperty("--scene-"+key,custom[key]||colors[key]));
    document.body.style.setProperty("--accent","color-mix(in srgb,var(--scene-accent,"+(custom.accent||scene.accent)+") 42%,var(--time-accent,#44635a) 58%)");
    document.body.style.setProperty("--card","color-mix(in srgb,var(--scene-card,"+(custom.card||scene.card)+") 42%,var(--time-card,#fffdf8) 58%)");
    document.body.style.setProperty("--gold",custom.gold||scene.gold);
    const oldCustom=localStorage.getItem("el3rab-v2-custom-color");
    if(oldCustom){document.body.style.setProperty("--custom-sky",oldCustom);document.body.style.setProperty("--scene-start",oldCustom);document.body.style.setProperty("--scene-end","color-mix(in srgb,"+oldCustom+" 42%, #ffffff)")}
    syncTextContrast();
  }
  function rgbBrightness(value){
    const match=String(value||"").match(/^#([0-9a-f]{6})$/i);if(!match)return null;
    const n=parseInt(match[1],16),channels=[n>>16,(n>>8)&255,n&255].map(channel=>{channel/=255;return channel<=.04045?channel/12.92:Math.pow((channel+.055)/1.055,2.4)});
    return (channels[0]*.2126+channels[1]*.7152+channels[2]*.0722)*255;
  }
  function syncTextContrast(){
    // Base the text on the actual theme *card* color, not the scene background.
    const computed=getComputedStyle(document.body);
    const cardBackground=(document.body.style.getPropertyValue("--time-card")||computed.getPropertyValue("--time-card")||computed.getPropertyValue("--scene-card")||"#fffdf8").trim();
    const brightness=rgbBrightness(cardBackground);
    const dark=(brightness!==null?brightness<48:document.body.dataset.theme==="night");
    const suggestedInk=(document.body.style.getPropertyValue("--time-ink")||"").trim();
    const suggestedMuted=(document.body.style.getPropertyValue("--time-muted")||"").trim();
    const brightText="#fffdf6",darkText="#171e28";
    const contrast=(a,b)=>{const aa=rgbBrightness(a),bb=rgbBrightness(b);if(aa===null||bb===null)return 0;const l1=Math.max(aa,bb)/255,l2=Math.min(aa,bb)/255;return(l1+.05)/(l2+.05)};
    const readable=(text,fallback)=>contrast(text,cardBackground)>=4.5?text:fallback;
    const fallback=dark?brightText:darkText;
    document.body.style.setProperty("--ink",readable(suggestedInk,fallback));
    document.body.style.setProperty("--muted",readable(suggestedMuted,dark?"#dce3ee":"#334350"));
    document.body.style.setProperty("--card",dark?"color-mix(in srgb,var(--scene-card,#18253b) 18%,var(--time-card,#18253b) 82%)":"color-mix(in srgb,var(--scene-card,#fffdf8) 18%,var(--time-card,#fffdf8) 82%)");
    applyBrandPalette();
  }
  function applyVisualPreferences(){
    const id=localStorage.getItem("el3rab-v2-design-id")||"classic-library";
    const design=availableDesigns.find(item=>item.id===id);
    document.body.dataset.design=design?design.id:"classic-library";
    document.body.dataset.designShape=design?design.shape:"classic";
    document.body.dataset.bgEffect=localStorage.getItem("el3rab-v2-background-effect")||"starfall";
  }
  // A visitor returning to an already-open tab must see *all* admin changes,
  // not just section layout changes (products, authors, offers, etc. also change).
  // This is same-origin browser synchronization; it does not replace a backend
  // for publishing edits across devices, browsers or production deployments.
  function refreshSiteAfterAdminVisit(rawOverride){
    try {
      const raw=typeof rawOverride==="string"?rawOverride:localStorage.getItem(dataKey);
      if(!raw||raw===lastSyncedSiteDataRaw)return false;
      const stored=JSON.parse(raw);
      if(!stored||typeof stored!=="object"||!stored.settings)return false;
      lastSyncedSiteDataRaw=raw;
      normalizeSiteData(stored);
      rafawyJourneyIndex=0;
      renderAll();
      refreshRuntimeSettings();
      navigateToPage(pageIdFromLocation(),{replace:true,scroll:false,series:currentSeriesName()});
      return true;
    }catch(error){console.warn("Unable to refresh the latest site settings",error);return false}
  }
  function syncAcrossTabs(event) {
    const message=event&&event.data?event.data:event;
    if(event && event.key===dataKey){refreshSiteAfterAdminVisit(event.newValue);return}
    if(event && ["el3rab-v2-scene-id","el3rab-v2-scene-overrides","el3rab-v2-custom-color"].includes(event.key)){applySceneFromStorage();return}
    if(event && ["el3rab-v2-design-id","el3rab-v2-background-effect"].includes(event.key)){applyVisualPreferences();return}
    if(event && event.key==="el3rab-v2-tracks"){customerTracks=readArray("el3rab-v2-tracks");renderTracks();return}
    if(event && event.key==="el3rab-v2-orders"){renderBestsellers();renderCart();return}
    if(channel && message && message.type==="scene"){applySceneFromStorage();return}
    if(channel && message && message.type==="visual-settings"){applyVisualPreferences();return}
    if(channel && message && message.type==="service-requests"){renderTradeListings();renderUsedMarketplace();renderAccount();return}
    if(channel && message && message.type==="site-data"){refreshSiteAfterAdminVisit()}
  }
  function renderCategories(){
    const host=$('#categoryRow');if(!host)return;
    host.dataset.sharedBookRibbon='catalog';
    const oldScroll=host.querySelector('.raf-book-ribbon-chips')?.scrollLeft||0;
    host.innerHTML=sharedBookRibbonMarkup(true);
    const strip=host.querySelector('.raf-book-ribbon-chips');if(strip)strip.scrollLeft=oldScroll;
  }
  function uniqueBookWorks(products){const order={"ورقي":0,"مدرسي":1,"كتاب صوتي":2,"PDF":3,"مستعمل":4,"رقمي":5},byWork=new Map();(products||[]).forEach(product=>{if(!isCatalogBook(product))return;const key=String(product.workId||product.id),existing=byWork.get(key);if(!existing||(order[product.type]??9)<(order[existing.type]??9))byWork.set(key,product)});return Array.from(byWork.values())}
  function filteredProducts() {
    const selectedSection=bookGenreRegistry().find(section=>section.id===activeBookSectionId);
    return uniqueBookWorks((data.products || []).filter(product => {
      const matchesCategory = !!selectedSection || activeCategory === 'الكل' || product.category === activeCategory;
      const matchesSection = !selectedSection || sectionOwnsBook(selectedSection,product);
      const text = [product.title, product.author, product.category,product.sku].join(" ").toLowerCase();
      return isCatalogBook(product) && matchesCatalogLanguage(product) && matchesCategory && matchesSection && (!searchTerm || text.includes(searchTerm.toLowerCase()));
    }));
  }
  // Task 100: compact standalone section pages (home shelves retain five cards).
  const rafPageIndexes=new Map();
  function pageMarkup(products,key,host){
    const size=10,total=Math.max(1,Math.ceil(products.length/size));
    const current=Math.min(total-1,Math.max(0,rafPageIndexes.get(key)||0));rafPageIndexes.set(key,current);
    const visible=products.slice(current*size,(current+1)*size);
    const nav=total>1?'<nav class="raf-section-pager" aria-label="صفحات المنتجات" data-raf-page-key="'+esc(key)+'"><button type="button" data-raf-page-dir="-1" '+(current===0?'disabled':'')+' aria-label="الصفحة السابقة">❮ السابق</button><span>صفحة '+(current+1)+' من '+total+' · '+products.length+' منتج</span><button type="button" data-raf-page-dir="1" '+(current===total-1?'disabled':'')+' aria-label="الصفحة التالية">التالي ❯</button></nav>':'';
    host.classList.toggle('raf-compact-grid',true);
    return visible.map(product=>bookCard(product,'')).join('')+nav;
  }
  function resetSectionPage(prefix){for(const key of rafPageIndexes.keys())if(key.startsWith(prefix))rafPageIndexes.delete(key)}
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-raf-page-dir]');if(!button)return;
    const nav=button.closest('[data-raf-page-key]');if(!nav)return;const key=nav.dataset.rafPageKey;
    rafPageIndexes.set(key,Math.max(0,(rafPageIndexes.get(key)||0)+Number(button.dataset.rafPageDir||0)));
    if(key.startsWith('catalog:'))renderCatalog();
    else if(key.startsWith('collection:'))renderCustomCollection(key.slice('collection:'.length));
    else if(key.startsWith('inventory:'))renderInventorySections();
    const target=document.querySelector('[data-raf-page-key="'+CSS.escape(key)+'"]');
    target?.closest('.section-shell')?.scrollIntoView({behavior:'smooth',block:'start'});
  });
  function renderCatalog() {
    const products = filteredProducts();
    const romance=activeCategory==="رومانسي"||activeCategory==="Romance",title=$("#catalogTitle"),mascot=$("#catalogMascot");
    const selectedSection=bookGenreRegistry().find(section=>section.id===activeBookSectionId);
    if(title)title.textContent=selectedSection?(activeCatalogLanguage==='en'?selectedSection.en:selectedSection.ar):(activeCategory==='الكل'||activeCategory==='All'?(activeCatalogLanguage==='en'?'All books':'كل الكتب'):activeCategory);
    if(mascot){mascot.hidden=!romance;mascot.innerHTML=romance?romanceArtMarkup(activeCategory,"catalog-heading"):""}
    $("#catalogGrid").innerHTML = products.length ? pageMarkup(products,'catalog:'+activeCatalogLanguage+':'+activeCategory+':'+(activeBookSectionId||'')+':'+(searchTerm||''),$("#catalogGrid")) : emptyBookSlots(8,"catalog-slot");
    $("#catalogCount").textContent = products.length;
    $("#noResults").hidden = products.length > 0;
    if (!products.length) $("#noResults").textContent = data.products.length ? "مفيش كتب في القسم ده لسه." : "أماكن الكتب جاهزة؛ هتظهر هنا لما تضيف أول كتاب من الإدارة.";
  }
  function renderBestsellers() {
    const sales = weeklySalesMap();
    const products = uniqueBookWorks([...(data.products || [])].filter(product=>isCatalogBook(product)&&matchesCatalogLanguage(product))).sort((a, b) => (sales ? (sales[b.id] || 0) - (sales[a.id] || 0) : (b.weeklySales || 0) - (a.weeklySales || 0))).slice(0, 4);
    $("#bestsellerGrid").innerHTML = products.length ? products.map((product, index) =>
      bookCard(product, ["الأول هذا الأسبوع", "من اختيارات القرّاء", "الأكثر طلبًا", "رفّ القرّاء"][index])
    ).join("") : emptyBookSlots(4,"bestseller-slot");
    $("#salesNote").textContent = products.length ? "تظهر المبيعات الفعلية بعد إضافة الكتب واستقبال الطلبات." : "مساحات الرف جاهزة؛ الكتب الأكثر مبيعًا هتظهر بعد إضافة الكتب والطلبات.";
  }
  function renderAuthors() {
    const tones = ["violet", "sand", "rose", "navy", "green"];
    const languageAuthors=new Set((data.products||[]).filter(matchesCatalogLanguage).map(product=>product.author));
    const allAuthors=(data.authors || []).filter(author=>languageAuthors.has(author.name)),authors=document.body.dataset.page==="authors"?allAuthors:allAuthors.slice(0,3);
    $("#authorStrip").innerHTML = authors.length ? authors.map((author, index) =>
      '<button class="author-card" data-author="' + esc(author.name) + '"><span class="author-seal seal-' +
      tones[index % tones.length] + '">' + esc(author.initials || author.name.slice(0, 1)) +
      '</span><strong>' + esc(author.name) + "</strong><small>" + esc(author.count || 0) + " كتب في الرفوف</small></button>"
    ).join("") : Array.from({length:5},()=>'<div class="author-slot" aria-hidden="true"><span></span><i></i><i></i></div>').join("");
  }
  function teamAvatar(member,index){
    if(member.image)return '<img class="team-portrait" src="'+esc(member.image)+'" alt="صورة '+esc(member.name)+'" loading="lazy">';
    const tones=[["#f0d6c7","#ad6554","#493947"],["#d7e4cf","#557764","#283c37"],["#e8d8b3","#95704c","#463b32"],["#d5dcef","#6575a2","#30364b"]],tone=tones[index%tones.length],initial=String(member.name||"ع").trim().slice(0,1);
    return '<span class="team-portrait team-avatar tone-'+index%tones.length+'" role="img" aria-label="صورة توضيحية لـ '+esc(member.name)+'"><svg viewBox="0 0 160 180" aria-hidden="true"><rect width="160" height="180" rx="24" fill="'+tone[0]+'"/><circle cx="80" cy="71" r="37" fill="'+tone[1]+'"/><path d="M26 180c3-39 24-62 54-62s51 23 54 62" fill="'+tone[2]+'"/><path d="M44 72c0-32 16-49 38-49 28 0 42 22 36 52-7-12-18-18-31-20-11 10-25 15-43 17" fill="'+tone[2]+'"/><text x="80" y="158" text-anchor="middle" font-size="18" font-family="Arial" fill="white">'+esc(initial)+'</text></svg></span>';
  }
  function renderTeam(){const host=$("#teamGrid"),virtual=readArray("el3rab-v2-virtual-mascots").map(x=>({name:x.name,role:"شخصية افتراضية",bio:"إحدى شخصيات مكتبة على الرف",image:x.image})),staff=[...(Array.isArray(data.staff)?data.staff:[]),...virtual];if(!host)return;host.innerHTML=staff.length?staff.map((member,index)=>'<article class="team-card">'+teamAvatar(member,index)+'<div class="team-card-copy"><span class="eyebrow"><i></i> '+esc(member.role||"فريق المكتبة")+'</span><h3>'+esc(member.name||"عضو الفريق")+'</h3><p>'+esc(member.bio||"يعمل مع فريق المكتبة على تجربة قراءة أجمل.")+'</p></div></article>').join(""):'<div class="manage-empty">يتعرف القراء على فريق المكتبة هنا؛ أضف أعضاء الفريق من لوحة الإدارة.</div>'}
  function applyBrandPalette(){const palette=data.settings&&data.settings.brandPalette,accent=palette&&/^#[0-9a-f]{6}$/i.test(palette.accent||"")?palette.accent:"";if(!accent){if(document.body.dataset.brandPalette==="true"){document.body.style.removeProperty("--accent");document.body.style.removeProperty("--gold")}document.body.dataset.brandPalette="false";document.body.style.removeProperty("--brand-accent");return}document.body.dataset.brandPalette="true";document.body.style.setProperty("--brand-accent",accent);document.body.style.setProperty("--accent",accent);document.body.style.setProperty("--gold",accent)}
  function seriesNames(){return Array.from(new Set([...(data.products||[]).filter(product=>isCatalogBook(product)&&matchesCatalogLanguage(product)).map(product=>String(product.series||"").trim()),...((data.settings&&data.settings.seriesCatalog)||[]).map(item=>String(item.name||"").trim())].filter(Boolean)))}
  function currentSeriesName(){return new URL(location.href).searchParams.get("series")||""}
  function renderSeriesSection(){
    const all=seriesNames(),selected=currentSeriesName(),shown=selected&&all.includes(selected)?[selected]:all,host=$("#seriesGrid");
    host.innerHTML=shown.length?shown.map((name,index)=>{
      const products=uniqueBookWorks((data.products||[]).filter(product=>isCatalogBook(product)&&matchesCatalogLanguage(product)&&String(product.series||"").trim()===name)),config=(data.settings.seriesCatalog||[]).find(item=>item.name===name)||{},seriesTracks=tracks.filter(track=>track.series===name&&track.status!=="rejected"),musicId=config.musicTrackId,chosenTrack=tracks.find(track=>track.id===musicId)||seriesTracks[0],trackIndex=chosenTrack?tracks.indexOf(chosenTrack):-1,seriesLink=pageHref("series")+"&series="+encodeURIComponent(name),displayName=siteUiLanguage()==="en"?(config.titleEn||name):name,effect=config.effect||"sparkle";
      if(!selected){const cover=config.cover?'<img src="'+esc(config.cover)+'" alt="غلاف سلسلة '+esc(name)+'" loading="lazy">':'<span class="series-cover-fallback" aria-hidden="true">✦</span>';return '<a class="series-cover-card" data-open-series="'+esc(name)+'" href="'+seriesLink+'" data-series-effect="'+esc(effect)+'">'+cover+'<span class="series-cover-shade"></span><span class="series-cover-copy"><small>سلسلة · '+products.length+' كتب</small><strong>'+esc(displayName)+'</strong><b>افتح السلسلة</b></span></a>'}
      const orderMode=config.orderMode==="release"?"release":"reading";const ordered=products.slice().sort(orderMode==="release"?((a,b)=>{const da=Date.parse(a.releaseDate||a.publishedAt||a.releaseAt||"")||0,db=Date.parse(b.releaseDate||b.publishedAt||b.releaseAt||"")||0;if(da&&db&&da!==db)return da-db;return products.indexOf(a)-products.indexOf(b)}):((a,b)=>{const x=Number(a.seriesOrder)||Infinity,y=Number(b.seriesOrder)||Infinity;return x-y}));const zigzag=config.layout!=="grid";const cards=ordered.length?ordered.map((product,i)=>zigzag?'<div class="raf-series-node"><span class="raf-series-step" aria-label="ترتيب القراءة ' + (Number(product.seriesOrder)||i+1) + '">'+(Number(product.seriesOrder)||i+1)+'</span>'+bookCard(product,"")+'</div>':bookCard(product,"")).join(""):emptyBookSlots(3,"series-slot"),trackButton=trackIndex>=0?'<button class="button button-soft" type="button" data-series-play="'+esc(chosenTrack.id)+'" aria-pressed="false">♫ شغّل موسيقى السلسلة · '+esc(chosenTrack.title||"موسيقى السلسلة")+'</button><audio class="series-independent-audio" data-series-audio preload="none" hidden></audio>':'<p class="demo-note">أضف موسيقى لهذه السلسلة من الإدارة لتشغيلها هنا.</p>';
      return '<article class="series-detail-card" data-series-effect="'+esc(effect)+'"><div class="series-detail-cover">'+(config.cover?'<img src="'+esc(config.cover)+'" alt="غلاف '+esc(name)+'">':'<span aria-hidden="true">✦</span>')+'</div><div class="series-detail-copy"><span class="eyebrow"><i></i> السلسلة '+(index+1)+'</span><h3>'+esc(displayName)+'</h3><p>'+products.length+' كتابًا في السلسلة</p>'+trackButton+'</div><div class="book-grid '+(zigzag?"raf-series-zigzag":"")+'">'+cards+'</div></article>';
    }).join(""):'<div class="series-cover-empty">أضف كتبًا وحدد اسم السلسلة من لوحة الإدارة لملء هذا الرف.</div>';
    $("#seriesSectionTitle").textContent=selected&&shown.length?"سلسلة "+selected:"السلاسل";$("#seriesBackLink").hidden=!selected;if(selected&&shown.length)$("#seriesBackLink").href=pageHref("series");
  }
  function renderMagazine(){
    const host=$("#magazineGrid"),items=data.settings&&data.settings.magazineEntries||[];if(!host)return;
    host.innerHTML=items.length?items.map(item=>'<button class="magazine-card" type="button" data-magazine-item="'+esc(item.id)+'" aria-label="افتح '+esc(item.title||"صورة المجلة")+'"><img src="'+esc(item.image||"")+'" alt="'+esc(item.title||"من مجلة المكتبة")+'" loading="lazy"><span class="magazine-card-copy"><strong>'+esc(item.title||"")+'</strong><small>'+esc(item.description||"")+'</small></span></button>').join(""):'<div class="magazine-empty">صور ومقالات المكتبة ستظهر هنا بعد إضافتها من الإدارة.</div>';
  }
  let rafawyJourneyIndex=0,rafawyJourneyObjectUrl="",rafawyJourneyTimer=0,rafawyJourneyRenderId=0;
  // Legacy patches saved the library mascot in the image field for otherwise empty stops.
  // An actual uploaded image (including a data: URL) is never treated as a placeholder.
  function rafJourneyIsPlaceholderImage(source){
    const normalized=String(source||"").trim().replace(/[?#].*$/,"").replace(/^\/+/,"");
    return !normalized||/^(?:assets\/)?rafawy-mascot\.png$/i.test(normalized);
  }
  function rafawyJourneyItems(){
    // Ignore truly empty legacy stops on the public site, but don't mutate saved data.
    return (Array.isArray(data.settings?.rafawyJourneyEntries)?data.settings.rafawyJourneyEntries:[])
      .filter(item=>item&&typeof item==='object'&&[
        item.titleAr,item.titleEn,item.descriptionAr,item.descriptionEn,item.media,
        rafJourneyIsPlaceholderImage(item.image)?"":item.image
      ].some(value=>String(value||"").trim()));
  }
  function moveRafawyJourney(direction){
    const length=rafawyJourneyItems().length;if(!length)return;
    rafawyJourneyIndex=(rafawyJourneyIndex+direction+length)%length;
    renderRafawyJourney();
  }
  async function renderRafawyJourney(){
    const renderId=++rafawyJourneyRenderId;
    window.clearTimeout(rafawyJourneyTimer);
    rafawyJourneyTimer=0;
    if(rafawyJourneyObjectUrl){URL.revokeObjectURL(rafawyJourneyObjectUrl);rafawyJourneyObjectUrl="";}
    const stage=$("#rafawyJourneyStage"),host=$("#rafawyJourneySlide"),dots=$("#rafawyJourneyDots"),items=rafawyJourneyItems();
    if(!stage||!host)return;
    stage.dataset.layout=data.settings.rafawyJourneyLayout||"wide";
    const english=document.documentElement.lang==="en",section=$("#rafawyJourney");
    $("#rafawyJourneyTitle").innerHTML=english?"Rafawy <em>Journey</em>":"رحلة <em>رفاوي</em>";
    if(section){section.dataset.section=english?"Rafawy Journey":"رحلة رفاوي";section.dataset.journeyEmpty=items.length?"false":"true";}
    if(!items.length){
      host.innerHTML='<div class="journey-empty">'+(english?"Rafawy journey stops will appear here after adding them from Management.":"محطات رحلة رفاوي ستظهر هنا بعد إضافتها من الإدارة.")+'</div>';
      $("#rafawyJourneyPrev").hidden=true;$("#rafawyJourneyNext").hidden=true;if(dots)dots.innerHTML="";
      return;
    }
    rafawyJourneyIndex=Math.max(0,Math.min(rafawyJourneyIndex,items.length-1));
    const item=items[rafawyJourneyIndex],title=english?(item.titleEn||item.titleAr):(item.titleAr||item.titleEn),description=english?(item.descriptionEn||item.descriptionAr):(item.descriptionAr||item.descriptionEn),mediaType=String(item.mediaType||"");
    const isVideo=!!item.media&&mediaType.startsWith("video");
    // Older builds wrote the mascot URL when no picture was provided. Treat that
    // synthetic fallback as no picture, without deleting any saved station data.
    const picture=String(item.image||"").trim();
    const hasPicture=!rafJourneyIsPlaceholderImage(picture);
    const poster=hasPicture?esc(picture):"";
    const visual=isVideo?'<video class="journey-media journey-video-cover" controls playsinline webkit-playsinline muted autoplay disableRemotePlayback preload="metadata"'+(poster?' poster="'+poster+'"':'')+' data-journey-media="'+esc(item.media)+'" aria-label="'+esc(title||"رحلة رفاوي")+'"></video>':poster?'<img src="'+poster+'" alt="'+esc(title||"رحلة رفاوي")+'">':'';
    host.innerHTML='<figure'+(!visual?' class="journey-text-only"':'')+'>'+visual+'<figcaption><span>'+(rafawyJourneyIndex+1)+' / '+items.length+'</span><h3>'+esc(title||"")+'</h3><p>'+esc(description||"")+'</p></figcaption></figure>'+(item.media&&!isVideo?'<audio class="journey-media" controls data-journey-media="'+esc(item.media)+'"></audio>':'');
    $("#rafawyJourneyPrev").hidden=items.length<2;$("#rafawyJourneyNext").hidden=items.length<2;
    if(dots)dots.innerHTML=items.length>1?items.map((entry,i)=>'<button type="button" class="journey-dot'+(i===rafawyJourneyIndex?' is-active':'')+'" data-journey-dot="'+i+'" aria-label="'+(english?'Show stop ':'اعرض المحطة ')+(i+1)+'" aria-current="'+(i===rafawyJourneyIndex?'true':'false')+'"></button>').join(""):"";
    const mediaElement=host.querySelector("[data-journey-media]");
    if(mediaElement){
      let source=item.media;
      if(String(source).startsWith("media:")){
        try{
          if(!window.EL3RAB_MEDIA)throw new Error("unavailable");
          const blob=await window.EL3RAB_MEDIA.get(String(source).slice(6));
          if(renderId!==rafawyJourneyRenderId)return;
          if(!blob)throw new Error("missing");
          rafawyJourneyObjectUrl=URL.createObjectURL(blob);source=rafawyJourneyObjectUrl;
        }catch(_){source="";}
      }
      if(renderId!==rafawyJourneyRenderId)return;
      if(source){
        mediaElement.src=source;
        if(isVideo){
          // Browsers permit autoplay while muted; readers can unmute with native controls.
          let fallback=window.setTimeout(()=>{
            if(renderId!==rafawyJourneyRenderId)return;
            const warning=document.createElement('small');warning.className='journey-video-warning';
            warning.textContent=english?'Video is not loading. Use the arrows to continue.':'الفيديو لم يُحمّل. استخدم الأسهم للانتقال.';
            mediaElement.insertAdjacentElement('afterend',warning);
            if(items.length>1)rafawyJourneyTimer=window.setTimeout(()=>moveRafawyJourney(1),5000);
          },9000);
          const cancelFallback=()=>{clearTimeout(fallback);fallback=0};
          mediaElement.addEventListener('playing',cancelFallback,{once:true});
          mediaElement.addEventListener('error',()=>{clearTimeout(fallback);if(items.length>1&&renderId===rafawyJourneyRenderId)rafawyJourneyTimer=window.setTimeout(()=>moveRafawyJourney(1),5000)},{once:true});
          if(items.length>1)mediaElement.addEventListener('ended',()=>{cancelFallback();if(renderId===rafawyJourneyRenderId)moveRafawyJourney(1)},{once:true});
          const started=mediaElement.play();if(started?.catch)started.catch(()=>{
            // A manual Play button remains; do not block the entire carousel.
            if(!fallback&&items.length>1&&renderId===rafawyJourneyRenderId)rafawyJourneyTimer=window.setTimeout(()=>moveRafawyJourney(1),9000);
          });
        }
      }else{
        mediaElement.remove();
        if(items.length>1)rafawyJourneyTimer=window.setTimeout(()=>moveRafawyJourney(1),5000);
      }
    }
    // Images and audio slides advance after five seconds. Videos advance after playback ends.
    if(!isVideo&&items.length>1)rafawyJourneyTimer=window.setTimeout(()=>moveRafawyJourney(1),5000);
  }
  const podcastPositionKey="el3rab-v2-podcast-position",podcastEpisodeKey="el3rab-v2-podcast-episode";
  function renderPodcast(){
    const items=data.settings&&data.settings.podcastEpisodes||[],list=$("#podcastEpisodeList"),mini=$("#podcastMiniList");if(!list||!mini)return;
    const episodeCard=item=>'<article class="podcast-episode-card"><div><span class="eyebrow">حلقة من بودكاست المكتبة</span><h3>'+esc(item.title||"حلقة جديدة")+'</h3><p>'+esc(item.description||"")+'</p></div><button type="button" class="button button-soft" data-play-podcast="'+esc(item.id)+'">استمع للحلقة</button></article>';
    list.innerHTML=items.length?items.map(episodeCard).join(""):'<div class="podcast-empty">الحلقات ستظهر هنا بعد إضافتها من الإدارة.</div>';mini.innerHTML=items.length?items.map(item=>'<button type="button" class="podcast-mini-item" data-play-podcast="'+esc(item.id)+'"><span>▶</span><span><strong>'+esc(item.title||"حلقة")+'</strong><small>'+esc(item.description||"")+'</small></span></button>').join(""):'<p class="podcast-empty">مفيش حلقات مضافة لسه.</p>';
  }
  async function playPodcast(episode){
    if(!episode)return;const audio=$("#podcastAudio");let src=String(episode.source||"");
    if(src.startsWith("media:")){try{const blob=await window.EL3RAB_MEDIA.get(src.slice(6));if(!blob)throw new Error("missing");if(audio.dataset.objectUrl)URL.revokeObjectURL(audio.dataset.objectUrl);audio.dataset.objectUrl=URL.createObjectURL(blob);src=audio.dataset.objectUrl}catch(_){toast("ملف الحلقة غير موجود في مخزن هذا المتصفح.");return}}
    if(!/^https?:\/\//i.test(src)&&!src.startsWith("blob:")){toast("رابط الحلقة غير صالح.");return}
    const previous=localStorage.getItem(podcastEpisodeKey);if(previous!==episode.id){audio.pause();audio.src=src;localStorage.setItem(podcastEpisodeKey,episode.id);localStorage.setItem(podcastPositionKey,"0")}else if(audio.src!==src)audio.src=src;
    $("#podcastNowTitle").textContent=episode.title||"بودكاست المكتبة";$("#podcastPlayerPanel").hidden=false;$("#podcastToggle").setAttribute("aria-expanded","true");
    audio.onloadedmetadata=()=>{if(localStorage.getItem(podcastEpisodeKey)===episode.id){const position=Number(localStorage.getItem(podcastPositionKey))||0;if(position>0&&position<audio.duration)audio.currentTime=position}};
    try{await audio.play()}catch(_){toast("اضغط تشغيل داخل المشغل لبدء الحلقة.")}updateFloatingClose();
  }
  function setupMagazinePodcast(){
    const dialog=$("#magazineViewDialog");$("#magazineGrid").addEventListener("click",event=>{const card=event.target.closest("[data-magazine-item]");if(!card)return;const item=(data.settings.magazineEntries||[]).find(entry=>entry.id===card.dataset.magazineItem);if(!item)return;if(item.link&&/^https?:\/\//i.test(item.link)){window.open(item.link,"_blank","noopener,noreferrer");return}$("#magazineViewImage").src=item.image;$("#magazineViewImage").alt=item.title||"مجلة المكتبة";$("#magazineViewCaption").textContent=(item.title?item.title+" · ":"")+(item.description||"");dialog.showModal();updateFloatingClose()});
    $("#magazineViewClose").addEventListener("click",()=>dialog.close());dialog.addEventListener("close",updateFloatingClose);dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close()});
    const toggle=$("#podcastToggle"),panel=$("#podcastPlayerPanel"),audio=$("#podcastAudio");toggle.addEventListener("click",()=>{panel.hidden=!panel.hidden;if(!panel.hidden)$("#musicPanel").hidden=true;toggle.setAttribute("aria-expanded",String(!panel.hidden));updateFloatingClose()});$("#podcastDockOpen").addEventListener("click",()=>{panel.hidden=false;$("#musicPanel").hidden=true;toggle.setAttribute("aria-expanded","true");updateFloatingClose()});$("#podcastClose").addEventListener("click",()=>{panel.hidden=true;toggle.setAttribute("aria-expanded","false");updateFloatingClose()});
    document.addEventListener("click",event=>{const button=event.target.closest("[data-play-podcast]");if(!button)return;const episode=(data.settings.podcastEpisodes||[]).find(item=>item.id===button.dataset.playPodcast);playPodcast(episode)});
    audio.addEventListener("timeupdate",()=>{localStorage.setItem(podcastPositionKey,String(audio.currentTime||0))});audio.addEventListener("ended",()=>localStorage.setItem(podcastPositionKey,"0"));
    const savedId=localStorage.getItem(podcastEpisodeKey),savedEpisode=(data.settings.podcastEpisodes||[]).find(item=>item.id===savedId);if(savedEpisode){$("#podcastNowTitle").textContent=savedEpisode.title||"بودكاست المكتبة";const restore=()=>{const position=Number(localStorage.getItem(podcastPositionKey))||0;if(position>0&&position<audio.duration)audio.currentTime=position};let source=savedEpisode.source;if(String(source).startsWith("media:")){window.EL3RAB_MEDIA.get(String(source).slice(6)).then(blob=>{if(blob){audio.src=URL.createObjectURL(blob);audio.addEventListener("loadedmetadata",restore,{once:true})}}).catch(()=>{})}else if(/^https?:\/\//i.test(source)){audio.src=source;audio.addEventListener("loadedmetadata",restore,{once:true})}}
    $("#rafawyJourneyPrev").addEventListener("click",()=>moveRafawyJourney(-1));
    $("#rafawyJourneyNext").addEventListener("click",()=>moveRafawyJourney(1));
    $("#rafawyJourneyDots").addEventListener("click",event=>{const dot=event.target.closest("[data-journey-dot]");if(!dot)return;const index=Number(dot.dataset.journeyDot);if(!Number.isInteger(index)||index<0||index>=rafawyJourneyItems().length)return;rafawyJourneyIndex=index;renderRafawyJourney()});
    document.addEventListener("el3rab-language-change",()=>{renderCustomSections();renderRafawyJourney()});
  }
  const readerGameNames={tictactoe:"تيك تاك تو",snake:"الثعبان",ludo:"لودو",siga:"سيجا",memory:"لعبة الذاكرة",merge2048:"2048",wordScramble:"رتّب الكلمة",connect4:"أربعة على خط"};
  let activeReaderGame="",readerGameState=null,readerSnakeTimer=0,readerGameClock=0,readerGameSecondsLeft=0,readerGameTimedOut=false;
  const versusGameIds=new Set(['tictactoe','connect4','siga']);
  function updateReaderGameOptions(){
    const options=$('#readerGameOptions'),mode=$('#readerGameMode'),replay=$('#readerGameReplay');
    if(!options||!readerGameState)return;
    options.hidden=!versusGameIds.has(activeReaderGame);
    mode.value=readerGameState.mode||'duo';
    if(replay)replay.hidden=!(readerGameState.matchFinished||((readerGameState.finished||readerGameState.rewarded)&&activeReaderGame!=='siga'));
    const rounds=$('#readerGameRounds'),next=$('#readerGameNextRound');
    if(rounds){rounds.closest('label').hidden=activeReaderGame!=='siga';rounds.value=String(readerGameState.sigaRounds||1)}
    if(next)next.hidden=activeReaderGame!=='siga'||!readerGameState.finished||readerGameState.matchFinished;
  }
  // بند 59: بعد التعادل تبدأ الجولة اللي بعدها على طول، والبداية تروح للطرف التاني.
  function drawNextTicTacToe(){
    const s=readerGameState;if(!s)return;
    const starter=s.cells.length?((s.startTurn==='X')?'O':'X'):'X';
    const prevStarter=s.startTurn||'X';
    s.startTurn=(prevStarter==='X')?'O':'X';
    s.cells=Array(9).fill('');
    s.finished=false;s.selected=null;s.matchFinished=false;
    s.turn=s.startTurn;
    readerGameSetStatus('تعادل! الجولة الجديدة بدأت على طول، والبداية للاعب '+s.startTurn+'.');
    renderReaderGame();
    if(s.mode==='solo'&&s.turn==='O'){setTimeout(function(){const aiIndex=window.RAF_GAME_AI.ticTacToeMove(s.cells,'O','X');if(aiIndex>=0){s.cells[aiIndex]='O';s.turn='X';renderReaderGame()}},420)}
  }

  function gameResult(winner,aiMode){
    const state=readerGameState;state.finished=true;
    if(aiMode){
      if(winner==='human'){readerGameSetStatus('فزت على الكمبيوتر!');awardReaderGame();}
      else readerGameSetStatus(winner==='ai'?'الكمبيوتر فاز. تقدر تعيد اللعب.':'تعادل. جرّب جولة تانية.');
    }else readerGameSetStatus('فاز اللاعب '+winner+'! إعادة اللعب متاحة.');
  }

  function completeSigaRound(winner){
    const s=readerGameState;if(!s||s.finished)return;
    s.finished=true;s.sigaScore[winner]=(s.sigaScore[winner]||0)+1;
    const target=Math.ceil((s.sigaRounds||1)/2),champion=s.sigaScore[winner]>=target||s.sigaRound>=s.sigaRounds;
    s.matchFinished=champion;
    if(champion){
      if(s.mode==='solo'){if(winner==='X'){readerGameSetStatus('مبروك! فزت بمباراة السيجا.');awardReaderGame()}else readerGameSetStatus('الكمبيوتر فاز بمباراة السيجا. جرّب مجددًا.');}
      else readerGameSetStatus('فاز اللاعب '+winner+' بمباراة السيجا.');
    }else readerGameSetStatus('انتهت الجولة '+s.sigaRound+' لصالح '+(s.mode==='solo'&&winner==='O'?'الكمبيوتر':winner)+'، اضغط الجولة التالية.');
  }
  function nextSigaRound(){
    const s=readerGameState;if(activeReaderGame!=='siga'||!s||!s.finished||s.matchFinished)return;
    s.sigaRound++;s.cells=Array(9).fill('');s.placed={X:0,O:0};s.selected=-1;s.finished=false;s.turn='X';
    readerGameSetStatus('الجولة '+s.sigaRound+' من '+s.sigaRounds);renderReaderGame();
  }
  function performSigaMove(s,own,index){
    // The selected piece belongs to the current player until a valid target is chosen.
    const engine=window.RAF_SIGA_P122;
    if(engine?.move)return engine.move(s,own,index);
    if(!Number.isInteger(index)||index<0||index>8)return false;
    if(s.placed[own]<3){if(s.cells[index])return false;s.cells[index]=own;s.placed[own]++;return true;}
    if(s.selected<0){if(s.cells[index]!==own)return false;s.selected=index;return false;}
    if(s.cells[index]===own){s.selected=index;return false;}
    if(s.cells[index]||s.cells[s.selected]!==own)return false;
    s.cells[s.selected]='';s.cells[index]=own;s.selected=-1;return true;
  }
  function renderGames(){
    const host=$("#gamesGrid"),section=$("#games"),config=data.settings&&data.settings.games||{},allowed=config.allowed||{};if(!host||!section)return;
    section.hidden=config.enabled===false||(data.settings.sectionVisibility||{}).games===false;
    const tier=window.RAF_GAME_TIER_P115?.resolve(currentCustomer()?.id,config)||config;$("#gamesIntro").textContent="مكافأة الفوز "+(Number(config.winReward)||0)+" نقطة · الحد اليومي "+(Number(tier.dailyPointCap)||0)+" نقطة للحساب"+(tier.dailyPlayLimit?" · "+tier.dailyPlayLimit+" جولة يوميًا":"")+(tier.planName?" · مزايا باقة "+tier.planName:"")+".";
    const icons={tictactoe:"✕",snake:"🐍",ludo:"🎲",siga:"♟",memory:"◈",merge2048:"▦",wordScramble:"Aa",connect4:"●"};
    const enabled=Object.keys(readerGameNames).filter(id=>allowed[id]!==false);
    const legacy=enabled.map(id=>'<button type="button" class="reader-game-card" data-open-reader-game="'+id+'"><span>'+icons[id]+'</span><strong>'+readerGameNames[id]+'</strong><small>لعبة محلية</small></button>');
    const demos=[['09','puzzle','بازل غلاف الكتاب'],['10','difference','اكتشف الاختلافات'],['11','typing','سباق الكتابة'],['12','letters','صيد الحروف'],['15','sequence','ترتيب أحداث القصة'],['16','maze','متاهة المكتبة']];
    const demoCards=demos.map(([n,id,title])=>'<a class="reader-game-card" data-raf-game-direct="'+id+'" href="raf-arcade-p115.html?game='+id+'"><span>'+n+'</span><strong>'+title+'</strong><small>تجربة مستقلة · بلا نقاط عضوية</small></a>');
    const specialist=['<a class="reader-game-card" href="raf-game18.html"><span>18</span><strong>لعبة رحلة رفاوي</strong><small>مغامرات واختيارات</small></a>','<a class="reader-game-card" href="raf-game20.html"><span>20</span><strong>كنز الأرفف</strong><small>نسخة تجريبية</small></a>'];
    const quick=[['mem','ذاكرة الكتب'],['quiz','من الكاتب؟'],['type','سرعة الكتابة'],['prov','كمّل المثل'],['ord','رتّب الأحداث'],['daily','تحدي النهارده']];
    const quickCards=quick.map(([tab,title])=>'<a class="reader-game-card" target="_blank" rel="noopener" href="raf-play?embedded=1&tab='+tab+'"><span>⚡</span><strong>'+title+'</strong><small>لعبة سريعة</small></a>');
    const planned=['<a class="reader-game-card" href="raf-game17.html"><span>17</span><strong>بنّاء المكتبة</strong><small>ابني مكتبتك و بيع للزباين</small></a>'];
    host.innerHTML=[...legacy,...demoCards,...quickCards,...specialist,...planned].join("")||'<p class="games-empty">الألعاب متوقفة حاليًا من لوحة الإدارة.</p>';
  }
  function readerGameSetStatus(message){$("#readerGameStatus").textContent=message}
  function readerGameShuffle(items){for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]]}return items}
  function gameSpecificReward(cfg){const override=cfg.perGame&&cfg.perGame[activeReaderGame];return override&&override.points!==null&&override.points!==undefined&&override.points!==""?Math.max(0,Math.min(100,Number(override.points)||0)):(Number(cfg.winReward)||0)}
  function readerGameScore(){const cfg=data.settings.games||{},account=currentCustomer(),day=new Date().toISOString().slice(0,10),key=account?"el3rab-v2-game-points:"+account.id+":"+day:"",used=key?Number(localStorage.getItem(key)||0):0;const tier=window.RAF_GAME_TIER_P115?.stats(account?.id,activeReaderGame,cfg)||{dailyPointCap:Number(cfg.dailyPointCap)||0};$("#readerGameScore").textContent="مكافأة الفوز: "+gameSpecificReward(cfg)+" · رصيد اليوم: "+used+" / "+tier.dailyPointCap+(account?" نقطة":" · سجّل الدخول لحفظ النقاط")+(tier.dailyPlayLimit?" · الجولات "+tier.usedTotal+"/"+tier.dailyPlayLimit:"")+(tier.dailyPerGameLimit?" · هذه اللعبة "+tier.usedGame+"/"+tier.dailyPerGameLimit:"")+(readerGameClock&&readerGameSecondsLeft>0?" · المتبقي: "+readerGameSecondsLeft+" ثانية":"")}
  function awardReaderGame(){
    if(!readerGameState||readerGameState.rewarded||readerGameTimedOut)return;readerGameState.rewarded=true;const account=currentCustomer(),cfg=data.settings.games||{};
    if(!account){readerGameSetStatus("فزت! سجّل الدخول قبل اللعب التالي لتحفظ نقاطك في حسابك.");return}
    const day=new Date().toISOString().slice(0,10),key="el3rab-v2-game-points:"+account.id+":"+day,used=Number(localStorage.getItem(key)||0),cap=Math.max(0,Number(window.RAF_GAME_TIER_P115?.resolve(account.id,cfg).dailyPointCap??cfg.dailyPointCap)||0),reward=gameSpecificReward(cfg),earned=Math.min(reward,Math.max(0,cap-used));
    if(earned){localStorage.setItem(key,String(used+earned));savePoints(readPoints()+earned);readerGameSetStatus("مبروك! كسبت "+earned+" نقطة.")}else readerGameSetStatus("فزت، لكنك وصلت للحد اليومي للنقاط.");readerGameScore();
  }
  const gameWinningLines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  function gameThreeWinner(cells){for(const line of gameWinningLines)if(cells[line[0]]&&line.every(index=>cells[index]===cells[line[0]]))return cells[line[0]];return""}
  function gameFourWinner(board){for(let y=0;y<6;y++)for(let x=0;x<7;x++){const token=board[y*7+x];if(!token)continue;for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){let win=true;for(let step=1;step<4;step++){const nx=x+dx*step,ny=y+dy*step;if(nx<0||nx>=7||ny<0||ny>=6||board[ny*7+nx]!==token){win=false;break}}if(win)return token}}return""}
  function renderReaderGame(){
    if(!readerGameState)return;const s=readerGameState,host=$("#readerGameBoard"),id=activeReaderGame;readerGameScore();updateReaderGameOptions();
    if(id==="tictactoe"||id==="siga"){
      host.innerHTML='<div class="game-board-3">'+s.cells.map((cell,index)=>'<button type="button" class="'+(cell?'is-'+cell.toLowerCase():'')+(s.selected===index?' is-selected':'')+(gameThreeWinner(s.cells)===cell&&cell?' is-winning':'')+'" data-game-cell="'+index+'" aria-label="مربع '+(index+1)+'">'+esc(cell||"")+'</button>').join("")+'</div><p class="game-turn">'+(id==="siga"?'الجولة '+s.sigaRound+'/'+s.sigaRounds+' · X '+s.sigaScore.X+' - O '+s.sigaScore.O+' · '+(s.placed.X<3||s.placed.O<3?'مرحلة وضع القطع':'مرحلة التحريك')+' · '+(s.mode==='solo'?'ضد الكمبيوتر':'لاعبان على نفس الجهاز')+' · ':'')+"الدور: "+s.turn+"</p>";
    }else if(id==="connect4")host.innerHTML='<div class="connect-four">'+Array.from({length:7},(_,col)=>'<button type="button" class="connect-column" data-game-column="'+col+'" aria-label="عمود '+(col+1)+'"><span>↓</span>'+Array.from({length:6},(_,row)=>'<i class="'+(s.board[row*7+col]?"token-"+s.board[row*7+col].toLowerCase():"")+'"></i>').join("")+'</button>').join("")+'</div><p class="game-turn">الدور: '+(s.turn==="R"?"الأحمر":"الأصفر")+' · '+(s.mode==='solo'?'ضد الكمبيوتر':'لاعبان على نفس الجهاز')+'</p>';
    else if(id==="memory")host.innerHTML='<div class="memory-grid">'+s.cards.map((card,index)=>'<button type="button" data-memory-card="'+index+'" class="'+(card.open||card.matched?"is-open":"")+(card.matched?" is-matched":"")+'" aria-label="'+(card.open||card.matched?'بطاقة '+esc(card.face):'بطاقة مخفية')+'">'+(card.open||card.matched?esc(card.face):"؟")+'</button>').join("")+'</div><p>الأزواج: '+s.matches+' / 8</p>';
    else if(id==="wordScramble")host.innerHTML='<div class="word-game"><p>رتّب الحروف:</p><div class="raf-word-tiles" aria-label="الحروف المطلوب ترتيبها">'+Array.from(s.scrambled).map(letter=>'<span class="raf-word-tile">'+esc(letter)+'</span>').join('')+'</div><form id="wordGameForm"><input name="answer" autocomplete="off" placeholder="اكتب الكلمة" required><button type="submit">تحقق</button></form><button type="button" class="button-soft" data-game-new-word>كلمة جديدة</button></div>';
    else if(id==="merge2048")host.innerHTML='<div class="merge-board">'+s.board.map(value=>'<i class="tile-'+Math.min(2048,value||0)+'">'+(value||"")+'</i>').join("")+'</div><div class="game-direction-pad"><button data-merge="up">↑</button><button data-merge="left">←</button><button data-merge="down">↓</button><button data-merge="right">→</button></div><small>استخدم الأسهم أو الأزرار. الهدف 64.</small>';
    else if(id==="snake")host.innerHTML='<div class="snake-board">'+Array.from({length:100},(_,i)=>'<i class="'+(i===s.food?"snake-food":s.snake[0].y*10+s.snake[0].x===i?"snake-head":s.snake.some(part=>part.y*10+part.x===i)?"snake-body":"")+'"></i>').join("")+'</div><div class="game-direction-pad"><button data-snake="up">↑</button><button data-snake="left">←</button><button data-snake="down">↓</button><button data-snake="right">→</button></div><p>النتيجة: '+s.score+' · حرّك بالأسهم</p>';
    else if(id==="ludo"){
      const engine=window.RAF_LUDO_CLASSIC_P124;
      if(!engine){host.textContent="ملفات لودو الكلاسيكية غير متاحة. تحقق من تحديث الصفحة.";return;}
      const game=s.ludoClassic||(s.ludoClassic=engine.create(4));
      const pieces=new Map(),available=new Set(engine.validMoves(game));
      const homeColor=(r,c)=>r<6&&c<6?0:r<6&&c>8?1:r>8&&c>8?2:r>8&&c<6?3:-1;
      for(const p of game.active)for(let n=0;n<4;n++){
        const value=game.tokens[p][n],xy=value<0?engine.home[p][n]:engine.cellAt(p,value);
        if(!xy)continue;
        const key=xy.join(',');
        const button='<button type="button" class="raf-ludo-piece '+engine.colors[p]+(p===game.turn&&available.has(n)?' can-move':'')+'" data-ludo-token="'+n+'" data-ludo-player="'+p+'" aria-label="اللاعب '+engine.names[p]+' القطعة '+(n+1)+'" '+(p!==game.turn||!available.has(n)?'disabled':'')+'>'+(n+1)+'</button>';
        pieces.set(key,(pieces.get(key)||'')+button);
      }
      const tracks=new Map(engine.outer.map((xy,i)=>[xy.join(','),i]));
      const lanes=new Map();engine.lane.forEach((a,p)=>a.forEach(xy=>lanes.set(xy.join(','),p)));
      const board=[];
      for(let r=0;r<15;r++)for(let c=0;c<15;c++){
        const key=r+','+c;const colorHome=homeColor(r,c);const track=tracks.get(key),lane=lanes.get(key);
        let cls='raf-ludo-cell';
        if(colorHome>=0)cls+=' home-'+engine.colors[colorHome];
        if(track!==undefined){cls+=' track';if(engine.safe.has(track))cls+=' safe';const start=engine.start.indexOf(track);if(start>=0)cls+=' start-'+engine.colors[start]}
        if(lane!==undefined)cls+=' lane-'+engine.colors[lane];
        if(r>=6&&r<=8&&c>=6&&c<=8)cls+=' center';
        board.push('<div class="'+cls+'" data-square="'+key+'">'+(pieces.get(key)||'')+'</div>');
      }
      const options=[2,4].map(n=>'<option value="'+n+'"'+(game.players===n?' selected':'')+'>'+n+' لاعبين</option>').join('');
      host.innerHTML='<p class="raf-game-explain">لودو الكلاسيكية: 4 قطع لكل لاعب. رمية 6 تخرج قطعة من البيت، ثم تتحرك القطع حول اللوحة إلى بيت النهاية.</p>'+
        '<div class="raf-ludo-controls"><label>عدد اللاعبين <select data-ludo-players '+(game.pending?'disabled':'')+'>'+options+'</select></label><button type="button" class="button button-primary" data-ludo-roll '+(game.pending||game.winner!==null?'disabled':'')+'>🎲 ارْمِ النرد'+(game.lastRoll?' · '+game.lastRoll:'')+'</button><strong>الدور: '+engine.names[game.turn]+'</strong></div>'+
        '<div class="raf-ludo-classic" role="group" aria-label="لوحة لودو الكلاسيكية">'+board.join('')+'</div>'+
        '<p class="raf-ludo-status" role="status">'+game.notice+'</p>';
    }
  }
  function gameOpen(id,mode){
    const wantedOnline=(mode==='online');
    const player=currentCustomer(),tierGate=window.RAF_GAME_TIER_P115?.start(player?.id,id,data.settings.games||{});
    if(tierGate&&!tierGate.allowed){toast(tierGate.reason);return}
    activeReaderGame=id;$("#readerGameDialog").dataset.rafGame=id;clearInterval(readerSnakeTimer);readerSnakeTimer=0;clearInterval(readerGameClock);readerGameClock=0;readerGameSecondsLeft=0;readerGameTimedOut=false;$("#readerGameTitle").textContent=readerGameNames[id]||"لعبة";readerGameSetStatus(wantedOnline?"وضع «ثنائي أونلاين» لسه مش متاح فعليًا — اللعب دلوقتي على نفس الجهاز.":"لعبة محلية تجريبية");
    const selectedMode=versusGameIds.has(id)?(mode==='duo'||wantedOnline?'duo':'solo'):'duo';
    const words=["كتاب","مكتبة","رواية","قصة","قراءة","قلم","رفوف","قهوة","حكاية","شاعر"],word=words[Math.floor(Math.random()*words.length)],letters=readerGameShuffle(Array.from(word)).join("");
    readerGameState={rewarded:false,finished:false,matchFinished:false,sigaRound:1,sigaRounds:id==="siga"?Number($("#readerGameRounds")?.value||3):1,sigaScore:{X:0,O:0},mode:selectedMode,startTurn:"X",turn:id==="connect4"?"R":"X",cells:Array(9).fill(""),placed:{X:0,O:0},selected:-1,board:Array(42).fill(""),cards:readerGameShuffle([..."📚📚📖📖🌙🌙⭐️⭐️☕☕🌿🌿🪶🪶💡💡"].slice(0,16).map((face,index)=>({face,index}))),matches:0,locked:false,word,scrambled:letters===word?letters.split("").reverse().join(""):letters,positions:[0,0],dice:0,snake:[{x:4,y:5},{x:3,y:5},{x:2,y:5}],direction:{x:1,y:0},food:Math.floor(Math.random()*100),score:0,board2048:Array(16).fill(0)};
    if(id==="ludo")readerGameState.ludoClassic=window.RAF_LUDO_CLASSIC_P124?.create(4);
    if(id==="memory")readerGameState.cards=readerGameShuffle(["📚","📚","📖","📖","🌙","🌙","⭐","⭐","☕","☕","🌿","🌿","🪶","🪶","💡","💡"].map((face,index)=>({face,index})));
    if(id==="merge2048"){readerGameState.board=[...Array(16)].map(()=>0);for(let i=0;i<2;i++)spawn2048(readerGameState.board)}
    if(!$("#readerGameDialog").open)$("#readerGameDialog").showModal();renderReaderGame();updateFloatingClose();
    const gameOwn=(data.settings.games&&data.settings.games.perGame||{})[id]||{},limit=Math.max(0,Math.min(3600,Number(gameOwn.timeLimit)||0));
    if(limit){readerGameSecondsLeft=limit;readerGameClock=setInterval(()=>{if(!$("#readerGameDialog").open||readerGameState?.finished||readerGameState?.rewarded){clearInterval(readerGameClock);readerGameClock=0;return}readerGameSecondsLeft=Math.max(0,readerGameSecondsLeft-1);readerGameScore();if(!readerGameSecondsLeft){clearInterval(readerGameClock);readerGameClock=0;readerGameTimedOut=true;clearInterval(readerSnakeTimer);readerSnakeTimer=0;readerGameState.finished=true;readerGameSetStatus("انتهى الوقت. تقدر تعيد اللعب.");renderReaderGame();updateReaderGameOptions()}},1000);readerGameScore()}
    if(id==="snake")readerSnakeTimer=setInterval(tickSnake,360);
  }
  function spawn2048(board){const empty=board.map((value,index)=>value?null:index).filter(index=>index!==null);if(empty.length)board[empty[Math.floor(Math.random()*empty.length)]]=Math.random()<.9?2:4}
  function move2048(direction){const s=readerGameState,board=s.board,old=board.join(","),lines=[];for(let n=0;n<4;n++){const indexes=direction==="left"?[0,1,2,3].map(x=>n*4+x):direction==="right"?[3,2,1,0].map(x=>n*4+x):direction==="up"?[0,1,2,3].map(y=>y*4+n):[3,2,1,0].map(y=>y*4+n);lines.push(indexes)}for(const indexes of lines){let values=indexes.map(index=>board[index]).filter(Boolean);for(let i=0;i<values.length-1;i++)if(values[i]===values[i+1]){values[i]*=2;values.splice(i+1,1);if(values[i]>=64&&!s.rewarded){readerGameSetStatus("وصلت إلى 64!");awardReaderGame()}}values=[...values,...Array(4-values.length).fill(0)];indexes.forEach((index,pos)=>board[index]=values[pos])}if(old!==board.join(","))spawn2048(board);renderReaderGame()}
  function tickSnake(){const s=readerGameState;if(!s||activeReaderGame!=="snake"||s.rewarded||s.finished)return;const head={x:s.snake[0].x+s.direction.x,y:s.snake[0].y+s.direction.y};if(head.x<0||head.x>9||head.y<0||head.y>9||s.snake.some(part=>part.x===head.x&&part.y===head.y)){clearInterval(readerSnakeTimer);s.finished=true;readerGameSetStatus("انتهت اللعبة. نتيجتك "+s.score+".");renderReaderGame();return}s.snake.unshift(head);if(head.y*10+head.x===s.food){s.score++;s.food=Math.floor(Math.random()*100);if(s.score>=5){readerGameSetStatus("وصلت إلى 5 نقاط!");awardReaderGame();clearInterval(readerSnakeTimer)}}else s.snake.pop();renderReaderGame()}
  function handleReaderGameClick(event){
    const replay=event.target.closest('[data-game-replay]');
    if(replay){gameOpen(activeReaderGame,readerGameState?.mode);return;}
    const s=readerGameState;if(!s||s.rewarded||s.finished)return;
    const cell=event.target.closest('[data-game-cell]');if(cell){
      const index=Number(cell.dataset.gameCell);
      if(activeReaderGame==='tictactoe'){
        if(s.cells[index])return;
        s.cells[index]=s.turn;
        let winner=gameThreeWinner(s.cells);
        if(winner)gameResult(s.mode==='solo'?(winner==='X'?'human':'ai'):winner,s.mode==='solo');
        else if(s.cells.every(Boolean)){drawNextTicTacToe();return;}
        else if(s.mode==='solo'){
          const aiIndex=window.RAF_GAME_AI.ticTacToeMove(s.cells,'O','X');
          if(aiIndex>=0)s.cells[aiIndex]='O';
          winner=gameThreeWinner(s.cells);
          if(winner)gameResult('ai',true);
          else if(s.cells.every(Boolean)){drawNextTicTacToe();return;}
        }else s.turn=s.turn==='X'?'O':'X';
      }
      else if(activeReaderGame==='siga'){
        const own=s.turn,didMove=performSigaMove(s,own,index);
        if(!didMove){renderReaderGame();return;}
        if(gameThreeWinner(s.cells))completeSigaRound(own);
        else if(s.mode==='solo'){
          const next=window.RAF_SIGA_P122?.pick(s.cells,s.placed,'O','X');
          if(next){if(next.from>=0)s.cells[next.from]='';else s.placed.O++;s.cells[next.to]='O';}
          if(gameThreeWinner(s.cells))completeSigaRound('O');
          s.turn='X';
        }else s.turn=own==='X'?'O':'X';
      }
      renderReaderGame();return;
    }
    const column=event.target.closest('[data-game-column]');if(column){
      const col=Number(column.dataset.gameColumn);
      for(let row=5;row>=0;row--){const index=row*7+col;if(!s.board[index]){
        s.board[index]=s.turn;
        let winner=gameFourWinner(s.board);
        if(winner)gameResult(s.mode==='solo'?'human':(winner==='R'?'الأحمر':'الأصفر'),s.mode==='solo');
        else if(s.board.every(Boolean)){s.finished=true;readerGameSetStatus('تعادل؛ ممكن تعيد اللعب.');}
        else if(s.mode==='solo'){
          const aiCol=window.RAF_GAME_AI.connectFourMove(s.board,'Y','R',4);
          if(aiCol>=0)for(let aiRow=5;aiRow>=0;aiRow--){const at=aiRow*7+aiCol;if(!s.board[at]){s.board[at]='Y';break;}}
          winner=gameFourWinner(s.board);
          if(winner)gameResult('ai',true);
          else if(s.board.every(Boolean)){s.finished=true;readerGameSetStatus('تعادل؛ ممكن تعيد اللعب.');}
        }else s.turn=s.turn==='R'?'Y':'R';
        break;
      }}
      renderReaderGame();return;
    }
    const memory=event.target.closest("[data-memory-card]");if(memory){const index=Number(memory.dataset.memoryCard),card=s.cards[index];if(!card||card.open||card.matched||s.locked)return;card.open=true;const opened=s.cards.map((item,i)=>item.open&&!item.matched?i:-1).filter(i=>i>=0);if(opened.length===2){s.locked=true;if(s.cards[opened[0]].face===s.cards[opened[1]].face){opened.forEach(i=>s.cards[i].matched=true);s.matches++;s.locked=false;if(s.matches===8){readerGameSetStatus("وجدت كل الأزواج!");awardReaderGame()}}else setTimeout(()=>{opened.forEach(i=>s.cards[i].open=false);s.locked=false;renderReaderGame()},700)}renderReaderGame();return}
    const merge=event.target.closest("[data-merge]");if(merge){move2048(merge.dataset.merge);return}const snake=event.target.closest("[data-snake]");if(snake){const dirs={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}},next=dirs[snake.dataset.snake];if(next.x!==-s.direction.x||next.y!==-s.direction.y)s.direction=next;return}
    if(event.target.closest("[data-game-new-word]")){gameOpen("wordScramble");return}
    if(activeReaderGame==="ludo"){
      const engine=window.RAF_LUDO_CLASSIC_P124,g=s.ludoClassic;
      if(!engine||!g)return;
      const playerSelector=event.target.closest('[data-ludo-players]');
      if(playerSelector){return;}
      if(event.target.closest('[data-ludo-roll]')){
        const result=engine.roll(g,1+Math.floor(Math.random()*6));
        renderReaderGame();readerGameSetStatus(result.message);return;
      }
      const token=event.target.closest('[data-ludo-token]');
      if(token){
        const p=Number(token.dataset.ludoPlayer);if(p!==g.turn)return;
        const result=engine.move(g,Number(token.dataset.ludoToken));
        if(!result.ok){readerGameSetStatus(result.message);return;}
        if(result.win){s.finished=true;awardReaderGame();}
        renderReaderGame();readerGameSetStatus(result.message);return;
      }
    }
  }
  function setupGames(){
    $("#gamesGrid").addEventListener("click",event=>{const button=event.target.closest("[data-open-reader-game]");if(button)gameOpen(button.dataset.openReaderGame)});
    $("#readerGameClose").addEventListener("click",()=>{$("#readerGameDialog").close()});$("#readerGameDialog").addEventListener("close",()=>{clearInterval(readerSnakeTimer);readerSnakeTimer=0;clearInterval(readerGameClock);readerGameClock=0;readerGameSecondsLeft=0;updateFloatingClose()});$("#readerGameDialog").addEventListener("click",event=>{if(event.target===$("#readerGameDialog"))$("#readerGameDialog").close()});$("#readerGameBoard").addEventListener("click",handleReaderGameClick);
    $('#readerGameBoard').addEventListener('change',event=>{if(activeReaderGame==='ludo'&&event.target.matches('[data-ludo-players]')&&readerGameState){readerGameState.ludoClassic=window.RAF_LUDO_CLASSIC_P124.create(Number(event.target.value));renderReaderGame();}});
    $('#readerGameMode')?.addEventListener('change',event=>{if(readerGameState)gameOpen(activeReaderGame,event.target.value)});
    $('#readerGameRounds')?.addEventListener('change',()=>{if(readerGameState&&activeReaderGame==='siga')gameOpen(activeReaderGame,readerGameState.mode)});
    $('#readerGameNextRound')?.addEventListener('click',nextSigaRound);
    $('#readerGameReplay')?.addEventListener('click',()=>{if(readerGameState)gameOpen(activeReaderGame,readerGameState.mode)});
    $("#readerGameBoard").addEventListener("submit",event=>{if(event.target.id!=="wordGameForm")return;event.preventDefault();if(!readerGameState||readerGameState.finished||readerGameState.rewarded)return;const answer=String(new FormData(event.target).get("answer")||"").trim();if(answer===readerGameState.word){readerGameSetStatus("إجابة صحيحة!");readerGameState.finished=true;awardReaderGame();updateReaderGameOptions()}else readerGameSetStatus("مش هي دي؛ جرّب تاني.")});
    document.addEventListener("keydown",event=>{if(!$("#readerGameDialog").open||readerGameState?.finished||readerGameState?.rewarded)return;if(activeReaderGame==="merge2048"){const map={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"};if(map[event.key]){event.preventDefault();move2048(map[event.key])}}if(activeReaderGame==="snake"){const map={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"},key=map[event.key],dirs={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};if(key){event.preventDefault();const next=dirs[key];if(next.x!==-readerGameState.direction.x||next.y!==-readerGameState.direction.y)readerGameState.direction=next}}});
  }
  function cartCharge(product){return productPrice(product)+(product&&product.type==="استعارة"?Math.max(0,Number(product.borrowFee)||0):0)}
  function cartSubtotal() {
    return cart.reduce((total, item) => total + ((bookById(item.id) ? cartCharge(bookById(item.id)) : 0) * item.quantity), 0);
  }
  function selectedCheckoutCode() {
    // A single code may be active: never stack a Gift Card with a voucher/coupon.
    if (appliedCodes.gift) return {kind:'gift',code:appliedCodes.gift};
    if (appliedCodes.voucher) return {kind:'voucher',code:appliedCodes.voucher};
    return null;
  }
  function checkoutTotals(delivery) {
    const subtotal = cartSubtotal();
    let voucherRaw = 0;
    const selectedCode=selectedCheckoutCode();
    const voucherCode=selectedCode?.kind==='voucher'?selectedCode.code:null;
    if(voucherCode){
      const voucher=(data.commerce.vouchers||[]).find(item=>String(item.code||"").toUpperCase()===voucherCode);
      const eligibleForBundle=voucher&&(!voucher.accountId||voucher.accountId===currentCustomer()?.id)&&(!Array.isArray(voucher.productIds)||voucher.productIds.some(id=>cart.some(row=>String(row.id)===String(id))));
      const eligibleSubtotal=eligibleForBundle&&Array.isArray(voucher.productIds)?cart.reduce((sum,row)=>voucher.productIds.includes(row.id)?sum+cartCharge(bookById(row.id))*Number(row.quantity||0):sum,0):subtotal;
      if(eligibleForBundle && voucher && voucher.type==="percent") voucherRaw=eligibleSubtotal*Math.min(100,Math.max(0,Number(voucher.value)||0))/100;
      if(eligibleForBundle && voucher && voucher.type==="amount") voucherRaw=Math.min(eligibleSubtotal,Number(voucher.value)||0);
      if(eligibleForBundle && voucher && (voucher.type==="buy2get3"||voucher.type==="buy2getthirdfree")) {
        const prices=cart.flatMap(row=>Array.from({length:Math.max(0,Math.floor(Number(row.quantity)||0))},()=>productPrice(bookById(row.id)||{}))).sort((a,b)=>a-b);
        voucherRaw=prices.slice(0,Math.floor(prices.length/3)).reduce((sum,value)=>sum+value,0);
      }
    }
    // An explicit per-product sale, weekly deal or catalogue discount is already
    // a product promotion. Do not stack a second group offer on those same units.
    // Price the offer units using the exact unit price shown in this checkout.
    const promoProducts=(data.products||[]).filter(product=>
      productDiscountValue(product)<=0 && !(Number(product.oldPrice)>Number(product.price))
    ).map(product=>({...product,price:productPrice(product),priceAfterOffer:productPrice(product)}));
    const autoOffer=window.RAF_LIVE_OFFERS?.preview({
      cart,products:promoProducts,offers:data.commerce.multiBuyOffers||[],
      scopes:data.commerce.promotionScopes||[],orders:readArray('el3rab-v2-orders'),
      customerId:currentCustomer()?.id||$('#checkoutPhone')?.value.trim()||visitorIdentity()
    });
    const selectedOffers=autoOffer?.applied?.length && autoOffer.discount>Math.max(0,voucherRaw)
      ?autoOffer.applied :[];
    const selectedOffer=selectedOffers[0]||null; // compatibility with older UI
    const offerDiscount=selectedOffers.length?Math.min(subtotal,autoOffer.discount):0;
    if(selectedOffers.length)voucherRaw=0;
    const giftCode=selectedCode?.kind==='gift'?selectedCode.code:null;
    const card=giftCode?(data.commerce.giftCards||[]).find(item=>String(item.code||"").toUpperCase()===giftCode):null;
    const parts=window.RAF_CHECKOUT_DISCOUNTS.calculate({
      subtotal:Math.max(0,subtotal-offerDiscount),voucherRaw,giftBalance:card?.balance||0,
      codeType:selectedCode?.kind==='gift'?'gift':selectedOffers.length?'offer':selectedCode?.kind||null,
      availablePoints:readPoints(),requestedPoints:$("#pointsUse").value,
      pointsEligibleAmount:window.RAF_CUSTOM_POINTS.eligiblePrice(cart,id=>bookById(id)||{},productPrice),
      minPointsUse:data.commerce.minPointsUse||0,pointValue:data.commerce.pointValue||0
    });
    const physical=cart.map(row=>({product:bookById(row.id)||{},quantity:Math.max(0,Number(row.quantity)||0)})).filter(row=>!/^(pdf|audio|audiobook|كتاب صوتي|صوتي|رقمي|gift card|بطاقة هدية|library card|تذكرة)$/i.test(String(row.product.type||"")));
    const itemCount=physical.reduce((count,row)=>count+row.quantity,0),physicalSubtotal=physical.reduce((sum,row)=>sum+productPrice(row.product)*row.quantity,0);
    const deliveryMode=delivery||$("#checkoutDelivery")?.value,settings=data.settings.delivery||{};
    const {baseShipping,metroDiscount,shipping}=window.RAF_COMMERCE_POLICY.shippingFor({subtotal:physicalSubtotal,physicalQuantity:itemCount,delivery:deliveryMode,settings});
    const membershipCode=String($('#checkoutLibraryCardCode')?.value||'').trim().toUpperCase();
    const membership=membershipCode?window.RAF_LIBRARY_PROGRAM?.verifyForAccount(membershipCode,currentCustomer()?.id):null;
    const rentalDepositBase=cart.reduce((sum,row)=>{const item=bookById(row.id);return sum+(item?.type==='استعارة'?productPrice(item)*row.quantity:0)},0);
    const tierRental=membership?window.RAF_MEMBERSHIPS?.rentalBenefitFor(currentCustomer()?.id,membershipCode):null;
    const depositDiscount=Math.round((tierRental?.plan?rentalDepositBase*tierRental.percent/100:0)*100)/100;
    const reward=currentCustomer()?window.RAF_LIBRARY_PROGRAM?.availableReward(currentCustomer().id):null;
    const usePunch=Boolean($('#checkoutUsePunchReward')?.checked);
    const notStacking=selectedOffers.length===0&&!voucherRaw&&!giftCode&&!parts.giftDiscount&&!parts.voucherDiscount&&!parts.pointDiscount;
    let punchDiscount=0,punchReward=null;
    if(reward&&reward.type==='voucher'&&selectedCode?.kind==='voucher'&&selectedCode.code===reward.code.toUpperCase()&&parts.voucherDiscount>0){
      punchReward={...reward,discount:0};
    }else if(reward&&usePunch&&notStacking&&['percent','fixed'].includes(reward.type)){
      const rewardEligible=Math.max(0,parts.dueBeforeShipping-depositDiscount);
      punchDiscount=Math.min(rewardEligible,Math.round((reward.type==='percent'?rewardEligible*reward.value/100:reward.value)*100)/100);
      if(punchDiscount>0)punchReward={...reward,discount:punchDiscount};
    }
    // Patch112: optional gift wrapping is an explicit separately priced service.
    // It is not eligible for book discounts or loyalty points and does not change shipping.
    const giftWrapFee=(itemCount>0&&$('#rafP112GiftWrap')?.checked)
      ?Math.max(0,Math.min(10000,Number(data.settings?.giftWrapPrice)||0)):0;
    const total=Math.max(0,Math.round((parts.dueBeforeShipping+shipping-depositDiscount-punchDiscount+giftWrapFee)*100)/100);
    return {subtotal,...parts,offerDiscount,selectedOffer,selectedOffers,physicalSubtotal,physicalQuantity:itemCount,baseShipping,metroDiscount,shipping,giftWrapFee,total,depositDiscount,libraryCardCode:membership?.code||'',rentalDepositBase,punchDiscount,punchReward};
  }
  function activeCheckoutCodes(){
    const selected=selectedCheckoutCode();
    return selected ? (selected.kind==='voucher'?'قسيمة / كود خصم: ':'Gift Card: ')+selected.code : '';
  }
  function showAppliedCheckoutCodes(message=''){
    const active=activeCheckoutCodes();
    $("#codeMessage").textContent=[message,active].filter(Boolean).join(' — ');
    const clear=$("#clearCheckoutCodes");if(clear)clear.hidden=!active;
  }
  function renderCheckoutSummary(delivery) {
    const totals=checkoutTotals(delivery);
    const set=(id,value)=>{const node=$(id);if(node)node.textContent=money(value)};
    set("#checkoutSummarySubtotal",totals.subtotal);
    set("#checkoutSummaryVoucher",totals.voucherDiscount+totals.giftDiscount);
    const offerRow=$("#checkoutSummaryOfferRow"),offerLabel=$("#checkoutSummaryOfferName");
    if(offerRow)offerRow.hidden=!totals.offerDiscount;
    if(offerLabel)offerLabel.textContent=totals.selectedOffers.map(offer=>offer.name).join(' + ')||'خصم العرض';
    set("#checkoutSummaryOffer",totals.offerDiscount);
    const discountLabel=$("#checkoutSummaryDiscountLabel");
    if(discountLabel)discountLabel.textContent=selectedCheckoutCode()?.kind==='gift'?'المخصوم من بطاقة الهدية':'خصم الكود (قسيمة أو كود خصم)';
    set("#checkoutSummaryPoints",totals.pointDiscount);
    set("#checkoutSummaryPunch",totals.punchDiscount);const pRow=$("#checkoutSummaryPunchRow");if(pRow)pRow.hidden=!totals.punchDiscount;
    set("#checkoutSummaryShipping",totals.shipping);
    set("#rafP112WrapSummary",totals.giftWrapFee);
    set("#checkoutSummaryLibraryDeposit",totals.depositDiscount);const mRow=$("#checkoutSummaryLibraryRow");if(mRow)mRow.hidden=!totals.depositDiscount;
    set("#checkoutSummaryMetroDiscount",totals.metroDiscount);
    set("#checkoutTotal",totals.total);
    const pointItems=cart.map(row=>{const product=bookById(row.id)||{};return{price:productPrice(product),borrowFee:product.borrowFee,type:product.type,quantity:row.quantity}});
    const giftBalance=appliedCodes.gift?Number((data.commerce.giftCards||[]).find(g=>g.code.toUpperCase()===appliedCodes.gift)?.balance||0):0;
    const expected=window.RAF_COMMERCE_POLICY.earnedPointsFor({items:pointItems,totals,settings:data.commerce,giftBalanceBefore:giftBalance}).earnedPoints;
    const earnHost=$("#checkoutSummaryEarnedPoints");if(earnHost)earnHost.textContent=expected+" نقطة";
    return totals;
  }
  function renderCart() {
    // Retire stale cart IDs after catalog replacement. Invisible items must not
    // count toward quantity, shipping or checkout validation.
    const clean=cart.filter(item=>bookById(item.id)&&Number.isFinite(Number(item.quantity))&&Number(item.quantity)>0).map(item=>({...item,quantity:Math.floor(Number(item.quantity))}));
    if(JSON.stringify(clean)!==JSON.stringify(cart)){cart=clean;try{localStorage.setItem("el3rab-v2-cart",JSON.stringify(cart))}catch(_){}}
    const headerPoints=$("#headerPoints");if(headerPoints)headerPoints.textContent=readPoints().toLocaleString("en-US");window.RAF_HEADER_WIDGET?.render();
    const count = cart.reduce((total, item) => total + item.quantity, 0);
    $("#cartCount").textContent = count;
    $("#drawerCount").textContent = count;
    const cartTypeLabel=product=>{
      const type=String(product.type||'').toLowerCase(),english=siteUiLanguage()==='en';
      if(type==='pdf'||type==='رقمي')return 'PDF';
      if(type.includes('صوتي')||type.includes('audio'))return 'Audiobooks';
      if(type==='ورقي'||type==='مدرسي'||type.includes('school'))return english?'Printed books':'الكتب الورقية';
      if(type.includes('bookmark')||type.includes('book mark')||type.includes('فاصل'))return 'Bookmarks';
      if(type==='library card')return english?'Library Cards':'كروت المكتبة';
      if(type.includes('gift')||type.includes('بطاقة هدية'))return 'Gift Cards';
      if(type.includes('coffee')||type.includes('قهوة'))return english?'Coffee':'القهوة';
      if(type.includes('sticker')||type.includes('استيكر'))return english?'Stickers':'استيكرز';
      if(type.includes('استعارة')||type.includes('borrow'))return english?'Borrowing':'الاستعارة';
      return product.productKindEn&&english?product.productKindEn:product.productKind||product.type||'منتجات أخرى';
    };
    const cartGroups=new Map();cart.forEach(item=>{const product=bookById(item.id);if(!product)return;const group=cartTypeLabel(product);if(!cartGroups.has(group))cartGroups.set(group,[]);cartGroups.get(group).push(item)});
    $("#cartItems").innerHTML = [...cartGroups.entries()].map(([group,rows])=>'<section class="raf-cart-type-group"><h3>'+esc(group)+'</h3>'+rows.map(item=> {
      const product = bookById(item.id);
      if (!product) return "";
      const current = cartCharge(product);
      const cartOld=product.type==="استعارة"?0:discountPercent(product)?Number(product.oldPrice||product.price)||0:Number(product.oldPrice||0);const libraryNote=product.libraryCardDetails?'<small>التصميم: '+esc(window.RAF_LIBRARY_STOCK?.read().designs.find(x=>x.id===product.libraryCardDetails.designId)?.titleAr||'كارت المكتبة')+' · الكود بعد اعتماد الدفع فقط</small>':'';const giftNote=product.cartOnly&&product.giftCardDetails?'<small>إلى '+esc(product.giftCardDetails.recipient)+' · تصميم '+esc(product.giftCardDetails.templateTitle)+'</small>':'';
      return '<article class="cart-item"><span class="cart-mini">' + esc(product.title.slice(0, 4)) +
        '</span><div><h3>' + esc(product.title) + '</h3><small>' + item.quantity + " × " + money(current) + (cartOld>current?' · <del>'+money(cartOld)+'</del>':'') +
        '</small>'+giftNote+libraryNote+'<div><button data-cart="' + esc(item.id) + '" data-change="-1" aria-label="قلل الكمية">−</button> ' +
        '<button data-cart="' + esc(item.id) + '" data-change="1" aria-label="زود الكمية">+</button></div></div><strong>' +
        money(current * item.quantity) + "</strong></article>";
    }).join('')+'</section>').join("") || '<p class="track-empty">السلة فاضية. اختار أول كتاب.</p>';
    const totals = checkoutTotals();
    const pendingReward=currentCustomer()?window.RAF_LIBRARY_PROGRAM?.availableReward(currentCustomer().id):null;
    const rewardNote=$("#punchRewardNote");if(rewardNote)rewardNote.textContent=pendingReward?(pendingReward.type==='voucher'?'Voucher مكافأة جاهز: '+pendingReward.code:'مكافأة الدورة '+pendingReward.cycle+' جاهزة؛ لا تجمعها مع خصومات أخرى.'):'لا توجد مكافأة Punch Card جاهزة حاليًا.';
    $("#cartTotal").textContent = money(totals.total);
    const pointValue=Math.max(0,Number(data.commerce.pointValue||0)),pointWorth=readPoints()*pointValue,pointsPerPound=pointValue?Math.round(1/pointValue):0;
    $("#pointsBalanceInfo").textContent = "رصيد حسابك " + readPoints() + " نقطة · قيمتها " + money(pointWorth);
    const pointsRemain=$("#pointsRemainInfo");if(pointsRemain)pointsRemain.textContent="النقاط المستخدمة: "+totals.points+" · قيمتها: "+money(totals.pointDiscount)+" · المتبقي: "+(readPoints()-totals.points)+" نقطة";
    $("#pointsUse").max = Math.max(0,readPoints());$("#pointsUse").disabled=!currentCustomer();if(!currentCustomer())$("#pointsUse").value="0";
    const rentalRows=cart.map(row=>({row,product:bookById(row.id)})).filter(item=>item.product&&item.product.type==="استعارة"),rentalDeposit=rentalRows.reduce((sum,item)=>sum+productPrice(item.product)*item.row.quantity,0),rentalFee=rentalRows.reduce((sum,item)=>sum+Number(item.product.borrowFee||0)*item.row.quantity,0),returnPolicy=(data.settings.rental||{}).returnPolicy||"";
    const savings=[totals.offerDiscount?(totals.selectedOffers.map(offer=>offer.name).join(' + ')||'خصم العرض')+' − '+money(totals.offerDiscount):'',totals.voucherDiscount||totals.giftDiscount?(selectedCheckoutCode()?.kind==='gift'?"خصم بطاقة الهدية ":"خصم القسيمة/الكود ")+money(totals.voucherDiscount+totals.giftDiscount):"",pointValue?"كل "+pointsPerPound+" نقطة = 1 ج.م":"قيمة النقطة غير مفعّلة",totals.points?"ستستخدم "+totals.points+" نقطة وتخصم "+money(totals.pointDiscount):"",rentalRows.length?"الاستعارة: ضمان "+money(Math.max(0,rentalDeposit-totals.depositDiscount))+" · رسوم "+money(rentalFee)+" · تأمين قابل للاسترداد قبل الغرامات "+money(rentalDeposit)+". "+returnPolicy:""].filter(Boolean);
    $("#cartSavings").textContent=savings.join(" · ");
    const rawThreshold=data.settings.delivery?.freeThreshold,freeThreshold=rawThreshold==null?500:Math.max(0,Number(rawThreshold)||0),progress=freeThreshold?Math.min(100,totals.physicalSubtotal/freeThreshold*100):0,remaining=Math.max(0,freeThreshold-totals.physicalSubtotal);
    $("#shippingProgressFill").style.width=progress+"%";
    $("#shippingMessage").textContent=!freeThreshold?"التوصيل المجاني غير مفعّل؛ تُحسب رسوم الشحن حسب عدد النسخ.":totals.physicalQuantity===0?"المنتجات الرقمية لا تحتاج إلى توصيل.":totals.physicalSubtotal>=freeThreshold?"وصلت للتوصيل المجاني!":"فاضل "+money(remaining)+" على التوصيل المجاني";
    renderCheckoutSummary();
    $("#cartNext").disabled = count === 0;
  }
  function renderTracks() {
    const selectedSeries=pageIdFromLocation()==="series"?currentSeriesName():"";
    const viewerId=currentCustomer()?.id||"";tracks=[...(data.tracks||[]).filter(track=>track.status!=="rejected"),...customerTracks.filter(track=>track.status==="approved"||track.status==="pending"&&((track.ownerId&&track.ownerId===viewerId)||(!track.ownerId&&track.localOwnerId&&track.localOwnerId===localStorage.getItem("raf-private-media-owner-v1"))))];
    const visibleTracks=tracks.map((track,index)=>({track,index})).filter(({track})=>(!track.series&&track.scope!=='section')||(selectedSeries&&track.series===selectedSeries));
    $("#trackList").innerHTML = visibleTracks.length ? visibleTracks.map(({track,index}) =>
      '<div class="track-row"><span class="track-info"><strong>' + esc(track.title) + '</strong><small class="track-origin">' + (track.origin==="admin"?"من مكتبة الإدارة":"رابطك الخاص") + (track.series ? ' · <i class="track-series">' + esc(track.series) + "</i>" : "") +
      '</small></span><button type="button" data-track="' + index + '">تشغيل</button></div>'
    ).join("") : '<div class="track-empty">'+(selectedSeries?"مفيش موسيقى مضافة للسلسلة دي لسه.":"قائمة موسيقى الرئيسية فاضية. أضف YouTube أو Spotify أو MP3.")+'</div>';
  }
  const bookSampleObjectUrls=[];
  async function mountBookSamples(editions,host){
    bookSampleObjectUrls.splice(0).forEach(url=>URL.revokeObjectURL(url));
    for(const item of editions){
      const mount=host.querySelector('[data-book-sample-host="'+CSS.escape(item.id)+'"]');if(!mount)continue;
      const isPdf=item.type==="PDF",source=isPdf?item.pdfSampleSource:item.audioSampleSource;if(!source)continue;
      let url=source;
      if(String(source).startsWith("media:")){try{const blob=await window.EL3RAB_MEDIA.get(String(source).slice(6));if(!blob)throw Error("not found");url=URL.createObjectURL(blob);bookSampleObjectUrls.push(url)}catch(_){mount.innerHTML='<small class="digital-file-missing">العينة مش متاحة على المتصفح ده. تواصل مع المكتبة.</small>';continue}}
      if(isPdf){const first=Math.max(1,Number(item.pdfSampleStartPage)||1),last=Number(item.pdfSampleEndPage)||first;mount.innerHTML='<button type="button" class="sample-button" data-book-preview="'+esc(item.id)+'">تقليب عينة الكتاب · الصفحات '+first+(last>first?'–'+last:'')+'</button>';continue}
      const audio=document.createElement("audio");audio.controls=true;audio.preload="none";audio.src=url;audio.setAttribute("aria-label","عينة الكتاب الصوتي · "+(item.title||""));
      const first=Math.max(0,Number(item.audioSampleStartSeconds)||0),last=Number(item.audioSampleEndSeconds)||0;
      // The stored sample is a separate, physically clipped file: do not seek inside it.
      mount.append(audio);if(last>first)mount.insertAdjacentHTML("beforeend",'<small class="sample-range">عينة من '+first+' إلى '+last+' ثانية من الكتاب الكامل</small>');
    }
  }
  async function openBookSample(bookId){
    const item=bookById(bookId),dialog=document.getElementById('digitalSampleDialog'),content=document.getElementById('digitalSampleContent');
    if(!item||!dialog||!content)return;
    const pdf=item.type==='PDF',source=pdf?item.pdfSampleSource:item.audioSampleSource;
    if(!source){toast('العيّنة غير متاحة لهذا الكتاب.');return}
    document.getElementById('digitalSampleTitle').textContent=(pdf?'معاينة صفحات PDF: ':'استمع إلى عيّنة: ')+(item.title||'');
    content.textContent='جاري تحميل العيّنة…';dialog.showModal();
    try{
      let url=source;
      if(String(source).startsWith('media:')){const blob=await window.EL3RAB_MEDIA.get(source.slice(6));if(!blob)throw Error('sample missing');url=URL.createObjectURL(blob);dialog.dataset.sampleObjectUrl=url}
      content.replaceChildren();
      if(pdf){const total=Math.max(1,Math.min(30,(Number(item.pdfSampleEndPage)||Number(item.pdfSampleStartPage)||1)-(Number(item.pdfSampleStartPage)||1)+1));if(window.RAF_FLIPBOOK?.mount){window.RAF_FLIPBOOK.mount(content,{url,pages:total,title:item.title||'معاينة الكتاب'});}else{const frame=document.createElement('iframe');frame.title='صفحات المعاينة فقط';frame.className='purchased-pdf-frame';frame.src=url+'#page=1&toolbar=0';content.append(frame)}}
      else{const player=document.createElement('audio');player.controls=true;player.autoplay=false;player.preload='metadata';player.src=url;content.append(player)}
    }catch(_){content.textContent='العيّنة مش متاحة على المتصفح ده.'}
  }
  document.addEventListener('click',event=>{
    const trigger=event.target.closest('[data-book-preview]');
    if(trigger){event.preventDefault();openBookSample(trigger.dataset.bookPreview);return}
    if(event.target.closest('#digitalSampleClose'))document.getElementById('digitalSampleDialog')?.close();
  });
  document.getElementById('digitalSampleDialog')?.addEventListener('close',event=>{
    const dialog=event.currentTarget;dialog.querySelectorAll('audio').forEach(audio=>audio.pause());
    if(dialog.dataset.sampleObjectUrl){URL.revokeObjectURL(dialog.dataset.sampleObjectUrl);delete dialog.dataset.sampleObjectUrl}
    document.getElementById('digitalSampleContent')?.replaceChildren();
  });
  function renderBookDetail(bookId){
    const host=$("#bookDetailContent");if(!host)return;
    const product=bookById(bookId||new URL(location.href).searchParams.get("book"));
    if(!product){host.innerHTML='<a class="text-link" href="/?page=catalog">← ارجع لكل الكتب</a><div class="manage-empty">الكتاب مش موجود في المكتبة أو اتشال من الإدارة.</div>';return}
    const editions=bookEditions(product),description=product.description||"تفاصيل الكتاب ونسخه المتاحة في مكان واحد. اختار الصيغة المناسبة وأضفها للسلة.";
    host.innerHTML='<a class="text-link book-back-link" href="/?page=catalog">← ارجع لكل الكتب</a><div class="book-detail-hero"><div class="book-detail-cover">'+cover(product,false)+'</div><div class="book-detail-copy"><span class="eyebrow"><i></i> '+esc(product.category||"من المكتبة")+'</span><h1>'+esc(product.title)+'</h1><p class="book-detail-author">كتابة '+esc(product.author||"مؤلف غير محدد")+(product.sku?' · كود الكتاب '+esc(product.sku):'')+'</p><p>'+esc(description)+'</p>'+(product.publisher?'<p class="book-detail-publisher">دار النشر: '+esc(product.publisher)+'</p>':'')+'<div class="book-detail-price">'+money(productPrice(product))+' <small>'+esc(product.type==="استعارة"?"مبلغ الضمان · رسوم الاستعارة "+money(product.borrowFee||0):editionName(product))+'</small></div><button type="button" class="button button-primary" data-add="'+esc(product.id)+'">أضف النسخة دي للسلة</button></div></div><section class="book-editions"><div class="section-heading"><div><span class="eyebrow"><i></i> اختار نسختك</span><h2>الصيغ <em>المتاحة</em></h2><p>كل الصيغ المرتبطة بالعمل تظهر هنا، ولكل واحدة سعرها.</p></div></div><div class="edition-list">'+editions.map(item=>{const sampleSource=item.type==="PDF"?item.pdfSampleSource:String(item.type||"").includes("صوتي")?item.audioSampleSource:"",sample=sampleSource?'<div class="edition-sample" data-book-sample-host="'+esc(item.id)+'"></div>':'',pages=item.pdfSampleSource?'<small class="sample-range">ملف المعاينة يبدأ من الصفحة '+Number(item.pdfSampleStartPage||1)+(item.pdfSampleEndPage?' وينتهي عند '+Number(item.pdfSampleEndPage):'')+'</small>':'';return '<article class="edition-option" data-book="'+esc(item.id)+'"><div><strong>'+esc(editionName(item))+'</strong><small>'+esc(item.type==="استعارة"?"الضمان "+money(productPrice(item))+" · الاستعارة "+money(item.borrowFee||0):item.category||"")+' · '+money(productPrice(item))+(item.sku?' · كود '+esc(item.sku):'')+'</small></div>'+sample+pages+'<button type="button" class="button button-soft" data-add="'+esc(item.id)+'">أضف للسلة</button></article>'}).join("")+'</div></section>';
    mountBookSamples(editions,host);
  }
  const accountPhoneKey="el3rab-v2-account-phone",accountGiftKey="el3rab-v2-account-gift-codes",reviewsKey="el3rab-v2-reviews";
  function phoneDigits(value){return String(value||"").replace(/\D/g,"")}
  function accountOrdersFor(phone){if(window.RAF_HOSTED_ORDERS?.enabled){const id=currentCustomer()?.id;return id?readArray("el3rab-v2-orders").filter(order=>order.serverOwned&&order.accountId===id):[]}const digits=phoneDigits(phone);return digits?readArray("el3rab-v2-orders").filter(order=>phoneDigits(order.phone)===digits):[]}
  // Task 70: overdue rentals restrict future borrowing only (not the whole customer account).
  function overdueBorrowOrders(account=currentCustomer()){
    if(!account)return[];const now=Date.now();
    return accountOrdersFor(account.phone).filter(order=>order.status!=="ملغي"&&!order.rentalClosed&&(order.items||[]).some(item=>{
      if(item.type!=="استعارة")return false;const days=Math.max(1,Number(item.borrowPeriodDays||data.settings.rental.defaultDays)||14),start=order.deliveredAt?Date.parse(order.deliveredAt):NaN;
      const due=item.dueAt?Date.parse(item.dueAt):Number.isFinite(start)?start+days*86400000:NaN;return Number.isFinite(due)&&now>due;
    }));
  }
  function rentalDetailsFor(order,item,now){const days=Number(item.borrowPeriodDays||(data.settings.rental||{}).defaultDays)||14,started=Boolean(item.dueAt||order.deliveredAt);if(!started)return{due:null,left:null,late:0,fine:0,days,started:false};const due=new Date(item.dueAt||new Date(new Date(order.deliveredAt).getTime()+days*86400000).toISOString()),left=Math.ceil((due.getTime()-(now||Date.now()))/86400000),late=Math.max(0,Math.ceil(((now||Date.now())-due.getTime())/86400000)),fine=window.RAF_COMMERCE_POLICY.lateFine(late,data.settings.rental||{},item.quantity||1);return{due,left,late,fine,days,started:true}}
  function rentalRefundEstimate(order,now){const loanItems=(order.items||[]).filter(item=>item.type==="استعارة"),deposit=order.kind==="borrow"?Math.max(0,loanItems.reduce((sum,item)=>sum+Number(item.price||0)*Number(item.quantity||1),0)-Number(order.libraryCardDepositDiscount||0)):Math.max(0,Number(order.total||0)-Number(order.shipping||0)),fee=loanItems.reduce((sum,item)=>sum+Number(item.borrowFee||0)*Number(item.quantity||1),0),fine=loanItems.reduce((sum,item)=>sum+rentalDetailsFor(order,item,now).fine,0);return Math.max(0,deposit-fine)}
  function markDeliveredPoints(orders){/* Points are credited ONLY by admin approval, not by customer page viewing/delivery. */return 0}
  function giftWalletUsageMarkup(card){
    const history=Array.isArray(card.usageHistory)?card.usageHistory.slice().reverse():[];
    if(!history.length)return '<p class="manage-empty">لم تُستخدم البطاقة بعد.</p>';
    const allOrders=readArray("el3rab-v2-orders");
    return history.map(entry=>{
      const order=allOrders.find(item=>String(item.number||"")===String(entry.orderNumber||""));
      const spentOn=order?(order.items||[]).map(item=>(item.title||"كتاب")+" × "+Number(item.quantity||1)).join("، "):"استخدام رصيد البطاقة";
      const date=entry.at?new Date(entry.at).toLocaleString("ar-EG-u-nu-latn"):"وقت غير مسجل";
      return '<article class="gift-wallet-transaction"><div><strong>طلب '+esc(entry.orderNumber||"غير مسجل")+'</strong><small>'+esc(date)+'</small></div><p>'+esc(spentOn)+'</p><div><span>المبلغ المستخدم</span><b>'+money(entry.amount||0)+'</b></div>'+(entry.balanceAfter!=null?'<div><span>الرصيد بعد الاستخدام</span><b>'+money(entry.balanceAfter)+'</b></div>':'')+'</article>';
    }).join("");
  }
  function orderStatusTimelineMarkup(order){
    const history=Array.isArray(order.statusHistory)?order.statusHistory:[];
    const created=order.createdAt?'<li><strong>إنشاء الطلب</strong><small>'+esc(new Date(order.createdAt).toLocaleString('ar-EG-u-nu-latn'))+'</small></li>':'';
    const entries=history.map(entry=>'<li><strong>'+esc(entry.from||'جديد')+' ← '+esc(entry.to||'تحديث')+'</strong><small>'+esc(entry.at?new Date(entry.at).toLocaleString('ar-EG-u-nu-latn'):'وقت غير مسجل')+' · '+esc(entry.actor||'الإدارة')+'</small></li>').join('');
    return '<details class="account-order-history"><summary>سجل حالات الطلب ('+history.length+' تحديث)</summary><ol>'+created+entries+'</ol></details>';
  }
  function renderAccount(){
    const phoneInput=$("#accountPhone");if(!phoneInput)return;
    let account=currentCustomer();phoneInput.value=account&&account.phone||"";
    const guestGateway=$("#rafAccountGuestGateway"),accountRoot=$("#account");
    if(guestGateway)guestGateway.hidden=Boolean(account);
    if(accountRoot)accountRoot.dataset.guest=String(!account);
    renderAccountAuthStatus(account);const passwordForm=$("#accountPasswordForm");if(passwordForm)passwordForm.hidden=!account||activeAccountView!=="profile";const secondaryForm=$("#accountSecondaryPhoneForm"),secondaryInput=$("#accountSecondaryPhone");if(secondaryForm)secondaryForm.hidden=!account||activeAccountView!=="profile";if(secondaryInput&&document.activeElement!==secondaryInput)secondaryInput.value=account?.secondaryPhone||"";
    const phone=account&&account.phone||"",orders=account?accountOrdersFor(phone):[];markDeliveredPoints(orders);account=currentCustomer();
    const owned=new Map(),digital=new Map();
    orders.filter(order=>!String(order.status||"").includes("ملغي")&&!String(order.status||"").includes("مرفوض")).forEach(order=>(order.items||[]).filter(item=>item.type!=="استعارة").forEach(item=>{const id=item.id||item.title,type=String(item.type||"").toLowerCase(),isDigital=type==="pdf"||type.includes("صوت")||type.includes("audio"),released=window.RAF_PAYMENT_REVIEW.canReleaseDigital(order);if(isDigital)digital.set(id,{item,order,released});else if(["تم التسليم","مكتمل"].includes(order.status))owned.set(id,{...item,order})}));
    const reviews=readArray(reviewsKey).filter(review=>!phone||phoneDigits(review.phone)===phoneDigits(phone));
    const average=reviews.length?(reviews.reduce((sum,review)=>sum+Number(review.rating||0),0)/reviews.length).toFixed(1):"—";
    $("#accountSummary").innerHTML='<article><small>رصيد النقاط</small><strong>'+readPoints()+'</strong><span>نقطة</span></article><article><small>الطلبات السابقة</small><strong>'+orders.length+'</strong><span>طلب</span></article><article><small>تقييماتي</small><strong>'+average+'</strong><span>'+reviews.length+' تقييم</span></article>';
    window.dispatchEvent(new Event('raf:customer-updated'));
    window.RAF_LIBRARY_PROGRAM?.display(account?.id||"");
    renderReaderAccountProfile(phone,orders);renderUsedSellerInbox(account);renderAccountBookmarkDeliveries(account);renderUsedConversations(account);
    const rentals=orders.flatMap(order=>(order.items||[]).filter(item=>item.type==="استعارة").map(item=>({order,item,stats:rentalDetailsFor(order,item)}))),alerts=rentals.filter(({order})=>order.status!=="ملغي"&&!order.rentalClosed).map(({order,item,stats})=>'<article class="rental-alert '+(stats.started&&stats.left<0?"late":stats.started&&stats.left<=3?"due-soon":"")+'"><strong>'+esc(item.title)+'</strong><span>'+(!stats.started?'طلب الاستعارة '+esc(order.status||"جديد")+' · يبدأ احتساب المدة بعد استلام الكتاب':stats.left<0?'متأخر '+stats.late+' يوم · الغرامة حتى الآن '+money(stats.fine):'متبقي '+stats.left+' يوم · موعد الإرجاع '+esc(stats.due.toLocaleDateString("ar-EG-u-nu-latn"))+' · الغرامة الحالية '+money(stats.fine))+'</span><small>كود الطلب '+esc(order.number)+'</small>'+(order.rentalExtensionNotice?'<small>'+esc(order.rentalExtensionNotice)+'</small>':'')+'</article>');
    const orderAlerts=orders.filter(order=>!["ملغي","مكتمل"].includes(order.status)).slice(-8).reverse().map(order=>'<article class="rental-alert"><strong>الطلب '+esc(order.number||"—")+'</strong><span>الحالة الحالية: '+esc(order.status||"جديد")+' · '+esc(order.paymentStatus||"بانتظار مراجعة الطلب")+'</span><a class="text-link" href="/?page=trackOrder&code='+encodeURIComponent(order.number||"")+'">تتبع الطلب</a></article>');
    const statusInbox=orders.flatMap(order=>(Array.isArray(order.statusHistory)?order.statusHistory:[]).map(item=>({order,item}))).sort((a,b)=>Date.parse(b.item.at||'')-Date.parse(a.item.at||''));
    const statusInboxMarkup=statusInbox.length?'<section class="raf-status-inbox"><h3>صندوق وارد تحديثات طلباتك</h3>'+statusInbox.map(({order,item})=>'<article class="raf-order-notice"><strong>الطلب '+esc(order.number||'—')+' · '+esc(item.to||'تحديث')+'</strong><small>'+esc(item.at?new Date(item.at).toLocaleString('ar-EG-u-nu-latn'):'')+' · '+esc(item.actor||'الإدارة')+'</small><a href="/?page=trackOrder&code='+encodeURIComponent(order.number||'')+'" class="text-link">عرض الطلب</a></article>').join('')+'</section>':'<p class="manage-empty">لما الإدارة تغيّر حالة طلب، هتلاقي هنا سجل التحديثات.</p>';
    const receiptHistory=orders.flatMap(order=>(Array.isArray(order.paymentReviewHistory)?order.paymentReviewHistory:[]).map(event=>({order,event})))
      .sort((a,b)=>String(b.event.at||'').localeCompare(String(a.event.at||''))).slice(0,30);
    const receiptInboxMarkup=receiptHistory.length?'<section class="raf-status-inbox"><h3>مراجعات إيصالات الدفع</h3>'+receiptHistory.map(({order,event})=>
      '<article class="raf-order-notice"><strong>طلب '+esc(order.number||'—')+' · '+esc(event.action==='approve'?'تم اعتماد إيصال التحويل':event.action==='reject'?'الإيصال مرفوض، ارفع صورة بديلة':'إيصال جديد تحت المراجعة')+'</strong><small>'+esc(event.at?new Date(event.at).toLocaleString('ar-EG-u-nu-latn'):'')+' · '+esc(event.actor||'')+(event.reason?' · '+esc(event.reason):'')+'</small></article>').join('')+'</section>':'';
    const bookmarkDeliveries=account?readArray("el3rab-v2-service-requests").filter(item=>item.details?.finalDesignSource&&window.RAF_CUSTOMER_DELIVERY.bookmarkBelongs(item,account,customerAccounts())):[];
    const giftDeliveries=account?(data.commerce.giftCards||[]).filter(card=>card.issuedAt&&window.RAF_GIFT_WALLET.belongs(card,account)):[];
    const deliveryNotices=bookmarkDeliveries.map(item=>'<article class="raf-order-notice"><strong>Bookmark: تم تسليم التصميم</strong><small>'+esc(item.details?.deliveredAt||item.deliveredAt||'')+'</small></article>')
      .concat(giftDeliveries.map(card=>'<article class="raf-order-notice"><strong>Gift Card: بطاقة مستلمة</strong><small>'+esc(card.code||'')+' · '+money(card.balance)+'</small></article>'));
    const deliveryInboxMarkup=deliveryNotices.length?'<section class="raf-status-inbox"><h3>تسليمات Bookmark وGift Card</h3>'+deliveryNotices.join('')+'</section>':'';
    $("#accountNotifications").innerHTML='<div class="raf-account-inbox-label"><h3>تنبيهات حسابك</h3><small>الإشعارات المحلية تظهر هنا؛ الإرسال إلى الأجهزة الأخرى يحتاج خادم.</small></div>'+deliveryInboxMarkup+statusInboxMarkup+receiptInboxMarkup+(orderAlerts.length||alerts.length?'' :'<p class="manage-empty">لا توجد طلبات نشطة أو تنبيهات حاليًا.</p>')+(orderAlerts.length||alerts.length?'<strong>الطلبات والاستعارات النشطة</strong>'+orderAlerts.join('')+alerts.join(''):'');
    window.RAF_LIBRARY_PROGRAM?.renderInbox(account?.id||"");
    // Original notification view retained as a fallback for older records.

    if($("#rentalLookupResult").dataset.lookup!="")$("#rentalLookupResult").innerHTML='<p class="manage-empty">اكتب اسم الكتاب أو كوده أو كود الطلب لعرض المدة والغرامة.</p>';
    const returnRequests=phone?readArray("el3rab-v2-service-requests").filter(request=>phoneDigits(request.phone)===phoneDigits(phone)&&request.serviceKey==="order-return"):[];
    const returnSteps=(data.settings.statuses&&data.settings.statuses.returns)||["تقديم طلب الإرجاع","تم تأكيد الطلب","جاري التسليم","تم الاستلام","جاري مراجعة المنتج","تم تحويل فلوس","مكتمل"];
    $("#accountOrders").innerHTML=orders.length?orders.slice().reverse().map(order=>{const req=returnRequests.find(item=>item.orderNumber===order.number),returnMarkup=req?'<div class="return-tracking-card"><strong>طلب الإرجاع · '+esc(req.trackingCode||"بدون كود")+'</strong><small>السبب: '+esc(req.reason||"—")+'</small><span>'+esc(req.returnStatus||"تقديم طلب الإرجاع")+'</span><small>مبلغ الاسترداد المتوقع: '+money(req.refundAmount||0)+'</small><ol>'+returnSteps.map(step=>'<li class="'+(returnSteps.indexOf(step)<=returnSteps.indexOf(req.returnStatus||returnSteps[0])?"is-done":"")+'">'+esc(step)+'</li>').join("")+'</ol><a class="text-link" href="/?page=trackOrder&code='+encodeURIComponent(req.trackingCode||"")+'">تتبع الإرجاع</a>'+(req.returnStatus==="تم تحويل فلوس"?'<button type="button" class="account-complete" data-close-return="'+esc(req.trackingCode)+'">إقفال طلب الإرجاع</button>':"")+'</div>':'',canReturn=["تم التسليم","مكتمل"].includes(order.status)&&!req;return '<article class="account-order"><div class="account-order-head"><strong>'+esc(order.number)+'</strong><span>'+esc(order.status||"جديد")+'</span></div><small>'+esc(new Date(order.createdAt||Date.now()).toLocaleDateString("ar-EG-u-nu-latn"))+' · '+money(order.total)+'</small><div class="account-order-books">'+(order.items||[]).map(item=>{const product=bookById(item.id);return '<div class="account-order-book">'+(product?'<a class="account-order-cover-link" href="/?page=bookDetail&book='+encodeURIComponent(product.id)+'" aria-label="تفاصيل '+esc(item.title||"الكتاب")+'">'+cover(product,true)+'</a>':'<div class="mini-cover">📚</div>')+'<div><strong>'+esc(item.title||"كتاب")+'</strong><small>'+esc(item.type||"ورقي")+' · '+Number(item.quantity||1)+' × '+money(item.price||0)+'</small></div></div>'}).join("")+'</div><dl class="account-order-invoice"><div><dt>المنتجات قبل الخصم</dt><dd>'+money(order.subtotal??(order.items||[]).reduce((sum,item)=>sum+Number(item.price||0)*Number(item.quantity||1),0))+'</dd></div><div><dt>خصم القسيمة'+(order.voucherCode?' ('+esc(order.voucherCode)+')':'')+'</dt><dd>− '+money(order.voucherDiscount||0)+'</dd></div><div><dt>بطاقة الهدية'+(order.giftCardCode?' ('+esc(order.giftCardCode)+')':'')+'</dt><dd>− '+money(order.giftDiscount||0)+'</dd></div><div><dt>خصم النقاط</dt><dd>− '+money(order.pointDiscount||0)+'</dd></div><div><dt>التوصيل</dt><dd>'+money(order.shipping??0)+'</dd></div>'+(order.giftWrap?'<div><dt>تغليف الهدية</dt><dd>'+money(order.giftWrap.fee||0)+'</dd></div>':'')+(Number(order.metroDiscount||0)>0?'<div><dt>خصم المترو</dt><dd>− '+money(order.metroDiscount)+'</dd></div>':'')+'<div class="invoice-final"><dt>الإجمالي النهائي</dt><dd>'+money(order.total)+'</dd></div>'+(Number(order.usedPoints||0)>0?'<div><dt>النقاط المستخدمة</dt><dd>'+Number(order.usedPoints).toLocaleString("en-US")+' نقطة</dd></div>':'')+'</dl>' +orderStatusTimelineMarkup(order)+(String(order.paymentStatus||'').startsWith('تم رفض الإيصال')?'<form class="raf-payment-resubmit" data-resubmit-payment="'+esc(order.number)+'"><label>الإيصال مرفوض — ارفع صورة تحويل جديدة<input type="file" name="paymentProof" accept="image/png,image/jpeg,image/webp" required></label><button type="submit">إعادة إرسال الإيصال للإدارة</button></form>':'')+'<a class="text-link" href="/?page=trackOrder&code='+encodeURIComponent(order.number)+'">تتبع الحالة</a>'+(order.status==="تم التسليم"?'<button type="button" class="account-complete" data-customer-complete="'+esc(order.number)+'">تأكيد استلامي وإكمال الطلب</button>':'')+(canReturn?'<button type="button" class="account-return-toggle" data-show-return="'+esc(order.number)+'">'+(order.kind==="borrow"?"طلب إرجاع الكتاب":"طلب إرجاع الأوردر")+'</button><form class="account-return-form" data-return-order="'+esc(order.number)+'" hidden><label>سبب الإرجاع<select name="reason" required><option value="">اختار السبب</option><option>الكتاب تالف</option><option>وصلني كتاب مختلف</option><option>الطلب ناقص</option><option>تأخير أو مشكلة في التوصيل</option><option>سبب آخر</option></select></label><label>تفاصيل إضافية<textarea name="details" rows="2" placeholder="اكتب تفاصيل تساعدنا في مراجعة الطلب"></textarea></label><fieldset class="return-item-picker"><legend>اختر عدد النسخ المطلوب إرجاعها (0 للنسخ التي ستحتفظ بها)</legend>'+(order.items||[]).map((row,i)=>'<label><span>'+esc(row.title||'كتاب')+' · '+esc(row.type||'ورقي')+'</span><input type="number" name="returnQty-'+i+'" min="0" max="'+Math.max(1,Number(row.quantity)||1)+'" step="1" value="'+Math.max(1,Number(row.quantity)||1)+'" inputmode="numeric"></label>').join('')+'</fieldset><button type="submit">إرسال طلب الإرجاع</button></form>':'')+returnMarkup+(Number(order.earnedPoints||0)>0&&order.pointsCredited?'<small class="account-order-points">أضيف إلى رصيدك '+Number(order.earnedPoints)+' نقطة بعد تأكيد الإدارة</small>':'')+'</article>'}).join(""):'<p class="manage-empty">لسه ما فيش طلبات مرتبطة بحسابك.</p>';
    const physicalMarkup=Array.from(owned.values()).map(item=>{const product=bookById(item.id),title=item.title||product?.title||"كتاب",rating=reviews.find(review=>review.productId===item.id);return '<article class="owned-book"><strong>'+esc(title)+'</strong><small>'+esc(item.type||product?.type||"نسخة مشتراة")+'</small><form class="account-review-form" data-review-book="'+esc(item.id)+'"><label>تقييمك<select name="rating" required><option value="">اختار التقييم</option>'+[5,4,3,2,1].map(value=>'<option value="'+value+'" '+(Number(rating?.rating)===value?'selected':'')+'>'+value+' نجوم</option>').join("")+'</select></label><label>رأيك<input name="text" value="'+esc(rating?.text||"")+'" placeholder="اكتب رأيك في الكتاب"></label><button type="submit">حفظ التقييم</button></form></article>'}).join("");
    const digitalMarkupFor=entries=>entries.map(({item,order,released})=>{const product=bookById(item.id),type=String(item.type||product?.type||"").toLowerCase(),isPdf=type==="pdf",title=item.title||product?.title||"كتاب رقمي",rating=reviews.find(review=>review.productId===item.id);return '<article class="owned-book owned-digital-book"><strong>'+esc(title)+'</strong><small>'+esc(isPdf?"كتاب PDF":"كتاب صوتي")+' · الطلب '+esc(order.number||"")+'</small>'+(released?'<div class="purchased-digital-content" data-purchased-digital="'+esc(item.id)+'"></div>':'<div class="raf-digital-preapproval-cover" role="img" aria-label="غلاف مقفول بسلاسل حتى تأكيد الطلب"><div class="raf-digital-obscured-art">'+(product?cover(product,true):'<div class="raf-digital-cover-fallback">كتاب رقمي</div>')+'</div><span class="raf-digital-chain raf-digital-chain-a" aria-hidden="true"></span><span class="raf-digital-chain raf-digital-chain-b" aria-hidden="true"></span><span class="raf-digital-chain-lock"><span aria-hidden="true">🔒</span><strong>لم يتم التأكيد</strong></span></div><div class="digital-lock-notice" role="status"><span class="digital-lock-symbol" aria-hidden="true">⛓ 🔒</span><span>النسخة على رفّك، لكنها مقفولة لحد ما الإدارة تؤكد الطلب والدفع.</span></div>')+(released?'<form class="account-review-form" data-review-book="'+esc(item.id)+'"><label>تقييمك<select name="rating" required><option value="">اختار التقييم</option>'+[5,4,3,2,1].map(value=>'<option value="'+value+'" '+(Number(rating?.rating)===value?'selected':'')+'>'+value+' نجوم</option>').join("")+'</select></label><label>رأيك<input name="text" value="'+esc(rating?.text||"")+'" placeholder="اكتب رأيك في الكتاب"></label><button type="submit">حفظ التقييم</button></form>':'')+'</article>'}).join("");
    const digitalEntries=Array.from(digital.values()),pdfMarkup=digitalMarkupFor(digitalEntries.filter(({item})=>String(item.type||'').toLowerCase()==='pdf')),audioMarkup=digitalMarkupFor(digitalEntries.filter(({item})=>String(item.type||'').toLowerCase()!=='pdf'));
    // One shelf list, not three extra book sections appended below the account page.
    // Each book keeps its media player, ownership and rating controls.
    const shelfBooks=[physicalMarkup,pdfMarkup,audioMarkup].filter(Boolean).join("");
    $("#accountOwnedBooks").innerHTML=shelfBooks||'<p class="manage-empty">رفّ المشتريات سيعرض الكتب والمحتوى الرقمي بعد تحقق الشراء أو استلامه.</p>';
    if(digital.size)mountPurchasedDigital(digitalEntries.filter(entry=>entry.released));
    $("#accountReviews").innerHTML=reviews.length?reviews.slice().reverse().map(review=>'<article class="account-review"><strong>'+esc(review.title||"كتاب")+'</strong><span>'+"★".repeat(Math.max(0,Math.min(5,Number(review.rating)||0)))+'</span><p>'+esc(review.text||"بدون تعليق")+'</p></article>').join(""):'<p class="manage-empty">تقييمات الكتب التي اشتريتها هتظهر هنا.</p>';
    const cards=account?(data.commerce.giftCards||[]).filter(card=>window.RAF_GIFT_WALLET.belongs(card,account)):[];
    // Revoke previous media preview URLs before the wallet is rebuilt.
    $("#accountGiftCards").querySelectorAll('img[data-object-url]').forEach(img=>{try{URL.revokeObjectURL(img.dataset.objectUrl)}catch(_){}});
    $("#accountGiftCards").innerHTML=cards.length?cards.map(card=>{
      const qr=String(card.qrImage||data.settings.giftCardQrImage||"");
      const historyCount=Number(card.usageCount||card.usageHistory&&card.usageHistory.length||0);
      const template=giftCardTemplates().find(row=>row.id===card.templateId);
      const art=String(card.templateImage||template?.image||"");
      const artwork=art?'<button class="raf-p118-gift-art-open" type="button" data-gift-wallet-zoom="'+esc(card.code)+'" aria-label="تكبير تصميم بطاقة الهدية"><img alt="تصميم بطاقة الهدية" loading="lazy" data-gift-wallet-art="'+esc(art)+'"></button>':'<p class="raf-p118-gift-no-art">لم يتم تحديد تصميم صورة لهذه البطاقة.</p>';
      return '<article class="gift-wallet-card">'+artwork+'<span class="gift-wallet-category">Gift Card</span><div class="gift-wallet-balance"><small>الرصيد المتبقي</small><strong>'+money(card.balance)+'</strong></div><p>الكود: <b>'+esc(card.code)+'</b> · الطلب '+esc(card.orderNumber||"—")+' · صالحة حتى '+esc(card.expiry||"بدون تاريخ انتهاء")+'</p><button class="raf-p118-gift-copy" type="button" data-gift-wallet-copy="'+esc(card.code)+'">نسخ الكود</button><button class="gift-card-download" type="button" data-download-gift="'+esc(card.code)+'">تنزيل البطاقة بالـ QR</button><details class="gift-wallet-history"><summary>سجل الاستخدام · '+historyCount.toLocaleString("en-US")+' مرة</summary><div class="gift-wallet-history-list">'+giftWalletUsageMarkup(card)+'</div></details>'+(qr?'':'<small>رمز QR سيظهر بعد رفعه من الإدارة.</small>')+'</article>'
    }).join(""):'<p class="manage-empty">ستظهر بطاقاتك هنا فور اعتماد الطلب من الإدارة.</p>';
    $("#accountGiftCards").querySelectorAll('[data-gift-wallet-art]').forEach(img=>applyGiftImage(img,img.dataset.giftWalletArt));
    if(cards.length){cards.forEach(card=>window.RAF_FONT_CATALOG?.ensureFamily(card.fontFamily).catch(()=>{}));}
    renderReadingList(account);
    renderStockNotifications(account);
    renderReadingChallenge(account);
  }
  // Resolve gift-card artwork only when the user downloads a card. No giant image
  // or even a hidden artwork element is inserted in the customer account page.
  async function loadGiftExportImage(source){
    const path=String(source||"");if(!path)return null;
    let url=path,temporary=false;
    if(path.startsWith("media:")){
      if(!window.EL3RAB_MEDIA)return null;
      const blob=await window.EL3RAB_MEDIA.get(path.slice(6));if(!blob)return null;
      url=URL.createObjectURL(blob);temporary=true;
    }else if(!(/^(https:\/\/|data:image\/|\/)/i.test(path)))return null;
    try{
      const image=new Image();
      await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url});
      return{image,release:()=>{if(temporary)URL.revokeObjectURL(url)}};
    }catch(error){if(temporary)URL.revokeObjectURL(url);throw error}
  }
  async function downloadGiftCardImage(code,article){
    const card=(data.commerce.giftCards||[]).find(item=>String(item.code||"").toUpperCase()===String(code||"").toUpperCase());
    if(!card||!article)return;
    let background=null,qr=null;
    try{
      await window.RAF_FONT_CATALOG?.ensureFamily(card.fontFamily);
      if(document.fonts?.load)await document.fonts.load((Number(card.fontWeight)||700)+" 24px "+JSON.stringify(card.fontFamily||"Tahoma"));
      background=await loadGiftExportImage(card.templateImage);
      qr=await loadGiftExportImage(card.qrImage||data.settings.giftCardQrImage);
      const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
      canvas.width=1600;canvas.height=900;ctx.fillStyle="#281416";ctx.fillRect(0,0,1600,900);
      if(background){const img=background.image,scale=Math.min(1600/img.naturalWidth,900/img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale;ctx.drawImage(img,(1600-w)/2,(900-h)/2,w,h)}
      ctx.direction="rtl";ctx.textAlign="center";const colorFor=field=>/^#[0-9a-f]{6}$/i.test(card.textColors?.[field]||"")?card.textColors[field]:(card.textColor||"#fff4dd");ctx.fillStyle=colorFor("recipient");
      ctx.font=(Number(card.fontWeight)||700)+' 34px '+(card.fontFamily||"Tahoma");ctx.fillText(card.recipient||"قارئ",1300,280,380);
      ctx.fillStyle=colorFor("code");ctx.font=(Number(card.fontWeight)||700)+' 21px '+(card.fontFamily||"Tahoma");ctx.fillText(card.code||"",1300,368,380);
      ctx.fillStyle=colorFor("amount");ctx.font=(Number(card.fontWeight)||700)+' 31px '+(card.fontFamily||"Tahoma");ctx.fillText(Number(card.amount||0).toLocaleString("ar-EG-u-nu-latn")+" ج.م",1300,470,380);
      ctx.fillStyle=colorFor("message");ctx.font=(Number(card.fontWeight)||700)+' 24px '+(card.fontFamily||"Tahoma");
      String(card.message||"").split(/\n/).slice(0,3).forEach((line,index)=>ctx.fillText(line,1160,615+index*38,600));
      if(card.sender){ctx.fillStyle=colorFor("sender");ctx.font=(Number(card.fontWeight)||700)+' 19px '+(card.fontFamily||"Tahoma");ctx.fillText("إهداء من "+card.sender,1010,765,360)}
      if(qr)ctx.drawImage(qr.image,1280,711,96,96);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));if(!blob)throw new Error("export");
      const link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download="gift-card-"+(card.code||Date.now())+".png";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    }catch(_){toast("تعذر تنزيل التصميم؛ جرّب بعد اكتمال تحميل الصورة والـ QR.")}
    finally{background?.release();qr?.release()}
  }
  async function mountPurchasedDigital(entries){
    for(const {item} of entries){
      const product=bookById(item.id);if(!product)continue;
      const type=String(item.type||product.type||"").toLowerCase(),isPdf=type==="pdf",sibling=(data.products||[]).find(row=>row.workId&&row.workId===product.workId&&row.type===(isPdf?'PDF':'كتاب صوتي'))||{};
      const source=isPdf?(product.fullPdfSource||product.pdfFullSource||sibling.fullPdfSource||sibling.pdfFullSource||""):(product.fullAudioSource||product.audioFullSource||sibling.fullAudioSource||sibling.audioFullSource||"");
      const host=$("[data-purchased-digital=\""+CSS.escape(String(item.id))+"\"]");if(!host)continue;
      if(!source){host.innerHTML='<small class="digital-file-missing">النسخة الكاملة لم تُرفع من الإدارة حتى الآن.</small>';continue}
      const chapterKey=isPdf?'pdfChapters':'audioChapters';const chunks=(product[chapterKey]?.length?product[chapterKey]:(sibling[chapterKey]||[])).filter(row=>row?.source);
      const chapters=chunks.length?chunks:[{title:product.title||'الكتاب كاملًا',source,pages:isPdf?Number(product.pdfPageCount)||0:0}];
      const reader=window.RAF_OWNED_DIGITAL;
      const resolve=async ref=>{
        if(!String(ref).startsWith('media:'))return String(ref);
        const blob=await window.EL3RAB_MEDIA.get(String(ref).slice(6));
        if(!blob)throw new Error('الملف مش موجود على المتصفح ده');
        return URL.createObjectURL(blob);
      };
      if(reader){const options={title:product.title,cover:product.coverImage||'',bookId:String(item.id),account:currentCustomer()?.username||currentCustomer()?.phone||'device',chapters,resolve};
        if(isPdf)reader.mountPdf(host,options);else reader.mountAudio(host,options);
      }else{
        host.innerHTML='<small class="digital-file-missing">المشغل غير متاح الآن. حدث الصفحة ثم جرّب.</small>';
      }
    }
  }
  const tradeReviewsKey="el3rab-v2-trade-reviews";
  function tradeIsComplete(status){return status==="مكتمل"||String(status||"").includes("إكمال المقايضة")}
  function completedTradeRequests(phone){const target=phoneDigits(phone);return target?readArray("el3rab-v2-service-requests").filter(request=>request.serviceKey==="trade-interest"&&tradeIsComplete(request.status)&&[request.phone,request.details&&request.details.listingOwnerPhone].some(value=>phoneDigits(value)===target)):[]}
  function tradeRatingSummary(phone){const target=phoneDigits(phone),reviews=readArray(tradeReviewsKey).filter(review=>phoneDigits(review.targetPhone)===target),orders=completedTradeRequests(phone);return{count:orders.length,reviews,average:reviews.length?reviews.reduce((sum,review)=>sum+Number(review.rating||0),0)/reviews.length:0}}
  function renderPublicReaderProfile(identifier){
    const host=$("#publicReaderProfile");if(!host)return;
    const account=customerAccounts().find(item=>item.username===String(identifier||"").toLowerCase()||phoneDigits(item.phone)===phoneDigits(identifier));
    if(!account){host.innerHTML='<a class="text-link" href="/?page=tradeBooks">← ارجع للمقايضة</a><div class="manage-empty">ملف القارئ غير متاح أو غير عام.</div>';return}
    const phone=account.phone,profile=tradeRatingSummary(phone),ids=account.publicReadingList!==false?(account.readingList||[]):[];
    const loanReviews=accountOrdersFor(phone).filter(order=>(order.items||[]).some(item=>item.type==="استعارة")&&order.managerRentalRating);
    const loanAverage=loanReviews.length?loanReviews.reduce((sum,order)=>sum+Number(order.managerRentalRating.rating||0),0)/loanReviews.length:0;
    host.innerHTML='<a class="text-link" href="/?page=tradeBooks">← ارجع للمقايضة</a><div class="section-heading"><div><span class="eyebrow"><i></i> ملف قارئ</span><h1>'+esc(account.displayName||"قارئ")+' <em>من مجتمع المكتبة</em></h1><p>المكتبة تتيح مساحة للتقييم بين أطراف المقايضة؛ الاتفاق والتسليم بينهما مباشرة.</p></div></div><div class="reader-profile-stats"><article><small>مبادلات مكتملة</small><strong>'+profile.count+'</strong></article><article><small>متوسط تقييم القراء</small><strong>'+(profile.reviews.length?profile.average.toFixed(1)+" ★":"جديد")+'</strong></article><article><small>تقييم الإدارة للاستعارة</small><strong>'+(loanReviews.length?loanAverage.toFixed(1)+" ★":"لا يوجد")+'</strong></article></div><h2>قائمة أريد قراءته</h2><div class="account-owned-grid">'+(ids.length?ids.map(id=>{const product=bookById(id);return product?'<a class="owned-book raf-reading-book" href="/?page=bookDetail&book='+encodeURIComponent(id)+'">'+cover(product,true)+'<span class="raf-reading-details"><strong>'+esc(product.title)+'</strong><small>'+esc(product.author||"")+'</small></span></a>':''}).join(""):'<p class="manage-empty">لم يضف القارئ كتبًا إلى قائمته العامة بعد.</p>')+'</div><h2>تقييمات القراء للمبادلات</h2><div class="community-list">'+(profile.reviews.length?profile.reviews.slice().reverse().map(review=>'<article class="community-card"><strong>'+esc(review.reviewerName||"قارئ")+' · '+Number(review.rating)+' ★</strong><p>'+esc(review.text||"")+'</p></article>').join(""):'<p class="manage-empty">لا توجد تعليقات بعد.</p>')+'</div><h2>تقييم الإدارة للاستعارة</h2><div class="community-list">'+(loanReviews.length?loanReviews.map(order=>'<article class="community-card"><strong>'+Number(order.managerRentalRating.rating||0)+' ★ · '+esc(order.number||"طلب استعارة")+'</strong><p>'+esc(order.managerRentalRating.comment||"")+'</p></article>').join(""):'<p class="manage-empty">لا يوجد تقييم استعارة مسجل بعد.</p>')+'</div>';
  }
  function renderReaderAccountProfile(phone,orders){
    const host=$("#readerProfileSummary"),queue=$("#tradeReviewQueue");if(!host||!queue)return;
    if(!phone){host.innerHTML='<h3>ملف القارئ</h3><p>اكتب رقم هاتفك لعرض عدد المبادلات وتقييم القراء وتقييم الإدارة للاستعارة.</p>';queue.innerHTML='<p class="manage-empty">تقييم المبادلة يظهر بعد اكتمالها.</p>';return}
    const profile=tradeRatingSummary(phone),loanRatings=orders.filter(order=>(order.items||[]).some(item=>item.type==="استعارة")&&order.managerRentalRating),loanAverage=loanRatings.length?loanRatings.reduce((sum,order)=>sum+Number(order.managerRentalRating.rating||0),0)/loanRatings.length:0;
    host.innerHTML='<h3>ملف القارئ</h3><div class="reader-profile-stats"><article><small>مبادلات مكتملة</small><strong>'+profile.count+'</strong></article><article><small>تقييم القراء</small><strong>'+(profile.reviews.length?profile.average.toFixed(1)+" ★":"جديد")+'</strong></article><article><small>تقييم الإدارة للاستعارة</small><strong>'+(loanRatings.length?loanAverage.toFixed(1)+" ★":"لا يوجد")+'</strong></article></div><div class="community-list">'+(profile.reviews.length?profile.reviews.slice().reverse().map(review=>'<article class="community-card"><strong>'+esc(review.reviewerName||"قارئ")+' · '+Number(review.rating)+' ★</strong><p>'+esc(review.text||"")+'</p></article>').join(""):'<p class="manage-empty">تعليقات المبادلات ستظهر هنا.</p>')+'</div>';
    if(loanRatings.length)host.innerHTML+='<h4>تقييم الإدارة للاستعارة</h4><div class="community-list">'+loanRatings.map(order=>'<article class="community-card"><strong>'+Number(order.managerRentalRating.rating||0)+' ★ · '+esc(order.number)+'</strong><p>'+esc(order.managerRentalRating.comment||"")+'</p></article>').join("")+'</div>';
    const requests=completedTradeRequests(phone),allReviews=readArray(tradeReviewsKey),pending=requests.filter(request=>!allReviews.some(review=>review.requestId===request.id&&phoneDigits(review.reviewerPhone)===phoneDigits(phone)));
    queue.innerHTML=pending.length?pending.map(request=>{const owner=phoneDigits(request.details&&request.details.listingOwnerPhone)===phoneDigits(phone),targetPhone=owner?request.phone:request.details&&request.details.listingOwnerPhone,targetName=owner?request.customer:request.details&&request.details.listingOwner;return '<form class="trade-review-form" data-trade-review="'+esc(request.id)+'" data-target-phone="'+esc(targetPhone||"")+'" data-target-name="'+esc(targetName||"قارئ")+'"><strong>قيّم '+esc(targetName||"الطرف الآخر")+' بعد مقايضة '+esc(request.details&&request.details.offered||"كتاب")+'</strong><label>التقييم<select name="rating" required><option value="">اختار من 1 إلى 5</option><option value="5">5 نجوم</option><option value="4">4 نجوم</option><option value="3">3 نجوم</option><option value="2">نجمتان</option><option value="1">نجمة واحدة</option></select></label><label>تعليق<input name="text" placeholder="اكتب تعليقك"></label><button type="submit">حفظ التقييم</button></form>'}).join(""):'<p class="manage-empty">مفيش تقييمات مقايضة منتظرة.</p>';
    const account=currentCustomer(),records=readArray("el3rab-v2-service-requests");
    if(account){
      const incoming=records.filter(req=>req.serviceKey==="trade-interest"&&req.status==="بانتظار قرار صاحب الكتاب"&&req.details?.listingOwnerUsername===account.username);
      const awaiting=records.filter(req=>req.serviceKey==="trade-interest"&&req.status==="بانتظار تأكيد مقدم الطلب"&&req.username===account.username);
      const incomingMarkup=incoming.map(req=>{const candidates=(req.details?.candidateListingIds||[]).map(id=>records.find(item=>item.id===id)).filter(item=>window.RAF_TRADE_WORKFLOW.activeListing(item));return '<form class="trade-owner-choice" data-trade-owner-choice="'+esc(req.id)+'"><strong>طلب مقايضة من '+esc(req.customer||req.username)+' على كتاب '+esc(req.details?.offered||'')+'</strong><label>اختار كتابًا من الكتب المعروضة من الطرف التاني<select name="candidate" required>'+candidates.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.details?.offered||'كتاب')+'</option>').join('')+'</select></label><button type="submit" '+(!candidates.length?'disabled':'')+'>موافق على الكتاب المختار</button> <button type="button" data-trade-reject="'+esc(req.id)+'">رفض المقايضة</button></form>'}).join('');
      const awaitingMarkup=awaiting.map(req=>'<article class="trade-final-confirm"><strong>تأكيد المقايضة النهائي</strong><p>الكتاب: '+esc(req.details?.offered||'')+' مقابل: '+esc(req.details?.selectedOfferedTitle||'')+'</p><small>هيتخصم 100 نقطة منك ومن صاحب الكتاب فقط بعد التأكيد النهائي. لازم كل طرف عنده 200 نقطة قبل الخصم.</small><button type="button" data-trade-final-confirm="'+esc(req.id)+'">أوافق نهائيًا على المقايضة</button></article>').join('');
      if(incomingMarkup||awaitingMarkup)queue.insertAdjacentHTML('afterbegin','<section class="trade-inbox-decisions"><h3>موافقات المقايضة</h3>'+incomingMarkup+awaitingMarkup+'</section>');
    }
  }
  function renderFaq(){
    const host=$("#faqList");if(!host)return;
    const items=(data.settings&&data.settings.faqs)||[];
    host.innerHTML=items.length?items.map((item,index)=>
      '<article class="faq-item raf-faq-card"><button type="button" class="raf-faq-toggle" data-faq-toggle="'+index+'" aria-expanded="false" aria-label="عرض أو إخفاء الإجابة">'+
      '<span class="raf-faq-front"><small>السؤال '+(index+1)+'</small><strong>'+esc(item.question)+'</strong><span class="raf-faq-hint">اضغط لرؤية الإجابة ↻</span></span>'+
      '<span class="raf-faq-back" aria-hidden="true"><small>الإجابة</small><span class="raf-faq-answer">'+esc(item.answer)+'</span><span class="raf-faq-hint">اضغط للعودة للسؤال ↻</span></span>'+
      '</button></article>').join(""):'<p class="manage-empty">الأسئلة الشائعة هتظهر هنا لما تضيفها من الإدارة.</p>';
    if(!host.dataset.rafFaqBound){
      host.dataset.rafFaqBound="1";
      host.addEventListener("click",event=>{
        const button=event.target.closest("[data-faq-toggle]");if(!button)return;
        const card=button.closest(".raf-faq-card");if(!card)return;
        const open=card.classList.toggle("raf-faq-open");button.setAttribute("aria-expanded",String(open));
        card.querySelector(".raf-faq-back")?.setAttribute("aria-hidden",String(!open));
      });
    }
  }
  function renderAccountAuthStatus(account){const host=$("#accountAuthStatus");if(!host)return;host.innerHTML=account?'<p>أهلًا، <strong>'+esc(account.displayName||account.username)+'</strong> · '+esc(account.email)+'</p><button type="button" data-logout>تسجيل الخروج</button>':'<p>أنشئ حسابًا لمتابعة الطلبات والنقاط والتنبيهات، وحفظ الكتب وتحدي القراءة.</p><button type="button" data-open-auth>تسجيل / إنشاء حساب</button>'}
  const stockWaitlistKey="el3rab-v2-stock-waitlist";
  function renderReadingList(account){const host=$("#readingListItems"),share=$("#publicReadingListLink");if(!host||!share)return;if(!account){host.innerHTML='<p class="manage-empty">سجّل الدخول لحفظ قائمة أريد قراءته.</p>';share.hidden=true;return}const ids=account.readingList||[];host.innerHTML=ids.length?ids.map(id=>{const product=bookById(id);return product?'<article class="owned-book raf-reading-book"><a class="raf-reading-cover" href="/?page=bookDetail&book='+encodeURIComponent(id)+'">'+cover(product,true)+'</a><span class="raf-reading-details"><a href="/?page=bookDetail&book='+encodeURIComponent(id)+'"><strong>'+esc(product.title)+'</strong></a><small>'+esc(product.author||"")+'</small><button type="button" data-remove-reading="'+esc(id)+'">إزالة من قائمتي</button></span></article>':''}).join(""):'<p class="manage-empty">اضغط القلب على أي كتاب لإضافته لقائمتك.</p>';share.href="/?page=readerProfile&username="+encodeURIComponent(account.username);share.hidden=!ids.length}
  function renderStockNotifications(account){
    const host=$("#stockNotifications");if(!host)return;
    if(!account){host.innerHTML="";return}
    const helper=window.RAF_STOCK_WAITLIST;
    const result=helper?helper.restockForAccount(readArray(stockWaitlistKey),account,data.products||[]):{waiting:readArray(stockWaitlistKey),account,changed:false};
    if(result.changed){localStorage.setItem(stockWaitlistKey,JSON.stringify(result.waiting));saveCustomer(result.account)}
    const notices=result.account.stockNotices||[];
    host.innerHTML=notices.length?'<strong>صندوق الوارد — تنبيهات توفر المنتجات</strong>'+notices.slice().reverse().map(item=>'<article class="rental-alert"><strong>'+esc(item.title||bookById(item.productId)?.title||"منتج")+'</strong><span>المنتج متاح الآن في المخزون.</span></article>').join(""):"";
  }
  function renderReadingChallenge(account){const progress=$("#readingChallengeProgress"),challenge=account&&account.challenge;if(!progress)return;if(!account){progress.innerHTML='<p class="manage-empty">سجّل الدخول لبدء تحدي القراءة.</p>';return}const form=$("#readingChallengeForm");if(challenge&&form){form.elements.goal.value=challenge.goal||"";form.elements.deadline.value=challenge.deadline||""}if(!challenge){progress.innerHTML='<p class="manage-empty">حدد هدفًا وموعدًا ثم أضف الكتب التي أنهيت قراءتها.</p>';return}const read=(account.readBooks||[]).length,goal=Number(challenge.goal)||1,milestones=(data.settings.readingMilestones||[{count:3,reward:"هدية من المكتبة"},{count:5,reward:"قسيمة خصم"}]);progress.innerHTML='<div class="challenge-progress"><strong>'+read+' / '+goal+' كتاب</strong><p>الموعد النهائي: '+esc(challenge.deadline||"—")+'</p><progress max="'+goal+'" value="'+Math.min(read,goal)+'"></progress><div>'+milestones.map(item=>'<small class="'+(read>=Number(item.count)?"milestone-done":"")+'">'+esc(item.count)+' كتب · '+esc(item.reward)+'</small>').join("")+'</div>'+(read>=goal?'<b>اكتمل التحدي! تواصل مع المكتبة لاستلام المكافأة.</b>':"")+'</div><ul>'+(account.readBooks||[]).map(item=>'<li>'+esc(item.title)+' · '+esc(item.date||"")+'</li>').join("")+'</ul>'}
  function toggleReadingList(id){const account=currentCustomer();if(!account){$("#authDialog").showModal();return}account.readingList=account.readingList||[];account.readingList=account.readingList.includes(id)?account.readingList.filter(item=>item!==id):[...account.readingList,id];saveCustomer(account);renderCatalog();renderBestsellers();renderGenreSections();renderInventorySections();renderWeeklyDeal();renderAccount();toast(account.readingList.includes(id)?"اتضاف الكتاب لقائمة أريد قراءته.":"اتشال الكتاب من القائمة.")}
  let forgotOtpState=null;
  function setupCustomerAuth(){
    const loginIdentity=$("#loginForm input[name=username]");if(loginIdentity&&loginIdentity.parentElement)loginIdentity.parentElement.firstChild.textContent="اسم المستخدم أو البريد أو رقم الهاتف (اختياري مع Universal Password)";
    const forgotForm=$("#forgotPasswordForm"),forgotIntro=forgotForm&&forgotForm.querySelector("p"),forgotIdentity=forgotForm&&forgotForm.querySelector("input[name=identity]"),forgotPhone=forgotForm&&forgotForm.querySelector("input[name=phone]"),forgotCode=forgotForm&&forgotForm.querySelector("input[name=recoveryCode]");if(forgotIntro)forgotIntro.textContent="أدخل البريد ورقم الهاتف المسجلين، ثم اطلب رمز التحقق. في المعاينة المحلية يظهر الرمز كتنبيه بدل إرساله.";if(forgotIdentity&&forgotIdentity.parentElement)forgotIdentity.parentElement.firstChild.textContent="اسم المستخدم أو البريد أو رقم الهاتف";if(forgotCode&&forgotCode.parentElement)forgotCode.parentElement.firstChild.textContent="رمز التحقق";if(forgotPhone&&!forgotForm.querySelector("input[name=email]")){forgotPhone.parentElement.insertAdjacentHTML("beforebegin",'<label>البريد الإلكتروني المسجل<input name="email" type="email" autocomplete="email" required></label>');forgotPhone.parentElement.insertAdjacentHTML("afterend",'<button class="button button-soft" type="button" id="forgotOtpSend">إرسال رمز التحقق</button>')}
    $("#authClose").addEventListener("click",()=>$("#authDialog").close());
    document.addEventListener("click",event=>{
      const choice=event.target.closest("[data-account-auth]");
      if(choice){
        const signUp=choice.dataset.accountAuth==="signup";
        $("#forgotPasswordForm").hidden=true;
        $("#registerForm").hidden=!signUp;
        $("#loginForm").hidden=signUp;
        $("#forgotPasswordOpen").hidden=signUp;
        if(!$("#authDialog").open)$("#authDialog").showModal();
        (signUp?$("#registerForm"):$("#loginForm")).querySelector("input")?.focus();
        return;
      }
      if(event.target.closest("[data-open-auth]")){$("#registerForm").hidden=false;$("#loginForm").hidden=false;$("#forgotPasswordOpen").hidden=false;$("#forgotPasswordForm").hidden=true;$("#authDialog").showModal()};const logout=event.target.closest("[data-logout]");if(logout){sessionStorage.removeItem(impersonationKey);localStorage.removeItem(customerSessionKey);document.dispatchEvent(new Event("raf:customer-session-changed"));renderAccount();toast("اتسجل خروجك.")}});
    $("#registerForm").addEventListener("submit",async event=>{event.preventDefault();const fields=new FormData(event.target),username=String(fields.get("username")||"").trim().toLowerCase(),email=String(fields.get("email")||"").trim().toLowerCase(),phone=window.RAF_EG_PHONE.normalize(fields.get("phone")),secondaryPhone=window.RAF_EG_PHONE.normalize(fields.get("secondaryPhone")),accounts=customerAccounts();if(!window.RAF_EG_PHONE.isValidOptionalEgyptNational(secondaryPhone)){toast("رقم الهاتف الاحتياطي لو مكتوب لازم يكون 11 رقمًا ويبدأ بـ01.");return}if(!window.RAF_EG_PHONE.isValidEgyptNational(phone)){toast("رقم الهاتف المصري لازم يكون 11 رقمًا ويبدأ بـ01.");return}if(accounts.some(item=>item.username===username||item.email===email||phoneDigits(item.phone)===phoneDigits(phone))){toast("اسم المستخدم أو البريد أو الهاتف مستخدم بالفعل.");return}try{const account={id:"reader-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),username,displayName:String(fields.get("displayName")||"").trim(),email,phone,phoneCountryCode:"+20",secondaryPhone,secondaryPhoneCountryCode:"+20",passwordHash:await passwordDigest(fields.get("password")),points:0,readingList:[],readBooks:[],challenge:null,publicReadingList:true,createdAt:new Date().toISOString()};saveCustomer(account);sessionStorage.removeItem(impersonationKey);localStorage.setItem(customerSessionKey,account.id);document.dispatchEvent(new Event("raf:customer-session-changed"));localStorage.setItem(accountPhoneKey,phone);event.target.reset();$("#authDialog").close();showCustomerWelcome(account,'auth');renderAll();renderAccount();continueAfterCustomerLogin(account)}catch(_){toast("تعذر إنشاء الحساب على هذا المتصفح.")}});
    $("#loginForm").addEventListener("submit",async event=>{event.preventDefault();const fields=new FormData(event.target),identity=String(fields.get("username")||"").trim().toLowerCase();try{
      const hash=await passwordDigest(fields.get("password")),universal=await masterLoginPass(fields.get("password"));
      const account=identity?customerAccounts().find(item=>item.username===identity||item.email===identity||phoneDigits(item.phone)===phoneDigits(identity)):null;
      if(universal&&!identity){sessionStorage.setItem(handoffKey,JSON.stringify({role:"owner",at:Date.now()}));location.assign("admin.html");return}
      if(universal&&!account){const employee=readArray("el3rab-v2-employee-accounts").find(item=>String(item.username||"").toLowerCase()===identity);if(employee){sessionStorage.setItem(handoffKey,JSON.stringify({role:"employee",employeeId:employee.id,at:Date.now()}));location.assign("admin.html");return}}
      if(!account||account.passwordHash!==hash&&!universal){toast("بيانات الدخول مش صحيحة.");return}
      if(account.blocked&&!universal){toast("الحساب موقوف مؤقتًا. تواصل مع المكتبة لمعرفة السبب.");return}
      if(universal){sessionStorage.setItem(impersonationKey,JSON.stringify({actor:"owner",accountId:account.id,username:account.username,at:Date.now()}));auditUniversalAccess("universal_login","customer",account)}
      else sessionStorage.removeItem(impersonationKey);
      trackActivity("login",account.id,account.username,1);localStorage.setItem(customerSessionKey,account.id);document.dispatchEvent(new Event("raf:customer-session-changed"));localStorage.setItem(accountPhoneKey,account.phone||"");event.target.reset();$("#authDialog").close();showCustomerWelcome(account,'auth');renderAll();renderAccount();continueAfterCustomerLogin(account)
    }catch(_){toast("تسجيل الدخول المحلي غير متاح في هذا المتصفح.")}});
    $("#forgotPasswordOpen").addEventListener("click",()=>{$("#registerForm").hidden=true;$("#loginForm").hidden=true;$("#forgotPasswordForm").hidden=false});
    $("#forgotPasswordCancel").addEventListener("click",()=>{forgotOtpState=null;$("#forgotPasswordForm").reset();$("#forgotPasswordForm").hidden=true;$("#registerForm").hidden=false;$("#loginForm").hidden=false});
    $("#forgotOtpSend")?.addEventListener("click",()=>{const fields=new FormData($("#forgotPasswordForm")),identity=String(fields.get("identity")||"").trim().toLowerCase(),email=String(fields.get("email")||"").trim().toLowerCase(),phone=String(fields.get("phone")||"").trim(),account=customerAccounts().find(item=>(item.username===identity||item.email===identity||phoneDigits(item.phone)===phoneDigits(identity))&&String(item.email||"").toLowerCase()===email&&phoneDigits(item.phone)===phoneDigits(phone));if(!account){toast("البيانات لا تطابق حسابًا مسجلًا على هذا الجهاز.");return}const code=String(Math.floor(100000+Math.random()*900000));forgotOtpState={accountId:account.id,code,expires:Date.now()+5*60*1000};toast("رمز المعاينة المحلي: "+code+" · صالح 5 دقائق")});
    $("#forgotPasswordForm").addEventListener("submit",async event=>{event.preventDefault();const fields=new FormData(event.target),identity=String(fields.get("identity")||"").trim().toLowerCase(),accounts=customerAccounts(),account=accounts.find(item=>item.id===forgotOtpState?.accountId)||accounts.find(item=>item.username===identity||item.email===identity||phoneDigits(item.phone)===phoneDigits(identity)),entered=String(fields.get("recoveryCode")||"").trim(),universal=await masterChangePass(entered),otpValid=!!(account&&forgotOtpState&&forgotOtpState.accountId===account.id&&forgotOtpState.expires>Date.now()&&forgotOtpState.code===entered),password=String(fields.get("password")||"");if(!account||!universal&&!otpValid){toast("رمز التحقق غير صحيح أو انتهت صلاحيته.");return}if(password.length<8||password!==fields.get("confirmPassword")){toast("تأكد من كلمة المرور الجديدة؛ 8 أحرف على الأقل ولازم تتطابق.");return}try{account.passwordHash=await passwordDigest(password);saveCustomer(account);forgotOtpState=null;event.target.reset();event.target.hidden=true;$("#registerForm").hidden=false;$("#loginForm").hidden=false;toast("اتحدّثت كلمة المرور. سجّل دخولك بالكلمة الجديدة.")}catch(_){toast("تعذر تحديث كلمة المرور محليًا.")}});
  }
  function fillCheckoutForCustomer(account){if(!account)return;$("#checkoutName").value=account.displayName||account.username;$("#checkoutPhone").value=account.phone||"";$("#checkoutSecondaryPhone").value=account.secondaryPhone||"";$("#checkoutEmail").value=account.email||"";const addresses=Array.isArray(account.addresses)?account.addresses:[],selector=$("#checkoutSavedAddress"),wrap=$("#checkoutSavedAddressWrap");if(selector&&wrap){wrap.hidden=addresses.length===0;selector.innerHTML='<option value="">استخدم عنوانًا جديدًا</option>'+addresses.map((a,i)=>'<option value="'+i+'">'+esc((a.governorate||"")+" · "+(a.city||"")+" · "+(a.street||""))+'</option>').join("");if(!selector.dataset.bound){selector.dataset.bound="1";selector.addEventListener("change",()=>{const chosen=(currentCustomer()?.addresses||[])[Number(selector.value)];if(!chosen)return;for(const [key,value] of Object.entries(chosen)){const node=$("#checkout"+key.charAt(0).toUpperCase()+key.slice(1));if(node)node.value=value||""}$("#checkoutGovernorate").dispatchEvent(new Event("input"));toast("اتحمّل العنوان المحفوظ.")})}}}
  let tradeCoverUrls=[];
  async function renderTradeListings(){
    const host=$("#tradeListings");if(!host)return;
    tradeCoverUrls.forEach(url=>URL.revokeObjectURL(url));tradeCoverUrls=[];
    const requests=readArray("el3rab-v2-service-requests");
    const listed=requests.filter(item=>window.RAF_TRADE_WORKFLOW?.activeListing(item)&&String(item.details?.language||"ar")===activeCatalogLanguage);
    const instructions=data.settings?.trade?.instructions||"المكتبة وسيط بين الطرفين.";
    $("#tradeInstructions").textContent=instructions;
    host.innerHTML=listed.length?listed.map((item,index)=>{
      const d=item.details||{},account=currentCustomer(),profile=tradeRatingSummary(item.phone||"");
      const rating=profile.reviews.length?profile.average.toFixed(1):"جديد";
      const candidateBooks=account?requests.filter(row=>window.RAF_TRADE_WORKFLOW?.activeListing(row)&&row.details?.ownerUsername===account.username):[];
      const source=String(d.bookPhotoSource||"");
      const detailsMarkup='<p>حالة الكتاب: '+esc(d.condition||"غير محددة")+'</p><p>نوع الغلاف: '+esc(d.coverType||"غير محدد")+'</p><p>الناشر: '+esc(d.publisher||"غير محدد")+'</p>'+(d.pages?'<p>الصفحات: '+esc(d.pages)+'</p>':'')+'<p>يريد مقابله: '+esc(d.wanted||"ينتظر الاقتراح")+'</p>';
      return '<article class="trade-listing trade-book-card"><div class="trade-book-cover" data-trade-photo="'+esc(source)+'"><span>📚</span></div><h3>'+esc(d.offered||"كتاب معروض")+'</h3><p>دار النشر: '+esc(d.publisher||"غير محددة")+'</p><button type="button" class="button button-soft" data-open-trade-details="'+index+'">عرض تفاصيل الكتاب</button><dialog class="trade-book-dialog" data-trade-dialog="'+index+'"><h3>'+esc(d.offered||"كتاب معروض")+'</h3>'+detailsMarkup+'<p>صاحب الكتاب: '+esc(item.customer||item.name||"قارئ")+' · '+profile.count+' مبادلة مكتملة · ★ '+rating+'</p><button type="button" data-close-trade-details>إغلاق</button></dialog><p><a class="text-link" href="/?page=readerProfile&username='+encodeURIComponent(d.ownerUsername||"")+'">ملف القارئ</a></p><form class="trade-interest-form" data-trade-listing="'+esc(item.id||item.createdAt)+'"><label>اسمك<input name="name" value="'+esc(account?.displayName||"")+'" required></label><label>رقم هاتفك<input name="phone" type="tel" value="'+esc(account?.phone||"")+'" required></label><p class="trade-offered-list-hint">'+(candidateBooks.length?'صاحب الكتاب هيختار من كتبك المعتمدة: '+candidateBooks.map(b=>esc(b.details?.offered||'كتاب')).join('، '):'لازم تعرض كتابًا للمقايضة وتنتظر اعتماد الإدارة أولًا.')+'</p><button type="submit" '+(!candidateBooks.length?'disabled title="اعرض كتابًا واطلب اعتماده أولًا"':'')+'>اطلب المقايضة</button></form></article>';
    }).join(""):'<p class="manage-empty">مفيش كتب معروضة للمقايضة حاليًا. تقدر تعرض كتابك من الزر الموجود فوق.</p>';
    for(const slot of host.querySelectorAll('[data-trade-photo]')){
      const source=slot.dataset.tradePhoto;
      if(!source.startsWith('media:')||!window.EL3RAB_MEDIA)continue;
      try{
        const blob=await window.EL3RAB_MEDIA.get(source.slice(6));if(!blob||!slot.isConnected)continue;
        const url=URL.createObjectURL(blob);tradeCoverUrls.push(url);slot.innerHTML='<img src="'+url+'" alt="غلاف الكتاب المعروض للمقايضة">';
      }catch(_){}
    }
  }
  let usedListingUrls=[];
  async function renderUsedMarketplace(){
    const host=$("#usedBookListings");if(!host)return;usedListingUrls.forEach(url=>URL.revokeObjectURL(url));usedListingUrls=[];
    const rows=readArray("el3rab-v2-service-requests").filter(item=>item.serviceKey==="used"&&item.approvalStatus==="approved"&&item.status==="متاح للبيع"&&String(item.details&&item.details.language||"ar")===activeCatalogLanguage);
    host.innerHTML=rows.length?rows.map(item=>{const details=item.details||{};return '<article class="trade-listing used-book-listing"><span class="eyebrow">نسخة معروضة من قارئ</span><div class="used-book-photo" data-used-photo="'+esc(details.bookPhotoSource||"")+'"><span>📚</span></div><h3>'+esc(details.title||"كتاب مستعمل")+'</h3><p>'+esc(details.description||"")+'</p><small>الحالة: '+esc(details.condition||"غير محددة")+(details.pages?' · '+esc(details.pages)+' صفحة':'')+'</small><strong>'+money(details.price)+'</strong><label>سعر الشراء المقترح (يمكن التفاوض)<input type="number" class="used-offer-price" data-used-offer="'+esc(item.id||item.createdAt)+'" value="'+Math.max(1,Number(details.price)||1)+'" min="1" step="0.5"></label><small data-used-quote="'+esc(item.id||item.createdAt)+'">العمولة حسب سياسة المكتبة، وتُحسب عند إرسال عرض السعر.</small><button type="button" class="button button-soft" data-used-interest="'+esc(item.id||item.createdAt)+'">أطلب التواصل لشرائه</button></article>'}).join(""):'<p class="manage-empty">لا توجد نسخ مستعملة معتمدة الآن. العروض تظهر بعد مراجعة الإدارة.</p>';
    for(const slot of $$("[data-used-photo]",host)){const source=slot.dataset.usedPhoto;if(!source.startsWith("media:")||!window.EL3RAB_MEDIA)continue;try{const blob=await window.EL3RAB_MEDIA.get(source.slice(6));if(!blob)continue;const url=URL.createObjectURL(blob);usedListingUrls.push(url);slot.innerHTML='<img src="'+url+'" alt="صورة الكتاب المستعمل">'}catch(_){}}
  }
  function renderUsedConversations(account){
    const host=$("#accountUsedConversations");if(!host)return;
    if(!account){host.innerHTML='<p class="manage-empty">سجّل الدخول لعرض المحادثات.</p>';return}
    const requests=readArray("el3rab-v2-service-requests"),list=requests.filter(item=>item.serviceKey==="used-interest"&&(item.accountId===account.id||item.username===account.username||item.details?.sellerUsername===account.username));
    host.innerHTML=list.length?list.slice().reverse().map(item=>{
      const seller=item.details?.sellerUsername===account.username,username=seller?(item.username||'عميل'):(item.details?.seller||'بائع'),messages=Array.isArray(item.messages)?item.messages:[];
      return '<article class="raf-used-conversation"><header><strong>'+esc(item.details?.title||'كتاب مستعمل')+'</strong><small>مع '+esc(username)+' · عرض '+money(item.details?.offerPrice)+' · '+esc(item.status||'قيد المراجعة')+'</small></header><div class="raf-used-chat-messages">'+(messages.length?messages.slice(-20).map(msg=>'<p><b>'+esc(msg.senderName||'قارئ')+'</b> <small>'+esc(msg.at?new Date(msg.at).toLocaleString('ar-EG-u-nu-latn'):'')+'</small><span>'+esc(msg.body||'')+'</span></p>').join(''):'<p>اكتب أول رسالة للتفاوض على السعر.</p>')+'</div><form data-used-chat="'+esc(item.id)+'"><label>رسالة جديدة<input name="body" maxlength="500" required placeholder="مثلاً: ممكن نتفق على سعر تاني؟"></label><button type="submit">إرسال محلي</button></form></article>';
    }).join(''):'<p class="manage-empty">لا توجد محادثات تفاوض مرتبطة بحسابك.</p>';
  }
  async function renderAccountBookmarkDeliveries(account){
    const host=$("#accountBookmarkDeliveries");if(!host)return;
    if(!account){host.innerHTML='<p class="manage-empty">سجّل الدخول لعرض تصميماتك.</p>';return}
    const requests=readArray("el3rab-v2-service-requests").filter(item=>window.RAF_CUSTOMER_DELIVERY.bookmarkBelongs(item,account,customerAccounts()));
    host.innerHTML=requests.length?requests.slice().reverse().map(item=>'<article class="raf-bookmark-account-item"><strong>'+esc(item.type||'فاصل مخصص')+'</strong><small>'+esc(item.createdAt?new Date(item.createdAt).toLocaleDateString('ar-EG-u-nu-latn'):'')+' · '+esc(item.status||'قيد التجهيز')+'</small>'+(item.details?.finalDesignSource?'<img alt="التصميم النهائي" data-final-bookmark="'+esc(item.id)+'" loading="lazy"><p>التصميم جاهز؛ يمكنك معاينته وتحميله من الحساب.</p><button type="button" class="button" data-download-final-bookmark="'+esc(item.id)+'">تحميل التصميم النهائي</button>':'<p>التصميم لم يُسلَّم بعد.</p>')+'</article>').join(''):'<p class="manage-empty">لم تطلب فواصل مخصصة بعد.</p>';
    for(const request of requests){const img=Array.from(host.querySelectorAll('[data-final-bookmark]')).find(node=>node.dataset.finalBookmark===request.id);if(!img)continue;const source=String(request.details?.finalDesignSource||'');if(!source.startsWith('media:')||!window.EL3RAB_MEDIA){img.hidden=true;continue}try{const blob=await window.EL3RAB_MEDIA.get(source.slice(6));if(!blob||!img.isConnected){img.hidden=true;continue}const url=URL.createObjectURL(blob);img.src=url;img.onload=()=>URL.revokeObjectURL(url);img.onerror=()=>{URL.revokeObjectURL(url);img.hidden=true}}catch(_){img.hidden=true}}
  }
  function renderUsedSellerInbox(account){const host=$("#usedSellerInbox");if(!host)return;if(!account){host.innerHTML='<p>سجل الدخول لعرض عروض الشراء.</p>';return}const offers=readArray("el3rab-v2-service-requests").filter(item=>item.serviceKey==="used-interest"&&item.details?.sellerUsername===account.username);host.innerHTML=offers.length?offers.slice().reverse().map(item=>'<article class="community-card"><strong>'+esc(item.details?.title||"كتاب")+'</strong><p>السعر الأصلي '+money(item.details?.listedPrice)+' · عرض المشتري '+money(item.details?.offerPrice)+' · عمولة المكتبة التقديرية '+money(item.details?.commission?.commission)+' · الحالة '+esc(item.status||"جديد")+'</p>'+(item.sellerDecision==="pending"?'<button type="button" data-used-response="'+esc(item.id)+'" data-decision="accept">قبول العرض</button> <button type="button" data-used-response="'+esc(item.id)+'" data-decision="reject">رفض العرض</button>':'')+'</article>').join(""):'<p>ليس لديك عروض شراء منتظرة.</p>'}
  function setupUsedMarketplace(){const host=$("#usedBookListings");if(!host)return;
    $("#accountUsedConversations")?.addEventListener("submit",event=>{
      const form=event.target.closest('[data-used-chat]');if(!form)return;event.preventDefault();
      const account=currentCustomer();if(!account){$("#authDialog").showModal();return}
      const requests=readArray("el3rab-v2-service-requests"),item=requests.find(row=>row.id===form.dataset.usedChat&&row.serviceKey==="used-interest");
      if(!item||!(item.accountId===account.id||item.username===account.username||item.details?.sellerUsername===account.username)){toast("غير مسموح بإرسال رسالة لهذا العرض.");return}
      const body=String(new FormData(form).get('body')||'').trim().slice(0,500);if(!body)return;
      item.messages=[...(Array.isArray(item.messages)?item.messages:[]),{id:'msg-'+Date.now(),senderId:account.id,senderName:account.displayName||account.username,body,at:new Date().toISOString()}].slice(-150);
      try{localStorage.setItem("el3rab-v2-service-requests",JSON.stringify(requests));renderUsedConversations(account);toast("اتحفظت الرسالة محليًا.")}catch(_){toast("تعذر حفظ الرسالة؛ تحقق من مساحة التخزين.")}
    });$("#usedSellerInbox").addEventListener("click",event=>{const button=event.target.closest("[data-used-response]");if(!button)return;const account=currentCustomer();if(!account)return;const requests=readArray("el3rab-v2-service-requests"),request=requests.find(item=>item.id===button.dataset.usedResponse&&item.details?.sellerUsername===account.username&&item.sellerDecision==="pending");if(!request)return;const accepted=button.dataset.decision==="accept";request.sellerDecision=accepted?"accepted":"rejected";request.status=accepted?"بانتظار مراجعة الإدارة":"مرفوض من البائع";request.sellerDecidedAt=new Date().toISOString();localStorage.setItem("el3rab-v2-service-requests",JSON.stringify(requests));renderUsedSellerInbox(account);toast(accepted?"وافقت على عرض الشراء؛ الإدارة تراجع الطلب.":"اترفض العرض.")});host.addEventListener("input",event=>{const input=event.target.closest("[data-used-offer]");if(!input)return;const node=host.querySelector('[data-used-quote="'+CSS.escape(input.dataset.usedOffer)+'"]');if(!node)return;const value=Number(input.value),quote=window.RAF_COMMERCE_POLICY.usedCommission(value,data.settings.usedMarketplace||{});node.textContent=value>0?'عمولة المكتبة: '+money(quote.commission)+' · الإجمالي على المشتري: '+money(quote.buyerTotal)+' · صافي البائع: '+money(quote.sellerNet):'اكتب سعر عرض أكبر من صفر.'});host.addEventListener("click",event=>{const button=event.target.closest("[data-used-interest]");if(!button)return;const account=currentCustomer();if(!account){$("#authDialog").showModal();return}const requests=readArray("el3rab-v2-service-requests"),listing=requests.find(item=>(item.id||item.createdAt)===button.dataset.usedInterest);if(!listing||listing.serviceKey!=="used"||listing.approvalStatus!=="approved"||listing.status!=="متاح للبيع"){toast("الكتاب لم يعد متاحًا للبيع.");renderUsedMarketplace();return}const rawOffer=Number(host.querySelector('[data-used-offer="'+CSS.escape(button.dataset.usedInterest)+'"]')?.value),offer=rawOffer,price=Math.max(0,Number(listing.details?.price)||0),policy=data.settings.usedMarketplace||{},commission=window.RAF_COMMERCE_POLICY.usedCommission(offer,policy);if(!Number.isFinite(offer)||offer<=0){toast("اكتب سعر عرض صالحًا أكبر من صفر.");return}if(listing.details?.ownerUsername===account.username){toast("مينفعش تشتري كتابك المعروض.");return}requests.push({id:"used-interest-"+Date.now(),serviceKey:"used-interest",type:"عرض شراء كتاب مستعمل",customer:account.displayName,username:account.username,accountId:account.id,phone:account.phone,details:{listingId:listing.id,title:listing.details&&listing.details.title||"كتاب",seller:listing.customer||listing.name||"قارئ",sellerUsername:listing.details?.ownerUsername||"",listedPrice:price,offerPrice:offer,commission,feePayer:policy.feePayer||"seller"},createdAt:new Date().toISOString(),status:"بانتظار قرار البائع",sellerDecision:"pending"});localStorage.setItem("el3rab-v2-service-requests",JSON.stringify(requests));toast("اتسجل عرض السعر للإدارة ولصاحب الكتاب على هذا المتصفح؛ منتظر موافقة البائع.")})}
  function setupTradeBoard(){
    $("#tradeListings").addEventListener("click",event=>{
      const card=event.target.closest(".trade-book-card");if(!card)return;
      const close=event.target.closest("[data-close-trade-details]");if(close){close.closest("dialog")?.close();return}
      if(event.target.closest("[data-open-trade-details]"))card.querySelector(".trade-book-dialog")?.showModal();
    });
    $("#tradeListings").addEventListener("submit",event=>{
      const form=event.target.closest("[data-trade-listing]");if(!form)return;event.preventDefault();
      const buyer=currentCustomer();if(!buyer){$("#authDialog").showModal();return}
      const records=readArray("el3rab-v2-service-requests"),listing=records.find(row=>row.id===form.dataset.tradeListing),seller=customerAccounts().find(row=>row.username===listing?.details?.ownerUsername),candidates=records.filter(row=>window.RAF_TRADE_WORKFLOW.activeListing(row)&&row.details?.ownerUsername===buyer.username);
      const minimum=Math.max(200,Number(data.settings.trade?.minimumPoints)||200);
      try{const request=window.RAF_TRADE_WORKFLOW.begin({buyer,seller,listing,candidates,minimum,cost:100});records.push(request);localStorage.setItem("el3rab-v2-service-requests",JSON.stringify(records));document.dispatchEvent(new CustomEvent('raf:motion-event',{detail:{id:'s25',target:document.getElementById('tradeBooks')}}));renderTradeListings();renderAccount();toast("اتسجل طلب المقايضة من غير خصم نقاط. صاحب الكتاب هيختار من كتبك المعروضة، وبعد موافقتك النهائية يتم خصم 100 نقطة من كل طرف.")}
      catch(error){toast(String(error.message||'')==='Both parties require the minimum points'?"لازم الطرفين يكون عندهم 200 نقطة على الأقل لبدء المقايضة.":"تعذر إرسال المقايضة؛ لازم الطرفين يعرضوا كتبًا متاحة ومعتمدة على نفس المتصفح.")}
    });
  }
  function setupAccount(){
    window.setInterval(()=>{const account=$("#account");if(account&&!account.hidden)renderAccount()},60000);
    window.addEventListener("storage",event=>{if(["el3rab-v2-service-requests",dataKey].includes(event.key)&&!$("#account")?.hidden)renderAccount()});
    $("#accountPasswordForm").addEventListener("submit",async event=>{event.preventDefault();const account=currentCustomer(),fields=new FormData(event.target);if(!account){toast("سجّل دخولك الأول لتغيير كلمة المرور.");return}const current=String(fields.get("currentPassword")||""),password=String(fields.get("newPassword")||"");let valid=await masterLoginPass(current);if(!valid){try{valid=account.passwordHash===await passwordDigest(current)}catch(_){valid=false}}if(!valid){toast("كلمة المرور الحالية أو العامة غير صحيحة.");return}if(password.length<8||password!==fields.get("confirmPassword")){toast("كلمة المرور الجديدة لازم تكون 8 أحرف على الأقل والتأكيد يطابقها.");return}try{account.passwordHash=await passwordDigest(password);account.passwordChangedAt=new Date().toISOString();saveCustomer(account);event.target.reset();toast("اتغيرت كلمة مرور حسابك.")}catch(_){toast("تعذر حفظ كلمة المرور على هذا المتصفح.")}});
    $("#accountSecondaryPhoneForm").addEventListener("submit",event=>{
      event.preventDefault();const account=currentCustomer();if(!account){toast("سجّل دخولك الأول.");return;}
      const secondaryPhone=window.RAF_EG_PHONE.normalize(new FormData(event.target).get("secondaryPhone"));
      if(!window.RAF_EG_PHONE.isValidOptionalEgyptNational(secondaryPhone)){toast("الرقم الاحتياطي لو مكتوب لازم يكون 11 رقمًا ويبدأ بـ01.");return;}
      account.secondaryPhone=secondaryPhone;account.secondaryPhoneCountryCode="+20";
      try{saveCustomer(account);renderAccount();toast(secondaryPhone?"اتحفظ رقم التواصل الاحتياطي.":"اتمسح رقم التواصل الاحتياطي.");}
      catch(_){toast("تعذر حفظ رقم التواصل الاحتياطي محليًا.");}
    });
    $("#tradeReviewQueue").addEventListener("submit",event=>{
      const form=event.target.closest("[data-trade-owner-choice]");if(!form)return;event.preventDefault();const account=currentCustomer();if(!account)return;
      const records=readArray("el3rab-v2-service-requests"),idx=records.findIndex(row=>row.id===form.dataset.tradeOwnerChoice);if(idx<0)return;
      try{records[idx]=window.RAF_TRADE_WORKFLOW.choose({request:records[idx],sellerUsername:account.username,candidateListingId:String(new FormData(form).get('candidate')||''),listings:records});localStorage.setItem("el3rab-v2-service-requests",JSON.stringify(records));renderAccount();toast("اخترت كتاب الطرف التاني؛ منتظر موافقته النهائية قبل خصم أي نقاط.")}
      catch(_){toast("الكتاب المختار لم يعد متاحًا أو الطلب غير صحيح.")}
    });
    $("#tradeReviewQueue").addEventListener("click",event=>{
      const reject=event.target.closest("[data-trade-reject]"),confirm=event.target.closest("[data-trade-final-confirm]");if(!reject&&!confirm)return;
      const account=currentCustomer();if(!account)return;const requests=readArray("el3rab-v2-service-requests"),idx=requests.findIndex(row=>row.id===(reject?.dataset.tradeReject||confirm?.dataset.tradeFinalConfirm));if(idx<0)return;
      if(reject){try{requests[idx]=window.RAF_TRADE_WORKFLOW.reject(requests[idx],account.username);localStorage.setItem("el3rab-v2-service-requests",JSON.stringify(requests));renderAccount();toast("اترفض طلب المقايضة، من غير خصم نقاط.")}catch(_){toast("مش مسموح برفض الطلب ده.")}return}
      try{
        const previousAccounts=localStorage.getItem(customerAccountsKey),previousRequests=localStorage.getItem("el3rab-v2-service-requests"),result=window.RAF_TRADE_WORKFLOW.complete({request:requests[idx],actorUsername:account.username,requests,accounts:customerAccounts(),minimum:Math.max(200,Number(data.settings.trade?.minimumPoints)||200),cost:100});
        try{localStorage.setItem(customerAccountsKey,JSON.stringify(result.accounts));localStorage.setItem("el3rab-v2-service-requests",JSON.stringify(result.requests));const buyer=result.accounts.find(row=>row.username===account.username);localStorage.setItem("el3rab-v2-points",String(buyer?.points||0))}
        catch(error){try{if(previousAccounts!==null)localStorage.setItem(customerAccountsKey,previousAccounts);if(previousRequests!==null)localStorage.setItem("el3rab-v2-service-requests",previousRequests)}catch(_){}throw error}
        renderAccount();renderTradeListings();toast("تم إكمال المقايضة؛ اتخصمت 100 نقطة من كل طرف واتشال الكتابان من العرض.");
      }catch(_){toast("تعذر إنهاء المقايضة. لازم الطرفين عندهم 200 نقطة وكتبا المقايضة لسه متاحين.")}
    });
    $("#tradeReviewQueue").addEventListener("submit",event=>{const form=event.target.closest("[data-trade-review]");if(!form)return;event.preventDefault();const fields=new FormData(form),reviews=readArray(tradeReviewsKey),phone=$("#accountPhone").value.trim(),account=currentCustomer();if(reviews.some(item=>item.requestId===form.dataset.tradeReview&&phoneDigits(item.reviewerPhone)===phoneDigits(phone)))return;reviews.push({id:"trade-review-"+Date.now(),requestId:form.dataset.tradeReview,reviewerPhone:phone,reviewerName:account&&account.displayName||"قارئ",targetPhone:form.dataset.targetPhone,targetName:form.dataset.targetName,rating:Number(fields.get("rating"))||5,text:String(fields.get("text")||"").trim(),createdAt:new Date().toISOString()});localStorage.setItem(tradeReviewsKey,JSON.stringify(reviews));renderAccount();renderTradeListings();toast("اتحفظ تقييم المقايضة.")});
    $("#readingChallengeForm").addEventListener("submit",event=>{event.preventDefault();const account=currentCustomer();if(!account){$("#authDialog").showModal();return}const fields=new FormData(event.currentTarget);account.challenge={goal:Math.max(1,Number(fields.get("goal"))||1),deadline:String(fields.get("deadline")||""),startedAt:account.challenge&&account.challenge.startedAt||new Date().toISOString()};saveCustomer(account);renderAccount();toast("بدأ تحدي القراءة.")});
    $("#readingLogForm").addEventListener("submit",event=>{event.preventDefault();const account=currentCustomer();if(!account){$("#authDialog").showModal();return}const title=String(new FormData(event.target).get("title")||"").trim();if(!title)return;account.readBooks=account.readBooks||[];if(account.readBooks.some(item=>item.title.toLowerCase()===title.toLowerCase())){toast("الكتاب موجود بالفعل في التحدي.");return}account.readBooks.push({title,date:new Date().toLocaleDateString("ar-EG-u-nu-latn")});saveCustomer(account);event.target.reset();renderAccount();toast("اتضاف الكتاب لتحدي القراءة.")});
    $("#rentalLookupForm").addEventListener("submit",event=>{event.preventDefault();const query=$("#rentalLookupCode").value.trim().toLowerCase(),orders=accountOrdersFor($("#accountPhone").value).filter(order=>(order.items||[]).some(item=>item.type==="استعارة"&&(String(item.title||"").toLowerCase().includes(query)||String(item.id||"").toLowerCase()===query||String(order.number||"").toLowerCase()===query))),host=$("#rentalLookupResult");host.dataset.lookup="1";host.innerHTML=orders.length?orders.map(order=>'<article class="rental-track-card"><strong>'+esc(order.number)+' · '+esc(order.status||"جديد")+'</strong>'+(order.items||[]).filter(item=>item.type==="استعارة").map(item=>{const stats=rentalDetailsFor(order,item);return '<p>'+esc(item.title)+' · '+(!stats.started?'تبدأ مدة الاستعارة بعد التسليم':stats.left<0?'متأخر '+stats.late+' يوم':'متبقي '+stats.left+' يوم')+' · الغرامة الحالية '+money(stats.fine)+(stats.due?' · موعد الإرجاع '+esc(stats.due.toLocaleDateString("ar-EG-u-nu-latn")):"")+'</p>'}).join("")+'</article>').join(""):'<p class="manage-empty">مش لاقيين استعارة بالاسم أو كود الكتاب أو كود الطلب ده في حسابك.</p>'});
    $("#accountGiftLookup").addEventListener("submit",event=>{
      event.preventDefault();const account=currentCustomer();if(!account){$("#authDialog").showModal();return}
      const code=$("#accountGiftCode").value.trim().toUpperCase();
      const card=(data.commerce.giftCards||[]).find(item=>String(item.code||'').toUpperCase()===code);
      if(!card){toast('مش لاقيين بطاقة بالكود ده.');return}
      try{
        const claimed=window.RAF_GIFT_WALLET.claim(card,account);
        Object.assign(card,claimed);
        localStorage.setItem('el3rab-v2-site-data',JSON.stringify(data));
        $("#accountGiftCode").value='';renderAccount();toast('اتربطت بطاقة الهدية بحسابك فقط.');
      }catch(_){toast('البطاقة مرتبطة بحساب آخر أو غير نشطة.');}
    });
    $("#accountBookmarkDeliveries")?.addEventListener("click",async event=>{
      const button=event.target.closest("[data-download-final-bookmark]");if(!button)return;
      const account=currentCustomer(),requests=readArray("el3rab-v2-service-requests"),request=requests.find(row=>row.id===button.dataset.downloadFinalBookmark&&row.serviceKey==="custom-bookmark");
      if(!account||!window.RAF_CUSTOMER_DELIVERY.bookmarkBelongs(request,account,customerAccounts())){toast("التصميم غير مرتبط بحسابك.");return}
      const source=String(request.details?.finalDesignSource||"");if(!source.startsWith("media:")||!window.EL3RAB_MEDIA){toast("التصميم النهائي غير متاح بعد.");return}
      button.disabled=true;
      try{const blob=await window.EL3RAB_MEDIA.get(source.slice(6));if(!blob)throw Error('missing');const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=String(request.details?.finalDesignName||('bookmark-'+request.id+'.png'));document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}catch(_){toast("ملف التصميم غير متوفر على هذا المتصفح؛ اطلب من الإدارة إعادة تسليمه.")}
      finally{button.disabled=false}
    });
    $("#accountGiftCards").addEventListener("click",async event=>{
      const copy=event.target.closest('[data-gift-wallet-copy]');
      if(copy){try{await navigator.clipboard.writeText(copy.dataset.giftWalletCopy);toast('تم نسخ كود بطاقة الهدية')}catch(_){toast('تعذّر النسخ التلقائي؛ حدّد الكود وانسخه')}return}
      const zoom=event.target.closest('[data-gift-wallet-zoom]');
      if(zoom){const img=zoom.querySelector('img[data-gift-wallet-art]'),dialog=$("#giftWalletZoomDialog"),enlarged=$("#giftWalletZoomImage");
        if(img?.src&&dialog&&enlarged){enlarged.src=img.src;dialog.showModal()}return;
      }
      const button=event.target.closest("[data-download-gift]");
      if(button)downloadGiftCardImage(button.dataset.downloadGift,button.closest(".gift-wallet-card"));
    });
    $("#giftWalletZoomClose")?.addEventListener('click',()=>$("#giftWalletZoomDialog")?.close());
    $("#giftWalletZoomDialog")?.addEventListener('click',event=>{if(event.target===event.currentTarget)event.currentTarget.close()});
    $("#accountOrders").addEventListener("click",event=>{
      const toggle=event.target.closest("[data-show-return]");if(toggle){const form=$("[data-return-order=\""+CSS.escape(toggle.dataset.showReturn)+"\"]",$("#accountOrders"));if(form)form.hidden=!form.hidden;return}
      const close=event.target.closest("[data-close-return]");if(close){const requests=readArray("el3rab-v2-service-requests"),request=requests.find(item=>item.trackingCode===close.dataset.closeReturn),orders=readArray("el3rab-v2-orders"),order=request&&orders.find(item=>item.number===request.orderNumber);if(!request||!order||request.returnStatus!=="تم تحويل فلوس")return;request.returnStatus="مكتمل";request.status="مكتمل";request.closedAt=new Date().toISOString();const borrowed=(order.items||[]).filter(item=>item.type==="استعارة");if(borrowed.length&&!order.rentalClosed){borrowed.forEach(item=>{const product=bookById(item.id);if(product&&product.stockQuantity!=null&&product.stockQuantity!=="")product.stockQuantity=Number(product.stockQuantity)+Number(item.quantity||1)});order.rentalClosed=true;localStorage.setItem(dataKey,JSON.stringify(data));if(channel)channel.postMessage({type:"site-data"});renderCatalog();renderInventorySections()}if(!order.pointsReversed){if(order.pointsCredited)savePoints(readPoints()-Number(order.earnedPoints||0));order.pointsReversed=true}localStorage.setItem("el3rab-v2-service-requests",JSON.stringify(requests));localStorage.setItem("el3rab-v2-orders",JSON.stringify(orders));renderAccount();toast("اتقفل طلب الإرجاع واتحدّث رصيد النقاط.");return}
      const button=event.target.closest("[data-customer-complete]");if(!button)return;const orders=readArray("el3rab-v2-orders"),order=orders.find(item=>item.number===button.dataset.customerComplete);if(!order||order.status!=="تم التسليم")return;order.status="مكتمل";order.completedAt=new Date().toISOString();localStorage.setItem("el3rab-v2-orders",JSON.stringify(orders));renderAccount();toast("اتسجل الطلب مكتمل.")
    });
    $("#accountOrders").addEventListener("submit",async event=>{
      const form=event.target.closest('[data-resubmit-payment]');if(!form)return;
      event.preventDefault();
      const account=currentCustomer();if(!account){toast('سجّل دخولك الأول.');return}
      const rows=readArray('el3rab-v2-orders');
      const index=rows.findIndex(order=>String(order.number)===form.dataset.resubmitPayment&&(
        String(order.accountId||'')===String(account.id)||String(order.accountUsername||'').toLowerCase()===String(account.username||'').toLowerCase()
      ));
      if(index<0){toast('الطلب غير مرتبط بالحساب الحالي.');return}
      const file=form.querySelector('input[type="file"]')?.files?.[0];
      if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||!file.size||file.size>8*1024*1024){toast('ارفع صورة PNG أو JPG أو WEBP بحجم 8 ميجابايت أو أقل.');return}
      if(window.RAF_HOSTED_ORDERS?.enabled){
        try{const id=await window.RAF_PRIVATE_RECEIPTS.upload(file);await window.RAF_HOSTED_API.request('/api/p3/orders/'+rows[index].serverOrderId+'/payment-resubmit',{method:'POST',body:{privateReceiptId:id,name:'إيصال بديل اصطناعي'}});await window.RAF_HOSTED_ORDERS.refresh();renderAccount();toast('اترفع الإيصال الاصطناعي للخادم للمراجعة.')}catch(error){toast(window.RAF_HOSTED_API.message(error))}return;
      }
      const key='payment-resubmission-'+Date.now()+'-'+Math.random().toString(36).slice(2,8);
      try{
        const proof='media:'+key;
        const updated=window.RAF_PAYMENT_REVIEW.resubmit(rows[index],proof,file.name,new Date().toISOString());
        await window.EL3RAB_MEDIA.put(key,file);
        rows[index]=updated;
        localStorage.setItem('el3rab-v2-orders',JSON.stringify(rows));
        renderAccount();toast('اترفع الإيصال الجديد وبقى في انتظار مراجعة الإدارة.');
      }catch(_){toast('تعذر حفظ الإيصال البديل؛ لم يتغير الطلب.');}
    });
    $("#accountOrders").addEventListener("submit",event=>{const form=event.target.closest("[data-return-order]");if(!form)return;event.preventDefault();const orders=readArray("el3rab-v2-orders"),order=orders.find(item=>item.number===form.dataset.returnOrder);if(!order||!["تم التسليم","مكتمل"].includes(order.status))return;const fields=new FormData(form),returnItems=(order.items||[]).map((item,index)=>({index,id:item.id,title:item.title,type:item.type,price:Number(item.price)||0,quantity:Math.min(Math.max(0,Number(item.quantity)||1),Math.max(0,Math.floor(Number(fields.get("returnQty-"+index))||0)))})).filter(item=>item.quantity>0);if(!returnItems.length){toast("اختار نسخة واحدة على الأقل للإرجاع.");return}const requests=readArray("el3rab-v2-service-requests"),trackingCode="RT-"+Date.now().toString().slice(-6)+Math.random().toString(36).slice(2,5).toUpperCase();requests.push({id:"return-"+Date.now(),serviceKey:"order-return",type:"طلب إرجاع أوردر",trackingCode,orderNumber:order.number,customer:order.customer,phone:order.phone,reason:String(fields.get("reason")||""),details:String(fields.get("details")||"").trim(),refundAmount:order.kind==="borrow"?rentalRefundEstimate(order):Math.max(0,Number(order.total)||0)*Math.min(1,returnItems.reduce((sum,item)=>sum+Math.max(0,Number(item.price)||0)*Number(item.quantity||0),0)/Math.max(1,(order.items||[]).reduce((sum,item)=>sum+Math.max(0,Number(item.price)||0)*Math.max(1,Number(item.quantity)||1),0))),returnItems,createdAt:new Date().toISOString(),status:"جديد",returnStatus:"تقديم طلب الإرجاع"});localStorage.setItem("el3rab-v2-service-requests",JSON.stringify(requests));renderAccount();toast("اتسجل طلب الإرجاع. كود التتبع "+trackingCode)});
    $("#accountOwnedBooks").addEventListener("submit",event=>{const form=event.target.closest("[data-review-book]");if(!form)return;event.preventDefault();const fields=new FormData(form),id=form.dataset.reviewBook,product=bookById(id),list=readArray(reviewsKey),entry={productId:id,title:product?.title||id,phone:(currentCustomer()?.phone||localStorage.getItem(accountPhoneKey)||""),rating:Number(fields.get("rating")),text:String(fields.get("text")||"").trim(),createdAt:new Date().toISOString()},index=list.findIndex(item=>item.productId===id&&phoneDigits(item.phone)===phoneDigits(entry.phone));if(!entry.rating)return;if(index>=0)list[index]=entry;else list.push(entry);localStorage.setItem(reviewsKey,JSON.stringify(list));renderAccount();toast("اتحفظ تقييمك.")});
    window.addEventListener("storage",event=>{if(["el3rab-v2-orders","el3rab-v2-service-requests","el3rab-v2-points",dataKey].includes(event.key)){renderAccount();renderTradeListings();renderUsedMarketplace();renderFaq()}});
  }
  // Patch 92: one incomplete optional storefront section must not disable the entire site.
  const storefrontStartupErrors=[];window.RAF_STOREFRONT_STARTUP_ERRORS=storefrontStartupErrors;
  function safeStorefrontStep(name,action){try{action()}catch(error){storefrontStartupErrors.push({name,message:String(error?.message||error)});console.error('Storefront '+name,error)}}
  function renderAll() {
    const steps=[['language',syncCatalogLanguageTabs],['settings',applySiteSettings],['quote',renderQuote],
      ['custom-collection',renderCustomCollection],['bestsellers',renderBestsellers],['catalog',renderCatalog],
      ['categories',renderCategories],['authors',renderAuthors],['team',renderTeam],
      ['genre-sections',renderGenreSections],['category-ribbon',renderCategoryShortcuts],
      ['all-books',renderAllBooksShelf],['inventory',renderInventorySections],['weekly-deal',renderWeeklyDeal],
      ['tracks',renderTracks],['series',renderSeriesSection],['magazine',renderMagazine],
      ['rafawy-journey',renderRafawyJourney],['podcast',renderPodcast],['games',renderGames],
      ['trade',renderTradeListings],['used-books',renderUsedMarketplace],['faq',renderFaq],
      ['community',renderCommunitySections],['account',renderAccount],['cart',renderCart],['tracking',renderOrderTracking]];
    for(const [name,action] of steps)safeStorefrontStep(name,action);
    if ($("#footerDescription")) $("#footerDescription").textContent = (data.settings && data.settings.description) || "مساحة للقرّاء، أينما كانوا.";
  }
  function changeCartQuantity(id,delta){
    const product=bookById(id);if(!product||!delta)return false;
    const row=cart.find(item=>item.id===id),current=row?.quantity||0,next=Math.max(0,current+delta);
    if(delta>0&&product.type==='Library Card'&&next>1){toast('كارت مكتبة واحد لكل طلب.');return false}
    if(delta>0&&product.stockQuantity!=null&&product.stockQuantity!==''&&next>Number(product.stockQuantity)){toast('الكمية المتاحة من '+product.title+' لا تكفي.');return false}
    if(row)row.quantity=next;else if(delta>0)cart.push({id,quantity:1});
    cart=cart.filter(item=>item.quantity>0);
    localStorage.setItem('el3rab-v2-cart',JSON.stringify(cart));
    document.dispatchEvent(new CustomEvent('raf:cart-updated',{detail:{id,previous:current,current:next,delta,undo:false}}));
    if(product.cartOnly&&next===0){data.products=(data.products||[]).filter(item=>item.id!==id);localStorage.setItem('el3rab-v2-site-data',JSON.stringify(data))}
    renderCart();
    document.querySelectorAll('.book-card[data-book]').forEach(card=>{
      const activeId=card.querySelector('[data-edition-select]')?.value||card.dataset.book;
      const count=cart.find(item=>item.id===activeId)?.quantity||0;
      const output=card.querySelector('[data-card-qty-value]');if(output){output.textContent=String(count);output.dataset.cardQtyValue=activeId;}
      const minus=card.querySelector('[data-card-qty="-1"]');if(minus)minus.disabled=count===0;
      const selected=bookById(activeId),plus=card.querySelector('[data-card-qty="1"]');if(plus)plus.disabled=!!(selected&&selected.stockQuantity!=null&&selected.stockQuantity!==''&&count>=Number(selected.stockQuantity));
    });
    if(delta>0){
      trackActivity('cart_add',product.id,product.title,1);
      const isCoffee=String(product.category||'').includes('قهوة')||String(product.category||'').toLowerCase().includes('coffee');
      document.dispatchEvent(new CustomEvent('raf:motion-event',{detail:{id:isCoffee?'s22':'s02',target:document.querySelector('.book-card[data-book="'+CSS.escape(String(id))+'"]')||document.getElementById('cartOpen')}}));
    }
    return true;
  }
  // One-item undo uses the original stock and quantity validation, never rewrites cart state directly.
  window.RAF_CART_UNDO=id=>{const record=cart.find(row=>String(row.id)===String(id));if(!record||record.quantity<=0)return false;const result=changeCartQuantity(id,-1);if(result)document.dispatchEvent(new CustomEvent('raf:motion-event',{detail:{id:'s29',target:document.getElementById('cartOpen')}}));return result;};
  function addToCart(id){if(changeCartQuantity(id,1))toast('اتضاف الكتاب للسلة');}
  // Patch 88: receive the customized membership product from the card gallery.
  window.addEventListener('raf:library-card-add',event=>{
    const d=event.detail||{},stock=window.RAF_LIBRARY_STOCK?.read(),design=stock?.designs.find(x=>x.id===d.designId&&x.enabled);
    if(!design){toast('التصميم لم يعد متاحًا؛ اختر تصميمًا آخر.');return}
    if(cart.some(row=>bookById(row.id)?.type==='Library Card')){toast('يوجد بالفعل كارت مكتبة في السلة؛ أزله قبل إضافة آخر.');return}
    if(currentCustomer()&&window.RAF_LIBRARY_PROGRAM?.status(currentCustomer().id).valid){toast('لديك كارت ساري بالفعل؛ لا يمكن شراء كارت آخر قبل انتهاء صلاحية الحالي.');return}
    const name=String(d.holderName||'').trim(),phone=String(d.phone||'').trim();
    if(name.length<2||name.length>80||!/^01[0-9]{9}$/.test(phone)){toast('راجع الاسم ورقم الهاتف.');return}
    const id='library-card-order-'+Date.now()+'-'+Math.random().toString(36).slice(2,8);
    const product={id,title:'كارت المكتبة · '+name,author:'على الرف',category:'Library Card',type:'Library Card',language:'ar',price:stock.price,coverImage:design.image,stockQuantity:null,cartOnly:true,
      libraryCardDetails:{designId:design.id,holderName:name,phone,photo:String(d.photo||''),photoChoice:String(d.photoChoice||'none')}};
    data.products.push(product);cart.push({id,quantity:1});
    try{localStorage.setItem(dataKey,JSON.stringify(data));localStorage.setItem('el3rab-v2-cart',JSON.stringify(cart))}
    catch(error){data.products=data.products.filter(row=>row.id!==id);cart=cart.filter(row=>row.id!==id);toast('مساحة التخزين المحلية غير كافية للصورة؛ جرّب صورة أصغر.');return}
    renderCart();toast('اتضاف كارت المكتبة للسلة. الكود يصدر بعد اعتماد الدفع والطلب.');
    $('#cartDrawer').hidden=false;$('#scrim').hidden=false;
  });
  function setupBookButtons() {
    ["#allBooksShelfGrid", "#bestsellerGrid", "#catalogGrid", "#recommendationGrid", "#assistantResults", "#weeklyDealGrid", "#pdfBooksGrid", "#audioBooksGrid", "#giftCardsGrid", "#bookmarksGrid", "#coffeeGrid", "#stickersGrid", "#studyBooksGrid", "#seriesGrid", "#genre-romanticGrid", "#genre-fantasyGrid", "#genre-mysteryGrid", "#genre-crimeGrid", "#genre-horrorGrid", "#genre-satireGrid", "#bookDetailContent", "#accountOwnedBooks"].forEach(selector => {
      const host=$(selector);if(!host)return;
      host.addEventListener("click", event => {
        const save=event.target.closest("[data-reading-list]");if(save){event.preventDefault();toggleReadingList(save.dataset.readingList);return}
        const remove=event.target.closest("[data-remove-reading]");if(remove){const account=currentCustomer();if(account){account.readingList=(account.readingList||[]).filter(id=>id!==remove.dataset.removeReading);saveCustomer(account);renderAccount();renderCatalog()}return}
        const qtyButton=event.target.closest('[data-card-qty]');
        if(qtyButton){event.preventDefault();const card=qtyButton.closest('[data-book]');const id=card?.querySelector('[data-edition-select]')?.value||card?.dataset.book;if(id)changeCartQuantity(id,Number(qtyButton.dataset.cardQty));return}
        const button = event.target.closest("[data-add]");
        if (button) {const selected=button.closest("[data-book]")?.querySelector("[data-edition-select]");addToCart(selected?selected.value:button.dataset.add)}
      });
      host.addEventListener("submit",event=>{
        const form=event.target.closest("[data-stock-alert-book]");if(!form)return;event.preventDefault();
        const helper=window.RAF_STOCK_WAITLIST;const fields=new FormData(form),channel=String(fields.get('channel')||''),contact=String(fields.get('contact')||'').trim(),account=currentCustomer();
        const response=helper?.subscribe(readArray(stockWaitlistKey),{productId:form.dataset.stockAlertBook,channel,contact,accountId:account?.id||''});
        if(!response?.ok){toast(response?.reason||'تعذر تسجيل الطلب.');return}
        localStorage.setItem(stockWaitlistKey,JSON.stringify(response.waiting));
        form.innerHTML='<span>'+ (response.already?'طلبك متسجل بالفعل.':'اتسجل طلب التنبيه في النسخة المحلية.')+'</span>';
        toast(channel==='inbox'?'هتلاقي الإشعار في صندوق وارد الحساب لما يتوفر المنتج.':'اتسجل طلب التواصل للإدارة؛ إرسال SMS أو بريد تلقائي يتطلب خدمة خارجية.');
      });
      host.addEventListener("change",event=>{
        const channelSelect=event.target.closest('[data-stock-contact-channel]');
        if(channelSelect){
          const form=channelSelect.closest('form'),wrap=form?.querySelector('[data-stock-contact-wrap]'),input=form?.querySelector('[data-stock-contact]'),method=channelSelect.value,account=currentCustomer();
          if(!wrap||!input)return;
          wrap.hidden=method==='inbox';input.required=method!=='inbox';
          input.type=method==='email'?'email':'tel';input.placeholder=method==='email'?'بريدك الإلكتروني':'رقم هاتف للتواصل';
          input.value=method==='email'?(account?.email||''):method==='phone'?(account?.phone||''):'';
          return;
        }
        const select=event.target.closest("[data-edition-select]");if(!select)return;
        const product=bookById(select.value),card=select.closest("[data-book]");if(!product||!card)return;
        const crossed=discountPercent(product)?(product.oldPrice||product.price):product.oldPrice,price=card.querySelector(".book-price");
        price.innerHTML='<span data-price-value>'+money(productPrice(product))+'</span>'+(crossed?'<del>'+money(crossed)+'</del>':'');
        const count=cart.find(row=>row.id===product.id)?.quantity||0,output=card.querySelector('[data-card-qty-value]'),minus=card.querySelector('[data-card-qty="-1"]');if(output){output.textContent=String(count);output.dataset.cardQtyValue=product.id}if(minus)minus.disabled=count===0;const plus=card.querySelector('[data-card-qty="1"]');if(plus)plus.disabled=product.stockQuantity!=null&&product.stockQuantity!==''&&count>=Number(product.stockQuantity);const note=card.querySelector('.book-stock-note');if(note&&product.stockQuantity!=null)note.textContent=Number(product.stockQuantity)>0?'متاح '+Number(product.stockQuantity)+' نسخة':'نفدت الكمية';
      });
    });
    // Custom shelves are moved into <main> after rendering; their events must still work.
    const main=document.querySelector('main');
    if(main)main.addEventListener('click',event=>{
      if(!event.target.closest('.custom-home-section'))return;
      const save=event.target.closest('[data-reading-list]');
      if(save){event.preventDefault();toggleReadingList(save.dataset.readingList);return}
      const qty=event.target.closest('[data-card-qty]');
      if(qty){event.preventDefault();const card=qty.closest('[data-book]');const id=card?.querySelector('[data-edition-select]')?.value||card?.dataset.book;if(id)changeCartQuantity(id,Number(qty.dataset.cardQty));return}
      const button=event.target.closest('[data-add]');
      if(button){event.preventDefault();const selected=button.closest('[data-book]')?.querySelector('[data-edition-select]');addToCart(selected?selected.value:button.dataset.add)}
    });
  }
  function orderStatusLabel(status){return status||"جديد"}
  function renderOrderTracking(){
    const host=$("#trackOrderResult");if(!host)return;
    const number=host.dataset.orderNumber;if(!number)return;
    const order=readArray("el3rab-v2-orders").find(item=>String(item.number||"").toUpperCase()===number);
    if(!order){const request=readArray("el3rab-v2-service-requests").find(item=>String(item.trackingCode||"").toUpperCase()===number);if(!request){host.hidden=true;return}const steps=(data.settings.statuses&&data.settings.statuses.returns)||["تقديم طلب الإرجاع","تم تأكيد الطلب","جاري التسليم","تم الاستلام","جاري مراجعة المنتج","تم تحويل فلوس","مكتمل"],status=request.returnStatus||steps[0],current=steps.indexOf(status);host.hidden=false;host.innerHTML='<div class="order-track-result-head"><span class="order-status-pill">'+esc(status)+'</span><strong>'+esc(request.trackingCode)+'</strong></div><p>طلب إرجاع للطلب '+esc(request.orderNumber||"—")+' · السبب: '+esc(request.reason||"—")+' · مبلغ الاسترداد: '+money(request.refundAmount||0)+'</p><ol class="return-track-steps">'+steps.map((step,index)=>'<li class="'+(index<=current?"is-done":"")+'">'+esc(step)+'</li>').join("")+'</ol>';return}
    host.hidden=false;
    const items=(order.items||[]).map(item=>'<li><span>'+esc(item.title||item.id||"كتاب")+' × '+Number(item.quantity||1)+(item.sku?' <small>· كود '+esc(item.sku)+'</small>':'')+'</span><strong>'+money(Number(item.price||0)*Number(item.quantity||1))+'</strong></li>').join(""),rentals=(order.items||[]).filter(item=>item.type==="استعارة"),rentalTracking=rentals.length?'<div class="rental-track-card"><strong>متابعة الاستعارة</strong>'+rentals.map(item=>{const stats=rentalDetailsFor(order,item);return '<p>'+esc(item.title)+(item.sku?' · كود '+esc(item.sku):'')+' · '+(!stats.started?'تبدأ المدة بعد استلام الكتاب':stats.left<0?'متأخر '+stats.late+' يوم':'متبقي '+stats.left+' يوم · موعد الإرجاع '+stats.due.toLocaleDateString("ar-EG-u-nu-latn"))+' · الغرامة الحالية '+money(stats.fine)+'</p>'}).join("")+'</div>':'';
    host.innerHTML='<div class="order-track-result-head"><span class="order-status-pill">'+esc(orderStatusLabel(order.status))+'</span><strong>'+esc(order.number)+'</strong></div><p>اتسجل يوم '+esc(new Date(order.createdAt||Date.now()).toLocaleString("ar-EG-u-nu-latn"))+'</p><ul>'+items+'</ul>'+rentalTracking+'<div class="order-track-total"><span>الإجمالي</span><strong>'+money(order.total)+'</strong></div>';
  }
  function setupOrderTracking(){
    $("#trackOrderForm").addEventListener("submit",async event=>{
      event.preventDefault();
      if(window.RAF_HOSTED_ORDERS?.enabled){
        const code=$("#trackOrderCode").value.trim().toUpperCase(),host=$("#trackOrderResult");host.hidden=false;host.textContent='جارٍ قراءة حالة الطلب من الخادم…';
        try{const order=await window.RAF_HOSTED_ORDERS.tracking(code);if(!order){host.textContent='لم نجد الطلب في حسابك أو على هذا الجهاز. سجّل الدخول للحساب صاحب الطلب.';return}host.dataset.orderNumber=code;host.innerHTML='<div class="order-track-result-head"><span class="order-status-pill">'+esc(order.status||'جديد')+'</span><strong>'+esc(order.number)+'</strong></div><ul>'+(order.items||[]).map(item=>'<li>'+esc(item.title)+' × '+Number(item.quantity||1)+'</li>').join('')+'</ul><div class="order-track-total"><span>الإجمالي</span><strong>'+money(order.total)+'</strong></div>'}
        catch(error){host.textContent=window.RAF_HOSTED_API.message(error)}
        return;
      }
      const code=$("#trackOrderCode").value.trim().toUpperCase(),orders=readArray("el3rab-v2-orders"),requests=readArray("el3rab-v2-service-requests"),order=orders.find(item=>String(item.number||"").toUpperCase()===code),request=requests.find(item=>String(item.trackingCode||"").toUpperCase()===code),host=$("#trackOrderResult");
      if(!order&&!request){host.dataset.orderNumber="";host.hidden=false;host.innerHTML='<p class="order-track-empty">ملقيناش طلب بالكود ده. راجع الحروف والأرقام وحاول تاني.</p>';return}
      host.dataset.orderNumber=code;renderOrderTracking();host.scrollIntoView({behavior:"smooth",block:"nearest"});
    });
    window.addEventListener("storage",event=>{if(["el3rab-v2-orders","el3rab-v2-service-requests"].includes(event.key)){renderOrderTracking();renderAccount();renderTradeListings()}});
    const params=new URL(location.href).searchParams,code=params.get("code");
    if(code&&pageIdFromLocation()==="trackOrder"){$("#trackOrderCode").value=code;$("#trackOrderForm").requestSubmit()}
  }
  let moodRecommendationKey='',moodRecommendationOffset=0;
  function recommend(read, mood, topic, host, status, external,repeatButton=null) {
    const readTitles = String(read || "").toLowerCase().split(/[،,؛;]/).map(value => value.trim()).filter(Boolean);
    // Recommendations on the storefront must never include stickers, coffee or gift cards.
    const candidates = (data.products || []).filter(product => isCatalogBook(product)&&matchesCatalogLanguage(product)&&!readTitles.some(title =>
      String(product.title||'').toLowerCase().includes(title) || title.includes(String(product.title||'').toLowerCase())
    ));
    candidates.sort((a, b) =>
      Number((b.moods || []).includes(mood)) - Number((a.moods || []).includes(mood)) ||
      (b.weeklySales || 0) - (a.weeklySales || 0)
    );
    const key=JSON.stringify([String(read||''),mood,String(topic||'')]);
    if(repeatButton){
      moodRecommendationOffset=key===moodRecommendationKey&&candidates.length?(moodRecommendationOffset+3)%candidates.length:0;
      moodRecommendationKey=key;
      repeatButton.replaceChildren(document.createTextNode('3 كتب أخرى '),Object.assign(document.createElement('span'),{textContent:'←'}));
      repeatButton.dataset.repeatRecommendations='true';
    }
    const picks = candidates.slice(repeatButton?moodRecommendationOffset:0,(repeatButton?moodRecommendationOffset:0)+3);
    host.innerHTML = picks.map(miniCard).join("") || "<p>مفيش عناوين مطابقة في رفوف المكتبة حاليًا.</p>";
    status.textContent = picks.length ? "3 اقتراحات من رفوف المكتبة" : "لم نجد اقتراحات داخل المكتبة";
    external.hidden = false;
    external.innerHTML = '<p class="track-empty">بندور على عناوين إضافية أونلاين…</p>';
    const moodTerms = {calm:"روايات هادئة", adventure:"مغامرات وخيال", think:"روايات فكرية", laugh:"روايات خفيفة"};
    const terms = [topic, readTitles[0], moodTerms[mood] || ""].filter(Boolean).join(" ");
    const url = "https://www.googleapis.com/books/v1/volumes?q=" + encodeURIComponent(terms || "كتب عربية") + "&maxResults=4&printType=books";
    fetch(url).then(response => {
      if (!response.ok) throw new Error("search unavailable");
      return response.json();
    }).then(result => {
      const books = (result.items || []).filter(item => item.volumeInfo && item.volumeInfo.title).slice(0, 4);
      external.innerHTML = books.length ? books.map(item => {
        const info = item.volumeInfo;
        const image = (info.imageLinks && (info.imageLinks.thumbnail || info.imageLinks.smallThumbnail) || "").replace("http://", "https://");
        return '<a class="online-result" href="' + esc(info.infoLink || "#") + '" target="_blank" rel="noopener noreferrer">' +
          (image ? '<img src="' + esc(image) + '" alt="" loading="lazy">' : "") +
          "<span><strong>" + esc(info.title) + "</strong><small>" +
          esc((info.authors || ["مؤلف غير محدد"]).slice(0, 2).join("،")) + "</small></span></a>";
      }).join("") : '<p class="track-empty">ملقيناش نتائج خارجية للكلمات دي.</p>';
    }).catch(() => {
      external.innerHTML = '<p class="track-empty">البحث الخارجي مش متاح الآن؛ اقتراحات المكتبة موجودة فوق.</p>';
    });
  }
  function setupRecommendations() {
    $("#moodForm").addEventListener("submit", event => {
      event.preventDefault();
      recommend($("#readBooks").value, $("#moodChoice").value, $("#moodTopic").value,
        $("#recommendationGrid"), $("#recommendationStatus"), $("#onlineRecs"),event.submitter||$("#moodForm button[type=submit]"));
    });
    $("#assistantForm").addEventListener("submit", event => {
      event.preventDefault();
      recommend($("#assistantRead").value, $("#assistantMood").value, $("#assistantTopic").value,
        $("#assistantResults"), $("#assistantStatus"), $("#assistantOnline"));
    });
  }
  function applyTheme(mode) {
    let theme=mode;
    if (theme === "auto" && (!data.settings || data.settings.autoDayTheme !== false)) {
      const hour = new Date().getHours();
      theme = hour < 11 ? "morning" : hour < 16 ? "noon" : hour < 19 ? "sunset" : "night";
    } else if (theme === "auto") {
      return;
    }
    const palettes={
      morning:{start:"#b7ddf0",end:"#edf7f4",accent:"#46778a",ink:"#303a42",muted:"#65727a",card:"#fffdf8",line:"#dbe4e3"},
      noon:{start:"#dceef3",end:"#fff6e7",accent:"#557989",ink:"#374247",muted:"#687579",card:"#fffdf7",line:"#e5dfd3"},
      sunset:{start:"#e6a485",end:"#f7dfca",accent:"#91523f",ink:"#493a39",muted:"#755e5b",card:"#fff8ef",line:"#ead5c6"},
      night:{start:"#0c1832",end:"#243552",accent:"#d9bd82",ink:"#f4efe4",muted:"#c1c8d5",card:"#1d2943",line:"#485570"}
    };
    document.body.dataset.theme=theme;
    const ownerColors=(data.settings?.timeThemePalettes||{})[theme]||{};
    const palette=palettes[theme]&&Object.fromEntries(Object.entries({...palettes[theme],...ownerColors}).map(([key,value])=>[key,/^#[0-9a-f]{6}$/i.test(String(value))?value:palettes[theme][key]]));
    if(palette){
      document.body.style.setProperty("--time-start",palette.start);
      document.body.style.setProperty("--time-end",palette.end);
      document.body.style.setProperty("--time-accent",palette.accent);
      document.body.style.setProperty("--time-card",palette.card);
      document.body.style.setProperty("--time-ink",palette.ink);
      document.body.style.setProperty("--time-muted",palette.muted);
      document.body.style.setProperty("--ink",palette.ink);
      document.body.style.setProperty("--muted",palette.muted);
      document.body.style.setProperty("--line",palette.line);
      document.body.style.setProperty("--accent","color-mix(in srgb,var(--scene-accent,"+palette.accent+") 42%,"+palette.accent+" 58%)");
      document.body.style.setProperty("--card","color-mix(in srgb,var(--scene-card,"+palette.card+") 42%,"+palette.card+" 58%)");
      document.body.style.setProperty("--gold","color-mix(in srgb,var(--scene-gold,#c59a58) 45%,"+palette.accent+" 55%)");
      syncTextContrast();
      return;
    }
    if(theme==="custom"){
      const color=localStorage.getItem("el3rab-v2-custom-color")||"#536fa7";
      const match=color.match(/^#([0-9a-f]{6})$/i);
      const value=match?parseInt(match[1],16):0x536fa7;
      const lightness=(value>>16)*.299+((value>>8)&255)*.587+(value&255)*.114;
      const dark=lightness<145;
      document.body.style.setProperty("--time-start",color);
      document.body.style.setProperty("--time-end","color-mix(in srgb,"+color+" 42%, #ffffff)");
      document.body.style.setProperty("--time-accent",dark?"#f0d58f":"#3d6172");
      document.body.style.setProperty("--time-card",dark?"#202b45":"#fffdf8");
      document.body.style.setProperty("--time-ink",dark?"#f4efe4":"#303a42");
      document.body.style.setProperty("--time-muted",dark?"#c1c8d5":"#65727a");
      document.body.style.setProperty("--ink",dark?"#f4efe4":"#303a42");
      document.body.style.setProperty("--muted",dark?"#c1c8d5":"#65727a");
      document.body.style.setProperty("--line",dark?"#485570":"#dbe4e3");
      document.body.style.setProperty("--accent","color-mix(in srgb,var(--scene-accent,#44635a) 42%,var(--time-accent) 58%)");
      document.body.style.setProperty("--card","color-mix(in srgb,var(--scene-card,#fffdf8) 42%,var(--time-card) 58%)");
      document.body.style.setProperty("--gold","color-mix(in srgb,var(--scene-gold,#c59a58) 45%,var(--time-accent) 55%)");
      syncTextContrast();
    }
  }
  function refreshRuntimeSettings() {
    applyTheme(siteThemeMode);
    if (data.settings && data.settings.autoWeatherTheme === false) {
      document.body.dataset.weather = "clear";
      $("#weatherEnable").disabled = true;
      $("#weatherStatus").textContent = "تأثير الطقس متوقف من إعدادات الإدارة.";
    } else {
      $("#weatherEnable").disabled = false;
    }
  }
  function setupThemes() {
    siteThemeMode = localStorage.getItem("el3rab-v2-theme") || "auto";
    const savedColor = localStorage.getItem("el3rab-v2-custom-color");
    if (savedColor) $("#customColor").value = savedColor;
    window.setSiteTheme = value => {
      siteThemeMode = value;
      localStorage.setItem("el3rab-v2-theme", value);
      applyTheme(value);
    };
    $$("[data-theme-pick]").forEach(button => button.addEventListener("click", () => window.setSiteTheme(button.dataset.themePick)));
    $("#applyCustom").addEventListener("click", () => {
      const color = $("#customColor").value;
      document.body.style.setProperty("--custom-sky", color);
      document.body.style.setProperty("--scene-start", color);
      document.body.style.setProperty("--scene-end", "color-mix(in srgb," + color + " 42%, #ffffff)");
      localStorage.setItem("el3rab-v2-custom-color", color);
      window.setSiteTheme("custom");
    });
    applyTheme(siteThemeMode);
    setInterval(() => { if (siteThemeMode === "auto") applyTheme("auto"); }, 60000);
    document.addEventListener("visibilitychange",()=>{if(!document.hidden&&siteThemeMode==="auto")applyTheme("auto")});
  }
  const weatherLabels = {clear:"صحو", cloud:"غيوم", rain:"مطر", snow:"ثلج", storm:"عاصفة", wind:"رياح"};
  function weatherKind(code, wind) {
    if (code >= 95) return "storm";
    if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return "snow";
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
    if (code >= 1 && code <= 48) return "cloud";
    return wind > 30 ? "wind" : "clear";
  }
  function setupWeather() {
    try {
      const saved = JSON.parse(localStorage.getItem("el3rab-v2-weather") || "null");
      if (saved) {
        document.body.dataset.weather = saved.kind;
        $("#weatherStatus").textContent = "آخر طقس محفوظ: " + (weatherLabels[saved.kind] || saved.kind) + " · " + saved.temp + "°";
      }
    } catch (_) {}
    $("#weatherEnable").addEventListener("click", () => {
      if (!navigator.geolocation) {
        $("#weatherStatus").textContent = "المتصفح لا يدعم تحديد الموقع.";
        return;
      }
      $("#weatherStatus").textContent = "بانتظار إذن الموقع…";
      navigator.geolocation.getCurrentPosition(async position => {
        try {
          const coords = position.coords;
          const url = "https://api.open-meteo.com/v1/forecast?latitude=" + coords.latitude +
            "&longitude=" + coords.longitude + "&current=temperature_2m,weather_code,wind_speed_10m,cloud_cover&timezone=auto";
          const response = await fetch(url);
          if (!response.ok) throw new Error("weather unavailable");
          const current = (await response.json()).current;
          const kind = weatherKind(current.weather_code, current.wind_speed_10m);
          document.body.dataset.weather = kind;
          localStorage.setItem("el3rab-v2-weather", JSON.stringify({kind, temp:current.temperature_2m}));
          $("#weatherStatus").textContent = "طقس موقعك: " + current.temperature_2m + "° · " + weatherLabels[kind];
        } catch (_) {
          $("#weatherStatus").textContent = "تعذر جلب الطقس؛ جرّب تاني.";
        }
      }, error => {
        $("#weatherStatus").textContent = error.code === 1 ? "الموقع لم يُسمح به؛ اختار الثيم يدويًا." : "تعذر تحديد الموقع.";
      }, {timeout:8000, maximumAge:600000});
    });
  }
  function pageSections(){return $$("main [data-section]").filter(section=>!section.hidden)}
  function pageHref(id){return "/?page="+encodeURIComponent(id==="intro"?"home":id)}
  function updateSectionRail(){
    const pages=pageSections(),index=pages.findIndex(section=>section.id===activePageId);
    activeSectionIndex=Math.max(0,index);
    const current=pages[activeSectionIndex];
    if(current){
      const dot=$("#railDot"),label=$("#railLabel"),rail=$(".scroll-rail");
      label.textContent=current.dataset.section;
      dot.setAttribute("transform","translate(0 "+(activeSectionIndex*420/Math.max(1,pages.length-1))+ ")");
      const dotBox=dot.getBoundingClientRect(),railBox=rail.getBoundingClientRect();
      label.style.top=Math.max(8,dotBox.top-railBox.top+dotBox.height/2)+"px";
    }
    $("#scrollUp").disabled=activeSectionIndex<=0;
    $("#scrollDown").disabled=activeSectionIndex>=pages.length-1;
  }
  function pageIdFromLocation(){
    const url=new URL(location.href),requested=url.searchParams.get("page")||url.hash.slice(1)||"intro";
    return requested==="home"||requested==="top"?"intro":requested==="book"?"bookDetail":requested;
  }
  window.RAF_NAVIGATE=(page,options)=>navigateToPage(page,options);
  function navigateToPage(requested,options){
    options=options||{};
    const id=requested==="home"||requested==="top"?"intro":requested;
    if(id==="catalog"){
      const currentUrl=new URL(location.href);
      activeBookSectionId=options.sectionId!==undefined?options.sectionId:(currentUrl.searchParams.get("section")||"");
      activeCategory=(options.category!==undefined?options.category:currentUrl.searchParams.get("category"))||"الكل";
      const selectedSection=bookGenreRegistry().find(section=>section.id===activeBookSectionId);
      if(selectedSection)activeCategory=selectedSection.category||activeCategory;
      else activeBookSectionId="";
      renderCategories();renderCatalog();
    }
    if(id==='customCollection')renderCustomCollection(options.collectionId||new URL(location.href).searchParams.get('collection'));else if($('#customCollection'))$('#customCollection').hidden=true;
    if(id==="bookDetail"){$("#bookDetail").hidden=false;renderBookDetail(options.bookId)}else $("#bookDetail").hidden=true;
    if(id==="account"){$("#account").hidden=false;renderAccount()}else $("#account").hidden=true;
    $("#readerProfile").hidden=id!=="readerProfile";if(id==="readerProfile")renderPublicReaderProfile(options.username||new URL(location.href).searchParams.get("username")||options.phone||new URL(location.href).searchParams.get("phone")||"");
    const pages=pageSections();
    const target=pages.find(section=>section.id===id)||pages.find(section=>section.id==="intro");
    if(!target)return;
    const nextId=target.id,home=nextId==="intro",previousPageId=activePageId,wasHomeRoute=homeRouteActive;trackActivity("section_view",nextId,target.dataset.section||nextId,1);
    homeRouteActive=home;
    // On the home route use the single homepage book ribbon and shelf.
    // The full catalog and its second ribbon must only appear on the catalog route.
    pages.forEach(section=>section.classList.toggle("page-inactive",home?section.id==="catalog":section!==target));
    const homepageRibbon=$("#homeCategoryNav"),languageTabs=$("#bookLanguageTabs");
    if(homepageRibbon)homepageRibbon.hidden=!home;
    if(languageTabs)languageTabs.hidden=!(home||nextId==="catalog");
    activePageId=nextId;document.body.dataset.page=home?"home":nextId;updateAssistantMascot(nextId,options.category||new URL(location.href).searchParams.get("category"));syncReaderRequestMusic(nextId);if(nextId==="authors")renderAuthors();
    const label=target.dataset.section||"EL 3RAB";
    document.title=home?"على الرف — مكتبة أونلاين":label+" — على الرف";
    if(options.history!==false){
      const url=new URL(location.href);url.hash="";
      if(home)url.searchParams.delete("page");else url.searchParams.set("page",nextId);
      if(nextId==='customCollection'){const collection=options.collectionId||new URL(location.href).searchParams.get('collection');if(collection)url.searchParams.set('collection',collection)}else url.searchParams.delete('collection');
      if(nextId==="series"){if(options.series)url.searchParams.set("series",options.series);else url.searchParams.delete("series")}else url.searchParams.delete("series");
      if(nextId==="catalog"){
        if(activeCategory!=="الكل")url.searchParams.set("category",activeCategory);else url.searchParams.delete("category");
        if(activeBookSectionId)url.searchParams.set("section",activeBookSectionId);else url.searchParams.delete("section");
      }else{url.searchParams.delete("category");url.searchParams.delete("section")}
      if(nextId==="bookDetail"){const bookId=options.bookId||url.searchParams.get("book");if(bookId)url.searchParams.set("book",bookId)}else url.searchParams.delete("book");
      const state={page:nextId},relative=url.pathname+url.search;
      if(options.replace)history.replaceState(state,"",relative);else history.pushState(state,"",relative);
    }
    renderTracks();renderSeriesSection();
    updateSectionRail();
    // Never send a reader to the top when an action stays on the SAME page.
    // Opening a different book or series is a genuine new page and may scroll.
    // activePageId follows the visible HOME section on scroll; it is not the route.
    // Re-clicking Home must never reset the visitor's scroll position.
    const routeChanged=home?!wasHomeRoute:wasHomeRoute||previousPageId!==nextId;
    if(options.scroll!==false&&(routeChanged||options.forceScroll===true||(nextId==="bookDetail"&&Boolean(options.bookId))||(nextId==="series"&&Boolean(options.series))))
      window.scrollTo({top:0,behavior:options.smooth?"smooth":"auto"});
    $$("a[href]").forEach(link=>{
      const url=new URL(link.href,location.href),linkPage=url.searchParams.get("page")||url.hash.slice(1);
      if(linkPage)link.setAttribute("aria-current",(linkPage===(nextId==="intro"?"home":nextId)||linkPage===nextId)?"page":"false");
    });
  }
  function setupSectionRail() {
    updateSectionRail();
    const move = direction => {
      const sections=pageSections(),destination=sections[Math.max(0,Math.min(sections.length-1,activeSectionIndex+direction))];
      if(destination){let smooth=(data.settings.scrollRail||{}).motion!=="instant";try{const userMotion=JSON.parse(localStorage.getItem("el3rab-v2-visitor-motion-settings")||"{}");if(typeof userMotion.smooth==="boolean")smooth=userMotion.smooth}catch(_){}if(homeRouteActive){activePageId=destination.id;syncReaderRequestMusic(activePageId);destination.scrollIntoView({behavior:smooth?"smooth":"auto",block:"start"});updateSectionRail()}else navigateToPage(destination.id,{smooth})}
    };
    $("#scrollUp").addEventListener("click", () => move(-1));
    $("#scrollDown").addEventListener("click", () => move(1));
  }
  function parseYouTubeId(source) {
    try {
      const url = new URL(source);
      if (url.hostname.includes("youtu.be")) return url.pathname.split("/").filter(Boolean)[0] || "";
      const direct = url.searchParams.get("v");
      if (direct) return direct;
      const parts = url.pathname.split("/").filter(Boolean);
      const index = parts.findIndex(part => ["embed", "shorts", "live"].includes(part));
      return index >= 0 ? parts[index + 1] || "" : "";
    } catch (_) { return ""; }
  }
  function showFloatingVideo(){
    const player=$("#videoFloat");player.hidden=false;player.classList.remove("is-minimized");
    $("#videoHide").textContent="−";$("#videoHide").setAttribute("aria-label","تصغير مشغل الفيديو");
    player.style.opacity=localStorage.getItem("el3rab-v2-video-opacity")||"1";
    $("#videoOpacity").value=player.style.opacity;$("#musicPanel").hidden=true;
    // Open next to (preferably above) the media trigger, rather than at the document's top.
    // Explicitly dragged positions remain untouched across openings/reloads.
    let userPosition=null;
    try{userPosition=JSON.parse(localStorage.getItem("el3rab-v2-video-pos")||"null")}catch(_){}
    if(!userPosition){
      const anchor=$("#musicToggle")||$("#podcastToggle");
      if(anchor){
        const trigger=anchor.getBoundingClientRect();
        const w=player.offsetWidth||350,h=player.offsetHeight||230,margin=8;
        const left=Math.max(margin,Math.min(innerWidth-w-margin,trigger.left+trigger.width/2-w/2));
        const preferred=trigger.top-h-margin;
        const top=preferred>=margin?preferred:Math.min(Math.max(margin,trigger.bottom+margin),Math.max(margin,innerHeight-h-margin));
        player.style.left=Math.round(left)+"px";player.style.top=Math.round(top)+"px";player.style.right="auto";
      }
    }
  }
  function isSilentCoverMedia(element){
    return element?.tagName==='VIDEO'&&(element.id==='heroCoverVideo'||element.matches('.journey-video-cover,[data-raf-silent-cover]'));
  }
  function pauseOtherLibraryMedia(){
    // Audible players share focus. Decorative cover videos are independent.
    document.querySelectorAll('audio,video').forEach(element=>{if(isSilentCoverMedia(element))return;try{element.pause()}catch(_){}});
    ['#musicMedia','#videoMedia'].forEach(selector=>{const host=$(selector);if(host)host.querySelectorAll('iframe').forEach(frame=>frame.remove())});
    const podcast=document.querySelector('#podcastPlayerPanel');
    if(podcast){podcast.querySelectorAll('audio,video').forEach(element=>{try{element.pause()}catch(_){}});podcast.querySelectorAll('iframe').forEach(frame=>frame.remove())}
  }
  const musicResumeKey='raf-public-music-resume-v1';
  function configureMusicResume(audio,track,state){
    audio.autoplay=false;
    const save=()=>{try{localStorage.setItem(musicResumeKey,JSON.stringify({id:track.id,source:track.source,title:track.title,privateOwner:track.privateOwner||'',time:audio.currentTime||0,playing:!audio.paused&&!audio.ended,volume:audio.volume,at:Date.now()}))}catch(_){}};
    let last=0;audio.addEventListener('timeupdate',()=>{if(Date.now()-last>1000){last=Date.now();save()}});
    for(const event of ['play','pause','seeked','ended','volumechange'])audio.addEventListener(event,save);
    window.addEventListener('pagehide',save,{once:true});
    audio.addEventListener('loadedmetadata',()=>{if(state){audio.currentTime=Math.min(Number(state.time)||0,Number.isFinite(audio.duration)?Math.max(0,audio.duration-.1):Infinity);audio.volume=Math.max(0,Math.min(1,Number(state.volume??1)))}
      if(!state||state.playing){audio.play().catch(()=>{if(state){const resume=()=>{audio.play().catch(()=>{});document.removeEventListener('pointerdown',resume);document.removeEventListener('keydown',resume)};document.addEventListener('pointerdown',resume,{once:true});document.addEventListener('keydown',resume,{once:true})}})}
    },{once:true});
  }
  function restoreMusicResume(){try{const state=JSON.parse(localStorage.getItem(musicResumeKey)||'null');if(!state)return;let track=tracks.find(t=>t.source===state.source&&(!state.id||t.id===state.id));if(!track&&state.privateOwner){const rows=JSON.parse(localStorage.getItem('raf-staff-playlist-v1:'+state.privateOwner)||'[]');track=rows.find(t=>t.id===state.id);if(track)track={...track,privateOwner:state.privateOwner}}if(track&&track.type!=='video'&&!/youtube\.com|youtu\.be|spotify\.com/i.test(track.source)){playTrack(track,{...state,playing:false})}}catch(_){}}
  async function playTrack(track,restoreState=null) {
    if (!track) return;
    pauseOtherLibraryMedia();
    if (String(track.source).startsWith("media:")) {
      try {
        const blob=await window.EL3RAB_MEDIA.get(String(track.source).slice(6));
        if(!blob)throw new Error("missing media");
        const objectUrl=URL.createObjectURL(blob);
        if(track.type==="video"||blob.type.startsWith("video/")){
          const video=document.createElement("video");video.controls=true;video.autoplay=true;video.playsInline=true;video.src=objectUrl;
          $("#videoTitle").textContent=track.title||"فيديو";$("#videoMedia").replaceChildren(video);
          showFloatingVideo();return;
        }
        const audio=document.createElement("audio");audio.controls=true;audio.autoplay=true;audio.src=objectUrl;configureMusicResume(audio,track,restoreState);
        $("#musicMedia").replaceChildren(audio);$("#musicPanel").hidden=false;return;
      } catch(_) { toast("الملف المرفوع غير متاح على هذا المتصفح.");return; }
    }
    let url;
    try { url = new URL(track.source); } catch (_) { toast("الرابط غير صالح."); return; }
    if (/youtube\.com|youtu\.be/i.test(url.hostname)) {
      const videoId = parseYouTubeId(track.source);
      if (!videoId) { toast("رابط YouTube غير صالح."); return; }
      const frame = document.createElement("iframe");
      frame.title = track.title || "مشغل YouTube";
      frame.allow = "autoplay; encrypted-media; picture-in-picture; web-share";
      frame.allowFullscreen = true;
      frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(videoId) + "?autoplay=1&controls=1&playsinline=1";
      $("#videoTitle").textContent = track.title || "فيديو";
      $("#videoMedia").replaceChildren(frame);
      showFloatingVideo();
      return;
    }
    if (/spotify\.com/i.test(url.hostname)) {
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts[0] === "embed") parts.shift();
      if (!["track", "album", "playlist", "episode", "show"].includes(parts[0])) {
        toast("استخدم رابط Track أو Album أو Playlist من Spotify.");
        return;
      }
      const frame = document.createElement("iframe");
      frame.title = track.title || "مشغل Spotify";
      frame.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
      frame.src = "https://open.spotify.com/embed/" + parts.map(encodeURIComponent).join("/");
      $("#musicMedia").replaceChildren(frame);
      $("#musicPanel").hidden = false;
      return;
    }
    if (track.type==="video"||/\.(mp4|webm|ogg)(\?|$)/i.test(url.pathname+url.search)) {
      const video=document.createElement("video");video.controls=true;video.autoplay=true;video.playsInline=true;video.src=track.source;
      $("#videoTitle").textContent=track.title||"فيديو";$("#videoMedia").replaceChildren(video);
      showFloatingVideo();return;
    }
    if (url.protocol === "http:" || url.protocol === "https:") {
      const audio = document.createElement("audio");
      audio.controls = true;
      audio.autoplay = true;
      audio.src = track.source;
      configureMusicResume(audio,track,restoreState);
      audio.addEventListener("error", () => toast("استخدم رابط MP3 مباشر أو رابط YouTube/Spotify."));
      $("#musicMedia").replaceChildren(audio);
      $("#musicPanel").hidden = false;
      return;
    }
    toast("الرابط غير مدعوم.");
  }
  function setupPlayer() {
    // Silent covers never acquire audio focus or pause another player.
    document.addEventListener('volumechange',event=>{const video=event.target;if(isSilentCoverMedia(video)){if(!video.muted)video.muted=true;if(video.volume!==0)video.volume=0;}},true);
    // Audible user-opened audio/video players retain their existing focus rule.
    document.addEventListener('play',event=>{
      const active=event.target;
      if(!(active instanceof HTMLMediaElement))return;
      if(isSilentCoverMedia(active)){active.defaultMuted=true;active.muted=true;active.volume=0;active.playsInline=true;return;}
      document.querySelectorAll('audio,video').forEach(other=>{
        if(other!==active&&!isSilentCoverMedia(other)&&!other.paused){try{other.pause()}catch(_){}}
      });
    },true);
    $("#musicToggle").addEventListener("click", () => {
      const video=$("#videoFloat");
      if(video.classList.contains("is-minimized")){
        video.classList.remove("is-minimized");$("#videoHide").textContent="−";$("#videoHide").setAttribute("aria-label","تصغير مشغل الفيديو");
        $("#musicPanel").hidden=true;return;
      }
      $("#musicPanel").hidden = !$("#musicPanel").hidden;
      if(!$("#musicPanel").hidden){$("#podcastPlayerPanel").hidden=true;$("#podcastToggle").setAttribute("aria-expanded","false")}
    });
    $("#musicClose").addEventListener("click", () => { $("#musicPanel").hidden = true; });
    $("#trackList").addEventListener("click", event => {
      const button = event.target.closest("[data-track]");
      if (button) playTrack(tracks[Number(button.dataset.track)]);
    });
    $("#seriesGrid").addEventListener("click",async event=>{
      const seriesLink=event.target.closest("[data-open-series]");
      if(seriesLink){event.preventDefault();navigateToPage("series",{series:seriesLink.dataset.openSeries});return}
      const button=event.target.closest("[data-series-play]");if(!button)return;
      const track=tracks.find(item=>item.id===button.dataset.seriesPlay),audio=button.closest(".series-detail-card")?.querySelector("[data-series-audio]");
      if(!track||!audio)return;
      if(!audio.paused){audio.pause();button.setAttribute("aria-pressed","false");button.textContent="♫ شغّل موسيقى السلسلة";return}
      if(!audio.src){
        let source=String(track.source||"");
        if(track.type==="video"||/youtu(?:be)?\./i.test(source)){toast("اختار ملفًا صوتيًا أو رابط صوت مباشر لموسيقى السلسلة.");return}
        if(source.startsWith("media:")){
          try{const blob=await window.EL3RAB_MEDIA?.get(source.slice(6));if(!blob||!blob.type.startsWith("audio/"))throw Error("missing audio");source=URL.createObjectURL(blob);audio.dataset.objectUrl=source}catch(_){toast("ملف موسيقى السلسلة مش موجود على المتصفح ده.");return}
        }else if(!/^https?:\/\//i.test(source)){toast("رابط موسيقى السلسلة غير صالح.");return}
        audio.src=source;
        audio.addEventListener("ended",()=>{button.setAttribute("aria-pressed","false");button.textContent="♫ شغّل موسيقى السلسلة"},{once:false});
      }
      try{await audio.play();button.setAttribute("aria-pressed","true");button.textContent="⏸ إيقاف موسيقى السلسلة مؤقتًا"}catch(_){toast("المتصفح منع تشغيل الموسيقى؛ اضغط تشغيل مرة تانية.")}
    });
    $("#trackAddForm").addEventListener("submit", async event => {
      event.preventDefault();
      const source = $("#trackUrl").value.trim();
      const localOwner=()=>{let id=localStorage.getItem("raf-private-media-owner-v1");if(!id){id=crypto.randomUUID();localStorage.setItem("raf-private-media-owner-v1",id)}return id};
      const title = $("#trackTitle").value.trim() || source,file=$("#trackFile").files&&$("#trackFile").files[0],account=currentCustomer();
      if(!file&&!source){toast("أضف رابطًا أو ارفع ملفًا.");return}
      try {
        let track;if(file){if(!window.EL3RAB_MEDIA)throw new Error("media unavailable");if(file.size>80*1024*1024){toast("الملف أكبر من حد المعاينة المحلي (80 ميجابايت).");return}const id="customer-media-"+Date.now();await window.EL3RAB_MEDIA.put(id,file);track={id:"customer-"+Date.now(),title,source:"media:"+id,type:file.type.startsWith("video/")?"video":"audio",origin:"customer",status:"pending",ownerId:account&&account.id||"",submittedBy:account&&account.displayName||account&&account.username||"زائر",createdAt:new Date().toISOString()}}
        else{const url=new URL(source);if(!["http:","https:"].includes(url.protocol))throw new Error("invalid");track={id:"customer-"+Date.now(),title,source,type:/youtube|youtu\.be/i.test(source)?"video":/spotify/i.test(source)?"spotify":/\.(mp4|webm|ogg)(\?|$)/i.test(url.pathname+url.search)?"video":"audio",origin:"customer",status:"pending",ownerId:account&&account.id||"",submittedBy:account&&account.displayName||account&&account.username||"زائر",createdAt:new Date().toISOString()}}
        track.localOwnerId=localOwner();
        customerTracks.push(track);
        localStorage.setItem("el3rab-v2-tracks", JSON.stringify(customerTracks));
        renderTracks();
        event.target.reset();
        $("#musicPanel").hidden=true;
        toast("اتحفظ المقطع في قائمتك الخاصة على هذا الجهاز، بانتظار المراجعة.");
      } catch (_) {
        toast("اكتب رابطًا مباشرًا يبدأ بـ https:// أو رابط YouTube أو Spotify.");
      }
    });
    $("#videoHide").addEventListener("click", () => {
      const player=$("#videoFloat"),minimized=player.classList.toggle("is-minimized");
      $("#videoHide").textContent=minimized?"↗":"−";
      $("#videoHide").setAttribute("aria-label",minimized?"تكبير مشغل الفيديو":"تصغير مشغل الفيديو");
    });
    $("#videoStop").addEventListener("click", () => {
      $("#videoMedia").replaceChildren();
      $("#videoFloat").hidden = true;$("#videoFloat").classList.remove("is-minimized");
      $("#videoHide").textContent="−";$("#videoHide").setAttribute("aria-label","تصغير مشغل الفيديو");
    });
    $("#videoOpacity").addEventListener("input", event => {
      const opacity = Number(event.target.value);
      $("#videoFloat").style.opacity = opacity;
      localStorage.setItem("el3rab-v2-video-opacity", String(opacity));
    });
    const head = $("#videoHead");
    const panel = $("#videoFloat");
    let drag = null;
    head.addEventListener("pointerdown", event => {
      if (event.target.closest("button, input, label")) return;
      const rect = panel.getBoundingClientRect();
      drag = {x:event.clientX - rect.left, y:event.clientY - rect.top};
      head.setPointerCapture(event.pointerId);
    });
    head.addEventListener("pointermove", event => {
      if (!drag) return;
      panel.style.left = Math.max(8, Math.min(innerWidth - panel.offsetWidth - 8, event.clientX - drag.x)) + "px";
      panel.style.top = Math.max(8, Math.min(innerHeight - panel.offsetHeight - 8, event.clientY - drag.y)) + "px";
      panel.style.right = "auto";
    });
    head.addEventListener("pointerup", () => {
      if (!drag) return;
      drag = null;
      localStorage.setItem("el3rab-v2-video-pos", JSON.stringify({left:panel.style.left, top:panel.style.top}));
    });
    try {
      const saved = JSON.parse(localStorage.getItem("el3rab-v2-video-pos") || "null");
      if (saved) { panel.style.left = saved.left; panel.style.top = saved.top; panel.style.right = "auto"; }
    } catch (_) {}
  }
  function setupCart() {
    $("#cartOpen").addEventListener("click", () => {
      $("#cartDrawer").hidden = false;
      $("#scrim").hidden = false;
    });
    const close = () => { $("#cartDrawer").hidden = true; $("#scrim").hidden = true; };
    $("#cartClose").addEventListener("click", close);
    $("#scrim").addEventListener("click", close);
    $("#cartItems").addEventListener("click", event => {
      const button = event.target.closest("[data-cart]");
      if (!button) return;
      const item = cart.find(row => row.id === button.dataset.cart);
      if(item)changeCartQuantity(item.id,Number(button.dataset.change));
    });
    $("#pointsUse").addEventListener("input", renderCart);
    $("#checkoutUsePunchReward")?.addEventListener("change",renderCart);
    const checkoutDelivery=$("#checkoutDelivery"),checkoutEmail=$("#checkoutEmail"),checkoutLandmark=$("#checkoutLandmark");
    /* 139: address dataset (101KB) loads only when the checkout address form is first used */(function(){let started=false;const run=()=>{if(started)return;started=true;try{window.RAF_EGYPT_ADDRESSES?.init(document,(data.settings&&data.settings.extraLocations)||[]).catch(()=>{})}catch(_){}};const gov=document.getElementById("checkoutGovernorate");if(gov){["focus","pointerdown","input"].forEach(t=>gov.addEventListener(t,run,{once:true,passive:true}))}const dlg=document.getElementById("checkoutDialog");if(dlg){["click","pointerdown"].forEach(t=>dlg.addEventListener(t,run,{once:true,capture:true,passive:true}))}window.RAF_EGYPT_LAZY=run;})();
    const phoneInput=$("#checkoutPhone");if(phoneInput){phoneInput.inputMode='numeric';phoneInput.setAttribute('maxlength','11');phoneInput.setAttribute('minlength','11');phoneInput.addEventListener('input',()=>{phoneInput.value=String(phoneInput.value||'').replace(/[٠-٩]/g,ch=>String(ch.charCodeAt(0)-0x660)).replace(/[۰-۹]/g,ch=>String(ch.charCodeAt(0)-0x6f0)).replace(/\D/g,'').slice(0,11)});}

    if(checkoutEmail){checkoutEmail.required=false;const label=checkoutEmail.closest("label");if(label&&label.firstChild)label.firstChild.nodeValue="البريد الإلكتروني (اختياري للمنتجات الورقية) "}
    if(checkoutLandmark){checkoutLandmark.required=true;checkoutLandmark.placeholder="مثال: بجوار المدرسة أو الصيدلية"}
    // Keep metro delivery unavailable by default, even if later checkout setup fails.
    if(checkoutDelivery&&!checkoutDelivery.querySelector('option[value="أقرب محطة مترو"]'))checkoutDelivery.insertAdjacentHTML("beforeend",'<option value="أقرب محطة مترو" disabled title="متاح بعد اختيار محافظة القاهرة أو الجيزة">توصيل لأقرب محطة مترو · خصم على التوصيل</option>');
    if(checkoutDelivery&&!$("#checkoutMetroStation")){checkoutDelivery.closest("label").insertAdjacentHTML("afterend",'<label id="checkoutMetroStationWrap" hidden>اسم أقرب محطة مترو<input id="checkoutMetroStation" autocomplete="off" placeholder="اختر القاهرة أو الجيزة أولًا" disabled></label>');const shippingRow=$("#checkoutSummaryShipping")&&$("#checkoutSummaryShipping").parentElement;if(shippingRow)shippingRow.insertAdjacentHTML("afterend",'<div id="checkoutMetroDiscountRow" hidden><span>خصم الاستلام قرب المترو</span><b id="checkoutSummaryMetroDiscount">0 ج.م</b></div>')}
    const setCheckoutFields=()=>{
      const digitalPolicy=window.RAF_CHECKOUT_DIGITAL?.describeCart(cart.map(row=>({...(bookById(row.id)||{}),quantity:row.quantity})))||{containsDigital:cart.some(row=>["PDF","صوتي","كتاب صوتي","Audiobook","Audio"].includes(String(bookById(row.id)?.type||""))),digitalOnly:cart.length>0&&cart.every(row=>["PDF","صوتي","كتاب صوتي","Audiobook","Audio"].includes(String(bookById(row.id)?.type||"")))};
      const digitalOnly=digitalPolicy.digitalOnly,containsDigital=digitalPolicy.containsDigital;
      if(digitalOnly)$("#checkoutDelivery").value="استلام من المكتبة";
      // The form is shared internally but presents type-specific checkout views.
      const checkoutHeader=$("#checkoutForm .panel-head h2");
      if(checkoutHeader)checkoutHeader.textContent=digitalOnly?"طلب نسخة PDF أو كتاب صوتي":containsDigital?"طلب ورقي ورقمي معًا":"بيانات طلب الكتب الورقية";
      const deliverySelectLabel=$("#checkoutDelivery").closest("label");
      if(deliverySelectLabel)deliverySelectLabel.hidden=digitalOnly;
      $("#checkoutDialog").dataset.checkoutType=digitalOnly?"digital":containsDigital?"mixed":"paper";
      $("#checkoutDigitalDialog").dataset.checkoutType="digital";
      const groups=$("#checkoutProductBreakdown");
      if(groups){const physicalRows=cart.filter(row=>!window.RAF_CHECKOUT_DIGITAL?.isDigital(bookById(row.id)?.type)),digitalRows=cart.filter(row=>window.RAF_CHECKOUT_DIGITAL?.isDigital(bookById(row.id)?.type));
        groups.hidden=!digitalRows.length;groups.innerHTML=digitalRows.length?'<div class="checkout-product-group"><strong>النسخ الرقمية — إرسال بعد اعتماد الدفع</strong><ul>'+digitalRows.map(row=>'<li>'+esc(bookById(row.id)?.title||'كتاب رقمي')+' × '+Number(row.quantity||1).toLocaleString('en-US')+'</li>').join('')+'</ul><small>البريد الإلكتروني إلزامي ولا يمكن الدفع عند الاستلام.</small></div>'+(physicalRows.length?'<div class="checkout-product-group"><strong>الكتب الورقية — استلام أو توصيل</strong><ul>'+physicalRows.map(row=>'<li>'+esc(bookById(row.id)?.title||'كتاب ورقي')+' × '+Number(row.quantity||1).toLocaleString('en-US')+'</li>').join('')+'</ul><small>رسوم التوصيل محسوبة للمنتجات الورقية فقط.</small></div>':''):'',groups.dataset.orderType=digitalRows.length&&physicalRows.length?'mixed':'digital';
      }
      const metroAllowed=(()=>{const gov=String($("#checkoutGovernorate")?.value||"").trim().toLowerCase().replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/\s+/g," ");return /^(?:محافظه )?(?:القاهره|الجيزه|cairo|giza)(?: governorate)?$/.test(gov)})();
      const metroOption=$("#checkoutDelivery")?.querySelector('option[value="أقرب محطة مترو"]');
      if(metroOption)metroOption.disabled=!metroAllowed;
      if(!metroAllowed&&$("#checkoutDelivery").value==="أقرب محطة مترو")$("#checkoutDelivery").value="توصيل";
      const mode=$("#checkoutDelivery").value,pickup=mode==="استلام من المكتبة",metro=metroAllowed&&mode==="أقرب محطة مترو",noAddress=pickup||metro,fields=$("#deliveryFields").querySelectorAll("input"),metroWrap=$("#checkoutMetroStationWrap"),metroStation=$("#checkoutMetroStation");
      // A metro address still needs the governorate visible and editable. Previously
      // the entire fieldset was hidden, locking the customer into the selected area.
      $("#deliveryFields").hidden=pickup;
      fields.forEach(field=>{
        const governorate=field.id==="checkoutGovernorate";
        const enabled=!pickup&&(!metro||governorate);
        field.disabled=!enabled;
        field.required=enabled&&!['checkoutApartment','checkoutLandmark'].includes(field.id);
        const label=field.closest('label');if(label)label.hidden=metro&&!governorate;
      });
      if(metroWrap)metroWrap.hidden=!metro;
      if(metroStation){metroStation.disabled=!metro;metroStation.required=metro;metroStation.placeholder=metroAllowed?"اكتب اسم أقرب محطة":"اختر القاهرة أو الجيزة أولًا";}
      const metroRow=$("#checkoutMetroDiscountRow");if(metroRow)metroRow.hidden=!metro;
      const hasRental=cart.some(item=>bookById(item.id)&&bookById(item.id).type==="استعارة"),rentalFields=$("#rentalCheckoutFields"),nationalId=$("#checkoutNationalId"),nationalIdPhoto=$("#checkoutNationalIdPhoto"),guarantor=$("#checkoutGuarantorPhone"),agreement=$("#rentalAgreementAccepted"),guarantorIdPhoto=$("#checkoutGuarantorIdPhoto");
      rentalFields.hidden=!hasRental;[nationalId,nationalIdPhoto,guarantor,guarantorIdPhoto,agreement].forEach(field=>{field.required=hasRental;field.disabled=!hasRental});
      if(checkoutEmail){checkoutEmail.required=containsDigital;const label=checkoutEmail.closest("label");if(label&&label.firstChild)label.firstChild.nodeValue=containsDigital?"البريد الإلكتروني (مطلوب لإرسال النسخة الرقمية) ":"البريد الإلكتروني (اختياري) "}const cashOption=$("#checkoutPayment").querySelector('option[value="الدفع عند الاستلام"]');if(cashOption)cashOption.disabled=containsDigital;if(containsDigital&&$("#checkoutPayment").value==="الدفع عند الاستلام")$("#checkoutPayment").value="InstaPay";if(hasRental)$("#rentalAgreementText").textContent=(data.settings.rental&&data.settings.rental.agreement)||"أقرّ أنني مسؤول عن الكتاب، وفي حالة حدوث تلف أو فقد أتحمل مبلغ التأمين المحدد من المكتبة.";
      const method=$("#checkoutPayment").value,electronic=method!=="الدفع عند الاستلام",payments=data.settings.payments||{},details=$("#paymentDetails"),proof=$("#checkoutProof");
      details.hidden=!electronic;proof.required=electronic&&method!=="بطاقة بنكية (TEST)";
      if(electronic){const isWallet=method==="محفظة إلكترونية",destination=isWallet?(payments.wallet||""):(payments.instapay||"");$("#paymentDetailsTitle").textContent=isWallet?"بيانات المحفظة":"بيانات InstaPay";$("#paymentDetailsAddress").textContent=(destination||"بيانات الدفع لم تُضفها الإدارة بعد")+(payments.bankOwner?" · باسم "+payments.bankOwner:"")}
      const type=hasRental?'rental':digitalOnly?'digital':containsDigital?'mixed':'paper';
      if(window.RAF_CHECKOUT_FIELDS)window.RAF_CHECKOUT_FIELDS.apply(document,data.settings.checkoutFieldRules||{},type,metro?{metro:true}:pickup);
      renderCheckoutSummary($("#checkoutDelivery").value);
      setMixedCheckoutView(mixedCheckout());
    };
    const checkMetroGovernorate=()=>setCheckoutFields();
    $("#checkoutGovernorate")?.addEventListener("change",checkMetroGovernorate);
    $("#checkoutGovernorate")?.addEventListener("input",checkMetroGovernorate);
    checkMetroGovernorate();
    $("#checkoutDelivery").addEventListener("change",setCheckoutFields);
    $("#checkoutPayment").addEventListener("change",setCheckoutFields);
    setCheckoutFields();
    $("#clearCheckoutCodes")?.addEventListener("click",()=>{
      appliedCodes={voucher:null,gift:null};$("#checkoutCode").value="";showAppliedCheckoutCodes("تم إلغاء الأكواد.");renderCart();
    });
    $("#applyCheckoutCode").addEventListener("click", () => {
      const code = $("#checkoutCode").value.trim().toUpperCase();
      if (!code) {showAppliedCheckoutCodes("اكتب الكود الأول.");toast("اكتب الكود الأول.");renderCart();return;}
      const identity=visitorIdentity(),voucher=(data.commerce.vouchers||[]).find(item=>String(item.code||"").toUpperCase()===code&&item.active!==false&&Number(item.remaining||0)>0&&(!item.accountId||item.accountId===currentCustomer()?.id)&&(!Array.isArray(item.productIds)||item.productIds.some(id=>cart.some(row=>String(row.id)===String(id))))),gift=(data.commerce.giftCards||[]).find(item=>item.code.toUpperCase()===code&&item.active!==false&&Number(item.balance)>0&&(Number(item.maxUses||0)===0||Number(item.usageCount||0)<Number(item.maxUses)));
      const expiry=voucher&&voucher.expiry||gift&&gift.expiry;
      if(expiry&&new Date(expiry+"T23:59:59")<new Date()){showAppliedCheckoutCodes("الكود انتهت صلاحيته.");toast("الكود انتهت صلاحيته.");renderCart();return}
      if(voucher){
        if((voucher.usedBy||[]).includes(identity)){showAppliedCheckoutCodes("القسيمة مستخدمة بالفعل.");toast("القسيمة مخصصة لاستخدام واحد لكل عميل أو جهاز.");renderCart();return}
        appliedCodes={voucher:code,gift:null};$("#checkoutCode").value="";showAppliedCheckoutCodes("اتطبقت القسيمة. تم استبدال أي كود سابق.");renderCart();return;
      }
      if(gift){appliedCodes={voucher:null,gift:code};$("#checkoutCode").value="";showAppliedCheckoutCodes("اتطبقت بطاقة الهدية. تم استبدال أي كود سابق.");renderCart();return}
      showAppliedCheckoutCodes("الكود غير صالح أو استُنفد.");toast("الكود غير صالح أو استُنفد.");renderCart();
    });
    $("#cartNext").addEventListener("click", () => {
      if (!cart.length) return;
      const account=currentCustomer();
      if(account&&cart.some(row=>bookById(row.id)?.type==="استعارة")&&overdueBorrowOrders(account).length){toast("عندك استعارة متأخرة؛ طلبات الاستعارة الجديدة متوقفة مؤقتًا حتى إرجاع الكتاب. باقي الموقع متاح.");return}
      if(!account&&accountRequiredForCart()){
        $("#cartDrawer").hidden=true;$("#scrim").hidden=true;
        requestCustomerLogin("الاستعارة وشراء PDF والكتب الصوتية تتطلب حسابًا مسجلًا.");
        return;
      }
      pendingCheckoutAfterAuth=false;
      if(account)fillCheckoutForCustomer(account);
      const note=document.querySelector(".checkout-account-note"),loginLink=$("#checkoutAccountOpen");
      if(loginLink)loginLink.hidden=!!account;
      if(note&&note.firstChild)note.firstChild.nodeValue=account?("أنت داخل بحساب "+((account.displayName||account.username)||"")+"؛ الطلب هيتحفظ في صفحة حسابك. "):(accountRequiredForCart()?"لازم تكون مسجل الدخول لإتمام الطلب ده. ":"تقدر تكمل طلب الكتب الورقية كضيف من غير حساب. ");
      renderCheckoutSummary($("#checkoutDelivery").value);
      setCheckoutFields();
      $("#cartDrawer").hidden=true;$("#scrim").hidden=true;openCheckoutModal();
    });
    $("#checkoutAccountOpen").addEventListener("click",()=>{pendingCheckoutAfterAuth=true;closeCheckoutModal();$("#authDialog").showModal()});
    $("#authDialog").addEventListener("close",()=>{if(!currentCustomer()){pendingCheckoutAfterAuth=false;pendingServiceAfterAuth=""}});
    $("#checkoutClose").addEventListener("click",()=>closeCheckoutModal());
    $("#checkoutForm").addEventListener("submit",async event=>{
      event.preventDefault();
      if (window.RAF_OFFLINE?.isOffline?.()) { toast("أنت دلوقتي بدون إنترنت. السلة محفوظة؛ ارجع لما الاتصال يشتغل عشان نراجع السعر والمخزون ونؤكد الطلب."); return; }
      // Web Locks serializes checkout submissions across tabs of ONE origin.
      const completeCheckout=async()=>{
      if(mixedCheckout()&&!(mixedCheckoutState.paperDone&&mixedCheckoutState.digitalDone)){
        toast('كمّل نافذتي الورقي والرقمي الأول.');return;
      }
      try {
      if(!currentCustomer()&&accountRequiredForCart()){
        closeCheckoutModal();
        requestCustomerLogin("لا يمكن تأكيد طلب استعارة أو PDF أو كتاب صوتي بدون حساب.");
        return;
      }
      if(cart.some(row=>bookById(row.id)?.type==="استعارة")&&overdueBorrowOrders().length){toast("فيه استعارة متأخرة. لا يمكن تأكيد استعارة جديدة قبل تسويتها.");return}
      // Normalize any legacy session with both types set: the latest Gift Card wins.
      if(appliedCodes.voucher&&appliedCodes.gift)appliedCodes.voucher=null;
      for(const kind of ['voucher','gift']){
        const code=appliedCodes[kind];if(!code)continue;
        const source=kind==='voucher'?data.commerce.vouchers:data.commerce.giftCards;
        const item=(source||[]).find(row=>String(row.code||'').toUpperCase()===code);
        const expired=item?.expiry&&new Date(item.expiry+'T23:59:59')<new Date();
        const exhausted=kind==='voucher'?Number(item?.remaining||0)<=0:Number(item?.balance||0)<=0||(Number(item?.maxUses||0)>0&&Number(item?.usageCount||0)>=Number(item?.maxUses));
        if(!item||item.active===false||expired||exhausted||(kind==="voucher"&&((item.accountId&&item.accountId!==currentCustomer()?.id)||(Array.isArray(item.productIds)&&!item.productIds.some(id=>cart.some(row=>String(row.id)===String(id))))))){appliedCodes[kind]=null;showAppliedCheckoutCodes('انتهت صلاحية '+(kind==='voucher'?'القسيمة':'بطاقة الهدية')+'؛ راجع إجمالي الطلب.');renderCart();toast('الكود لم يعد صالحًا. راجع الإجمالي قبل التأكيد.');return}
      }
      // Reprice under the local checkout lock using the latest shared TEST state.
      // Never submit an old basket after a promotion, price or redemption limit changes.
      const previousTotals=checkoutTotals();
      try{const latest=JSON.parse(localStorage.getItem(dataKey)||'null');if(latest?.products){data={...data,...latest,settings:{...data.settings,...latest.settings,delivery:{...data.settings.delivery,...latest.settings?.delivery}},commerce:{...data.commerce,...latest.commerce}};}}catch(_){}
      const totals=checkoutTotals();
      const fingerprint=price=>JSON.stringify({total:price.total,offerDiscount:price.offerDiscount,
        offers:(price.selectedOffers||[]).map(o=>[o.offerId,o.discount]),voucher:price.voucherDiscount,
        gift:price.giftDiscount,points:price.pointDiscount,punch:price.punchDiscount,punchCycle:price.punchReward?.cycle});
      if(fingerprint(previousTotals)!==fingerprint(totals)){
        renderCart();toast('اتغير عرض أو سعر أو رصيد أثناء إتمام الطلب؛ راجع الإجمالي الجديد وأكد مرة أخرى.');return;
      }
      const account=currentCustomer(),method=$("#checkoutPayment").value,proofFile=$("#checkoutProof").files[0],idPhoto=$("#checkoutNationalIdPhoto").files[0],guarantorIdPhoto=$("#checkoutGuarantorIdPhoto").files[0],hasRental=cart.some(item=>bookById(item.id)&&bookById(item.id).type==="استعارة");
      if(!window.RAF_EG_PHONE.isValidEgyptNational($("#checkoutPhone").value)){toast('رقم الهاتف المصري لازم يكون 11 رقمًا ويبدأ بـ01.');return}
      const secondaryPhone=window.RAF_EG_PHONE.normalize($("#checkoutSecondaryPhone").value);if(!window.RAF_EG_PHONE.isValidOptionalEgyptNational(secondaryPhone)){toast("رقم الهاتف الاحتياطي لو مكتوب لازم يكون 11 رقمًا ويبدأ بـ01.");return}
      if(hasRental&&(!/^\d{14}$/.test($("#checkoutNationalId").value.trim())||!$("#checkoutGuarantorPhone").value.trim()||!$("#rentalAgreementAccepted").checked||!idPhoto||!idPhoto.type.startsWith("image/")||!guarantorIdPhoto||!guarantorIdPhoto.type.startsWith("image/"))){toast("للاستعارة اكتب رقم البطاقة ورقم الضامن، وارفع صورتي البطاقتين ووافق على الإقرار.");return}
      const isTestCard=window.RAF_TEST_CARD_SIMULATOR?.isTestMethod(method);
      if(isTestCard&&!window.RAF_TEST_CARD_SIMULATOR.confirmed()){toast("نفذ محاكاة الدفع بالبطاقة وحدد نتيجة نجاح تجريبية أولًا.");return}
      if(method!=="الدفع عند الاستلام"&&!isTestCard&&(!proofFile||!proofFile.type.startsWith("image/"))){toast("ارفع صورة إيصال الدفع قبل تأكيد الطلب.");return}
      const orderItems=cart.map(item=>{const product=bookById(item.id)||{},period=Number(product.borrowPeriodDays||data.settings.rental.defaultDays)||14;return{id:item.id,sku:product.sku||"",language:product.language||"ar",title:product.title||item.id,quantity:item.quantity,price:productPrice(product),type:product.type||product.category||"كتاب",category:product.category||"",borrowFee:Number(product.borrowFee||0),borrowPeriodDays:period,dueAt:"",...(product.giftCardDetails?{giftCardDetails:{...product.giftCardDetails}}:{}),...(product.libraryCardDetails?{libraryCardDetails:{...product.libraryCardDetails}}:{})}});
      for(const item of cart){const product=bookById(item.id);if(product&&product.stockQuantity!=null&&product.stockQuantity!==""&&Number(product.stockQuantity)<item.quantity){toast("المخزون المتاح من "+product.title+" أقل من الكمية المطلوبة.");return}}
      const orderKind=orderItems.some(item=>item.type==="استعارة")?"borrow":"purchase";const containsDigital=orderItems.some(item=>window.RAF_CHECKOUT_DIGITAL?.isDigital(item.type));if(containsDigital&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($("#checkoutEmail").value.trim())||!$("#checkoutPhone").value.trim())){toast("للنسخ الرقمية: أدخل بريدًا إلكترونيًا صحيحًا ورقم واتساب.");return}if(containsDigital&&method==="الدفع عند الاستلام"){toast("المنتجات الرقمية وكارت المكتبة تحتاج وسيلة دفع إلكترونية.");return}
      const selectedCard=(orderItems||[]).find(item=>item.type==='Library Card');
      if(selectedCard&&(!account||!selectedCard.libraryCardDetails||!window.RAF_LIBRARY_STOCK?.read().designs.some(d=>d.id===selectedCard.libraryCardDetails.designId&&d.enabled))){toast('لازم حساب مسجل وتصميم متاح لإصدار كارت المكتبة.');return}
      if(selectedCard&&window.RAF_LIBRARY_PROGRAM?.status(account.id).valid){toast('الكارت الحالي ساري؛ لا يمكن شراء آخر.');return}
      if(selectedCard&&Math.abs(Number(selectedCard.price)-Number(window.RAF_LIBRARY_STOCK?.read().price))>0.005){toast('اتغير سعر كارت المكتبة؛ احذف الكارت من السلة وأضفه بالسعر الجديد.');return}
      const inputLibraryCode=String($('#checkoutLibraryCardCode')?.value||'').trim();
      if(inputLibraryCode&&hasRental&&!window.RAF_LIBRARY_PROGRAM?.verifyForAccount(inputLibraryCode,account?.id)){toast('كود كارت المكتبة غير صالح أو لا يتبع حسابك.');return}
      const deliveryMode=$("#checkoutDelivery").value;
      if(deliveryMode==="أقرب محطة مترو"){
        const gov=String($("#checkoutGovernorate")?.value||"").trim().toLowerCase().replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/\s+/g," ");
        if(!/^(?:محافظه )?(?:القاهره|الجيزه|cairo|giza)(?: governorate)?$/.test(gov)){toast("توصيل المترو متاح فقط بعد اختيار محافظة القاهرة أو الجيزة.");setCheckoutFields();return}
        if(!$("#checkoutMetroStation")?.value.trim()){toast("اكتب اسم أقرب محطة مترو.");return}
      }
      const addressDetails=deliveryMode==="استلام من المكتبة"?{}:deliveryMode==="أقرب محطة مترو"?{governorate:$("#checkoutGovernorate").value.trim(),metroStation:$("#checkoutMetroStation").value.trim()}:{governorate:$("#checkoutGovernorate").value.trim(),city:$("#checkoutCity").value.trim(),area:$("#checkoutArea").value.trim(),street:$("#checkoutStreet").value.trim(),building:$("#checkoutBuilding").value.trim(),floor:$("#checkoutFloor").value.trim(),apartment:$("#checkoutApartment").value.trim(),landmark:$("#checkoutLandmark").value.trim()};
      const address=deliveryMode==="استلام من المكتبة"?"استلام من المكتبة":deliveryMode==="أقرب محطة مترو"?"أقرب محطة مترو: "+addressDetails.metroStation:Object.values(addressDetails).filter(Boolean).join("، ");
      const order={
        number:"ER-"+Date.now().toString().slice(-7),
        createdAt:new Date().toISOString(),
        customer:$("#checkoutName").value.trim(),
        phone:$("#checkoutPhone").value.trim(),phoneCountryCode:"+20",secondaryPhone,secondaryPhoneCountryCode:"+20",
        email:$("#checkoutEmail").value.trim(),accountId:account&&account.id||"",accountUsername:account&&account.username||"",guest:!account,
        address,addressDetails,
        delivery:$("#checkoutDelivery").value,
        payment:method,
        paymentVerifiedAt:isTestCard?new Date().toISOString():undefined,
        paymentStatus:isTestCard?"محاكاة دفع TEST — بلا تحصيل":method==="الدفع عند الاستلام"?"الدفع عند الاستلام":"بانتظار مراجعة إيصال الدفع",testPaymentResult:isTestCard?"success":undefined,
        kind:orderKind,
        // P47: stock is reserved on successfully completing checkout, before admin review.
        inventoryMode:"checkout-v1",inventoryState:"pending",
        items:orderItems,
        ...(mixedCheckout()?{checkoutSections:{paper:{delivery:deliveryMode,address,addressDetails},digital:{email:$("#checkoutEmail").value.trim(),accountId:account?.id||'',delivery:'رفّي بعد اعتماد الدفع'}},checkoutSectionsCompleted:true}:{}),
        subtotal:totals.subtotal,punchReward:totals.punchReward||null,punchDiscount:totals.punchDiscount||0,libraryCardCode:totals.libraryCardCode||"",libraryCardDepositDiscount:totals.depositDiscount||0,voucherCode:totals.selectedOffers.length?'':appliedCodes.voucher||"",giftCardCode:appliedCodes.gift||"",voucherDiscount:totals.voucherDiscount,giftDiscount:totals.giftDiscount,pointDiscount:totals.pointDiscount,
        appliedOffers:totals.selectedOffers.map(offer=>({offerId:offer.offerId,name:offer.name,kind:offer.kind,discountAmount:offer.discount,items:offer.items,totalBefore:offer.totalBefore,totalAfter:offer.totalAfter})),
        giftWrap:totals.giftWrapFee>=0&&Boolean($('#rafP112GiftWrap')?.checked)&&totals.physicalQuantity>0?{fee:totals.giftWrapFee,note:String($('#rafP112GiftNote')?.value||'').trim().slice(0,250)}:null,
        offerDiscount:totals.offerDiscount,metroDiscount:totals.metroDiscount,shippingBeforeMetro:totals.baseShipping,shipping:totals.shipping,total:totals.total,usedPoints:totals.points,discounts:totals.offerDiscount+totals.voucherDiscount+totals.giftDiscount+totals.pointDiscount+totals.metroDiscount+totals.depositDiscount+totals.punchDiscount,status:"جديد"
      };
      if(window.RAF_HOSTED_ORDERS?.enabled){
        // No IndexedDB media references or browser financial effects are
        // treated as a completed hosted order.
        if(hasRental){
          const submitBtn=event.target.querySelector('[type=submit]');if(submitBtn)submitBtn.disabled=true;
          try{order.rentalDocs={customer:await window.RAF_RENTAL_DOCS.upload(idPhoto,'customer'),guarantor:await window.RAF_RENTAL_DOCS.upload(guarantorIdPhoto,'guarantor')}}
          catch(error){if(submitBtn)submitBtn.disabled=false;toast(window.RAF_RENTAL_DOCS.message(error));return}
        }
        const submit=event.target.querySelector('[type=submit]');if(submit)submit.disabled=true;
        try{
          if(proofFile)order.privateReceiptId=await window.RAF_PRIVATE_RECEIPTS.upload(proofFile);
          const result=await window.RAF_HOSTED_ORDERS.create(order);
          for(const key of Object.keys(order))delete order[key];Object.assign(order,result.order);
          Object.assign(totals,{...result.order,total:result.order.total,baseShipping:result.order.shippingBeforeMetro??result.order.shipping??0,shipping:result.order.shipping??0,offerDiscount:result.order.offerDiscount??0,voucherDiscount:result.order.voucherDiscount??0,giftDiscount:result.order.giftDiscount??0,pointDiscount:result.order.pointDiscount??0});
          if(result.snapshot?.stock){for(const product of data.products||[]){if(Object.hasOwn(result.snapshot.stock,product.id))product.stockQuantity=result.snapshot.stock[product.id]}}
          // Server points remain unchanged at creation; activation owns awards.
        }catch(error){toast(window.RAF_HOSTED_API.message(error));return}finally{if(submit)submit.disabled=false}
      }else{
      if(hasRental){if(idPhoto.size>10*1024*1024||guarantorIdPhoto.size>10*1024*1024){toast("صورة البطاقة أكبر من 10 ميجابايت.");return}try{const mediaKey="rental-id-"+order.number;await window.EL3RAB_MEDIA.put(mediaKey,idPhoto);const guarantorKey="rental-guarantor-id-"+order.number;await window.EL3RAB_MEDIA.put(guarantorKey,guarantorIdPhoto);order.rentalDetails={nationalId:$("#checkoutNationalId").value.trim(),nationalIdPhoto:"media:"+mediaKey,nationalIdPhotoName:idPhoto.name,guarantorIdPhoto:"media:"+guarantorKey,guarantorIdPhotoName:guarantorIdPhoto.name,guarantorPhone:$("#checkoutGuarantorPhone").value.trim(),agreementAccepted:true,deposit:Math.max(0,orderItems.filter(item=>item.type==="استعارة").reduce((sum,item)=>sum+item.price*item.quantity,0)-totals.depositDiscount),rentalFee:orderItems.filter(item=>item.type==="استعارة").reduce((sum,item)=>sum+item.borrowFee*item.quantity,0),policy:(data.settings.rental||{}).returnPolicy||""}}catch(_){toast("تعذر حفظ صورة البطاقة على هذا الجهاز.");return}}
      if(proofFile){const mediaKey="payment-proof-"+order.number;try{await window.EL3RAB_MEDIA.put(mediaKey,proofFile);order.paymentProof="media:"+mediaKey;order.paymentProofName=proofFile.name}catch(_){toast("تعذر حفظ صورة الإيصال على هذا الجهاز.");return}}
      // Check the newest stored inventory, not the snapshot from when the cart opened.
      // Store the product reservation and the order together before showing success.
      const beforeCheckoutSite=localStorage.getItem(dataKey);
      const beforeCheckoutOrders=localStorage.getItem('el3rab-v2-orders');
      let freshSite;
      try{const raw=JSON.parse(beforeCheckoutSite||'null');freshSite=raw?{...data,...raw,settings:{...data.settings,...raw.settings,delivery:{...data.settings.delivery,...raw.settings?.delivery}},commerce:{...data.commerce,...raw.commerce}}:data}catch(_){freshSite=data}
      // A concurrent admin change may happen while proof/identity media is saved.
      // Refuse to lock in a stale discount or stale item unit price.
      const quoteData=data;
      data=freshSite;
      const freshQuote=checkoutTotals();
      const freshProductPrices=order.items.every(item=>{
        const product=(freshSite.products||[]).find(row=>String(row.id)===String(item.id));
        return !!product&&Math.abs(productPrice(product)-item.price)<0.01;
      });
      data=quoteData;
      const sameOffers=JSON.stringify(freshQuote.selectedOffers.map(o=>[o.offerId,o.discount]))===
        JSON.stringify(totals.selectedOffers.map(o=>[o.offerId,o.discount]));
      if(!freshProductPrices||!sameOffers||Math.abs(freshQuote.total-totals.total)>0.005){
        data=freshSite;renderCart();toast('اتغير المخزون أو سعر المنتج أو العرض أثناء تأكيد الطلب؛ راجع السلة وأعد المحاولة.');return;
      }
      const reservation=window.RAF_STOCK_APPROVAL.reserve(order,freshSite.products||[]);
      if(!reservation.ok){toast(reservation.reason);return}
      // Use the same up-to-date commerce snapshot we just validated when
      // consuming a voucher or Gift Card. Do not overwrite a later balance.
      data=freshSite;
      Object.assign(order,reservation.order);
      // Reject number collisions before mutating coupon/gift/points balances.
      const existingOrders=readArray('el3rab-v2-orders');
      if(existingOrders.some(item=>item.number===order.number)){toast('رقم الطلب مستخدم بالفعل؛ حاول إتمام الطلب مرة أخرى.');return}
      let bonusPoints=0;
      if(appliedCodes.voucher&&!totals.selectedOffers.length){
        const voucher=data.commerce.vouchers.find(item=>item.code.toUpperCase()===appliedCodes.voucher);
        if(voucher){if((voucher.usedBy||[]).includes(visitorIdentity())){toast("القسيمة استُخدمت بالفعل بواسطة هذا الحساب أو الجهاز.");return}if(voucher.type==="points")bonusPoints=Number(voucher.value)||0;voucher.remaining=Math.max(0,Number(voucher.remaining||1)-1);voucher.usageCount=(Number(voucher.usageCount)||0)+1;voucher.usedBy=[...(voucher.usedBy||[]),visitorIdentity()];voucher.usageHistory=[...(voucher.usageHistory||[]),{at:new Date().toISOString(),orderNumber:order.number,actorId:visitorIdentity()}]}
      }
      if(appliedCodes.gift){
        const gift=data.commerce.giftCards.find(item=>item.code.toUpperCase()===appliedCodes.gift);
        if(gift&&totals.giftDiscount>0){gift.balance=Math.max(0,Number(gift.balance)-totals.giftDiscount);gift.usageCount=(Number(gift.usageCount)||0)+1;gift.usedBy=Array.from(new Set([...(gift.usedBy||[]),visitorIdentity()]));gift.usageHistory=[...(gift.usageHistory||[]),{at:new Date().toISOString(),orderNumber:order.number,amount:totals.giftDiscount,balanceAfter:gift.balance,actorId:visitorIdentity()}];if(gift.balance===0)gift.remaining=0}
      }
      const purchaseBase=orderItems.filter(item=>item.type!=="استعارة").reduce((sum,item)=>sum+item.price*item.quantity,0),rentalBase=orderItems.filter(item=>item.type==="استعارة").reduce((sum,item)=>sum+item.borrowFee*item.quantity,0);
      const originalGiftBalance=appliedCodes.gift?Number((data.commerce.giftCards||[]).find(g=>g.code.toUpperCase()===appliedCodes.gift)?.balance||0)+Number(totals.giftDiscount||0):0;
      const pointsResult=window.RAF_COMMERCE_POLICY.earnedPointsFor({items:orderItems,totals,settings:data.commerce,giftBalanceBefore:originalGiftBalance,bonusPoints});
      const earned=pointsResult.earnedPoints;order.pointsRule=pointsResult.fullCardSurplusReward?'gift-surplus':'paid-balance';order.pointsPaidEligible=pointsResult.paidEligible;
      order.earnedPoints=earned;order.pointsCredited=false;order.pointsCreditedAt="";
      const balance=readPoints()-totals.points; // preserve negative points from an approved return
      if(account&&Object.keys(addressDetails).length>2){const latest=customerAccounts().find(row=>row.id===account.id)||account;latest.addresses=Array.isArray(latest.addresses)?latest.addresses:[];const normalized=JSON.stringify(addressDetails);if(!latest.addresses.some(row=>JSON.stringify(row)===normalized)){latest.addresses=[addressDetails,...latest.addresses].slice(0,10);saveCustomer(latest)}}
      const orders=existingOrders;
      orders.push(order);
      const nextSite={...freshSite,products:reservation.products,commerce:data.commerce};
      try{
        localStorage.setItem(dataKey,JSON.stringify(nextSite));
        localStorage.setItem('el3rab-v2-orders',JSON.stringify(orders));
      }catch(error){
        // Restore both records if either write fails (quota/full browser storage).
        try{if(beforeCheckoutSite==null)localStorage.removeItem(dataKey);else localStorage.setItem(dataKey,beforeCheckoutSite)}catch(_){}
        try{if(beforeCheckoutOrders==null)localStorage.removeItem('el3rab-v2-orders');else localStorage.setItem('el3rab-v2-orders',beforeCheckoutOrders)}catch(_){}
        throw error;
      }
      data=nextSite;
      // Adjust points only after checkout reservation and both data records are saved.
      savePoints(balance);
      window.RAF_INVENTORY_HISTORY?.record(data.products);
      if(channel){channel.postMessage({type:'orders'});channel.postMessage({type:'site-data'})}
      }
      trackActivity('checkout_complete',order.number,'طلب شراء',order.total);document.dispatchEvent(new CustomEvent('raf:motion-event',{detail:{id:'s17',target:document.getElementById('orderConfirmDialog')}}));
      localStorage.setItem(accountPhoneKey,order.phone);$('#accountPhone').value=order.phone;
      cart=[];appliedCodes={voucher:null,gift:null};$('#pointsUse').value='0';$('#checkoutCode').value='';showAppliedCheckoutCodes();
      localStorage.setItem('el3rab-v2-cart','[]');
      closeCheckoutModal();event.target.reset();setCheckoutFields();renderCart();renderCatalog();renderGenreSections();renderCategoryShortcuts();renderAllBooksShelf();renderInventorySections();renderWeeklyDeal();renderSeriesSection();renderBestsellers();renderAccount();
      const orderLines=order.items.map(item=>'<li>'+esc(item.title)+' × '+item.quantity+' — '+money(item.price*item.quantity)+'</li>').join("");
      const discountTotal=totals.offerDiscount+totals.voucherDiscount+totals.giftDiscount+totals.pointDiscount;
      $("#orderConfirmContent").innerHTML='<div class="raf-order-code-row"><p class="order-confirm-code">'+esc(order.number)+'</p><button class="button button-soft" type="button" data-copy-value="'+esc(order.number)+'" aria-label="Copy order code">Copy</button></div><p>احتفظ بالكود ده علشان تتابع حالة طلبك. '+(proofFile?'الإدارة هتراجع إيصال الدفع.':'')+'</p><ul class="order-confirm-items">'+orderLines+'</ul><dl class="order-price-breakdown"><div><dt>إجمالي المنتجات قبل الخصم</dt><dd>'+money(totals.subtotal)+'</dd></div><div><dt>الخصومات والرصيد المستخدم</dt><dd>− '+money(discountTotal)+'</dd></div>'+(order.appliedOffers?.length?'<div><dt>العرض المطبق</dt><dd>'+order.appliedOffers.map(offer=>esc(offer.name)+' — خصم '+money(offer.discountAmount)).join('، ')+'</dd></div>':'')+(order.voucherCode?'<div><dt>كود القسيمة</dt><dd>'+esc(order.voucherCode)+'</dd></div>':'')+(order.giftCardCode?'<div><dt>كود بطاقة الهدية</dt><dd>'+esc(order.giftCardCode)+'</dd></div>':'')+'<div><dt>مصاريف التوصيل قبل خصم المترو</dt><dd>'+money(totals.baseShipping)+'</dd></div>'+(totals.metroDiscount?'<div><dt>خصم أقرب محطة مترو</dt><dd>− '+money(totals.metroDiscount)+'</dd></div>':'')+'<div><dt>صافي التوصيل ('+esc(order.delivery)+')</dt><dd>'+money(totals.shipping)+'</dd></div><div class="order-price-final"><dt>الإجمالي النهائي بعد الخصم</dt><dd>'+money(totals.total)+'</dd></div></dl><button type="button" class="button button-primary" data-order-confirm-track="'+esc(order.number)+'">Track order</button>';
      $("#orderConfirmDialog").showModal();
      toast("اتسجل طلبك "+order.number+" · نقاط الشراء تظهر بعد تأكيد الإدارة");
      } catch(error){
        console.error('Checkout save error:',error);
        toast('تعذر حفظ الطلب، راجع البيانات وحاول تاني.');
      } finally {
        if(document.getElementById('checkoutMixedDialog')?.open){
          mixedCheckoutState.submitting=false;
          mixedCheckoutState.digitalDone=false;
          mixedCheckoutButtons();
        }
      }
      };
      if(navigator.locks?.request){
        try{await navigator.locks.request('raf-checkout-stock',completeCheckout)}
        catch(error){console.error('Checkout lock failed:',error);toast('تعذر إتمام الطلب؛ جرّب مرة أخرى.');}
      }else await completeCheckout();
    });
    $("#orderConfirmClose").addEventListener("click",()=>$("#orderConfirmDialog").close());
    // Task 60: close confirmation, navigate, and execute a tracking lookup immediately.
    $("#orderConfirmContent").addEventListener("click",event=>{
      const trigger=event.target.closest("[data-order-confirm-track]");if(!trigger)return;
      const code=String(trigger.dataset.orderConfirmTrack||"");
      $("#orderConfirmDialog").close();navigateToPage("trackOrder",{scroll:true});
      $("#trackOrderCode").value=code;$("#trackOrderForm").requestSubmit();
    });
  }
  function setupCustomStickerRequests(){
    const dialog=$('#rafCustomStickerDialog');
    document.addEventListener('click',event=>{if(event.target.closest('[data-open-custom-sticker]')){event.preventDefault();dialog?.showModal();}
      if(event.target.closest('#rafCustomStickerClose')){event.preventDefault();dialog?.close()}});
    dialog?.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
    const form=$("#customStickerOrderForm");if(!form||!window.RAF_CUSTOM_STICKER)return;
    const list=$("#customStickerSizeRows"),summary=$("#customStickerPriceSummary"),feedback=$("#customStickerFeedback"),submit=form.querySelector('[type="submit"]');
    const settings=()=>{try{const stored=JSON.parse(localStorage.getItem("el3rab-v2-site-data")||'null');return stored?.settings?.customStickers||data.settings.customStickers||window.RAF_CUSTOM_STICKER.defaultSettings()}catch(_){return data.settings.customStickers||window.RAF_CUSTOM_STICKER.defaultSettings()}};
    function calculate(){const quantities=Object.fromEntries(Array.from(list.querySelectorAll('[data-sticker-custom-size]')).map(input=>[input.dataset.stickerCustomSize,input.value]));return window.RAF_CUSTOM_STICKER.quote(settings(),quantities,$("#customStickerDesignCount").value)}
    function draw(){
      // Keep quantities already selected when admin updates size prices in another tab.
      const previous=Object.fromEntries(Array.from(list.querySelectorAll('[data-sticker-custom-size]')).map(input=>[input.dataset.stickerCustomSize,input.value]));
      const selectedBefore=list.querySelector('#customStickerSizePicker')?.value;
      const config=window.RAF_CUSTOM_STICKER.normalizeSettings(settings());
      const selected=config.sizes.some(item=>item.id===selectedBefore)?selectedBefore:config.sizes[0]?.id;
      list.innerHTML=config.sizes.length?'<label class="raf-sticker-size-picker-label">اختار مقاس الاستيكر — السعر جنب المقاس<select id="customStickerSizePicker" aria-label="اختيار المقاس">'+config.sizes.map(size=>'<option value="'+esc(size.id)+'" '+(size.id===selected?'selected':'')+'>'+esc(size.label)+' — '+money(size.unitPrice)+' / قطعة</option>').join('')+'</select></label>'+config.sizes.map(size=>'<label class="raf-sticker-size-row" data-sticker-row="'+esc(size.id)+'" '+(size.id===selected?'':'hidden')+'><span>'+esc(size.label)+' — '+money(size.unitPrice)+' للقطعة</span><input type="number" data-sticker-custom-size="'+esc(size.id)+'" min="0" max="10000" step="1" value="'+(Number.isInteger(Number(previous[size.id]))&&Number(previous[size.id])>=0?Math.min(10000,Number(previous[size.id])):0)+'" aria-label="عدد قطع '+esc(size.label)+'"></label>').join('')+'<div id="customStickerLivePreview" class="raf-sticker-live-preview" aria-label="معاينة حجم الاستيكر"></div>':'<p class="manage-empty">طلبات التصميم متوقفة لحين إضافة مقاسات وأسعارها من لوحة الإدارة.</p>';
      if(submit)submit.disabled=!config.sizes.length;
      update();
    }
    function update(){
      const result=calculate(),config=window.RAF_CUSTOM_STICKER.normalizeSettings(settings()),chosen=config.sizes.find(size=>size.id===list.querySelector('#customStickerSizePicker')?.value)||config.sizes[0];
      const detail=result.rows.map(row=>'<li>'+esc(row.label)+': '+row.quantity+' × '+money(row.unitPrice)+' = '+money(row.quantity*row.unitPrice)+'</li>').join('');
      summary.innerHTML='<strong>تفاصيل الطلب قبل إرساله للإدارة</strong><ul>'+(detail||'<li>لم تختر كميات بعد.</li>')+'</ul><div>تكلفة الاستيكرز: '+money(result.stickerSubtotal)+'</div><div>رسوم '+result.designCount+' تصميم مختلف — كل '+config.designGroupSize+' تصميم بـ'+money(config.designGroupPrice)+': '+money(result.designFee)+'</div><strong>الإجمالي التقديري: '+money(result.total)+'</strong><small>الطلب يُرسل للإدارة للتواصل والتصميم والمراجعة؛ لا يُضاف للسلة ولا يتم الدفع الآن.</small>';
      const preview=list.querySelector('#customStickerLivePreview');
      if(chosen&&preview&&window.RAF_STICKER_PHYSICAL_PREVIEW)window.RAF_STICKER_PHYSICAL_PREVIEW.show(preview,chosen);
    }
    list.addEventListener('change',event=>{if(event.target.id!=='customStickerSizePicker')return;list.querySelectorAll('[data-sticker-row]').forEach(row=>row.hidden=row.dataset.stickerRow!==event.target.value);update()});
    form.addEventListener('input',update);
    form.querySelector('#customStickerArtwork')?.addEventListener('change',event=>window.RAF_STICKER_PHYSICAL_PREVIEW?.showArtwork(list.querySelector('#customStickerLivePreview'),event.target.files?.[0]));
    form.addEventListener('submit',async event=>{event.preventDefault();feedback.textContent='';const quote=calculate(),phone=window.RAF_EG_PHONE.normalize($("#customStickerPhone").value),notes=$("#customStickerNotes").value.trim();
      const check=window.RAF_CUSTOM_STICKER.validateOrder(settings(),quote);
      if(!check.ok){feedback.textContent=check.reason;return}
      if(!window.RAF_EG_PHONE.isValidEgyptNational(phone)){feedback.textContent='اكتب رقم هاتف مصري صحيح من 11 رقمًا.';return}
      const now=new Date().toISOString(),account=currentCustomer(),requests=readArray('el3rab-v2-service-requests');
      const artwork=$('#customStickerArtwork')?.files?.[0];let artworkKey='',artworkName='';
      if(artwork){
        const accepted=['image/png','image/jpeg','image/webp','image/svg+xml','application/pdf'];
        if(!accepted.includes(artwork.type)||artwork.size>12*1024*1024){feedback.textContent='صيغة التصميم غير مدعومة أو حجمه أكبر من 12 ميجابايت.';return}
        if(!window.EL3RAB_MEDIA?.put){feedback.textContent='لا يمكن حفظ ملف التصميم في هذا المتصفح.';return}
        artworkKey='custom-sticker-art-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);
        try{await window.EL3RAB_MEDIA.put(artworkKey,artwork);const proof=await window.EL3RAB_MEDIA.get(artworkKey);if(!proof||proof.size!==artwork.size)throw new Error('media not stored');artworkName=artwork.name}
        catch(_){feedback.textContent='تعذر حفظ الملف المرفوع. تأكد من مساحة التخزين ثم حاول مجددًا.';return}
      }
      const request={id:'custom-sticker-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),serviceKey:'custom-stickers',type:'طلب استيكرز مخصصة',name:account?.displayName||'عميل',customer:account?.displayName||'عميل',accountId:account?.id||'',accountUsername:account?.username||'',phone,phoneCountryCode:'+20',createdAt:now,approvalStatus:'pending',status:'بانتظار مراجعة التصميم/التواصل والدفع',paymentStatus:'لم يتم الدفع',details:{sizes:quote.rows,designCount:quote.designCount,totalPieces:quote.totalPieces,stickerSubtotal:quote.stickerSubtotal,designFee:quote.designFee,total:quote.total,notes,artworkName,artworkSource:artworkKey?'media:'+artworkKey:''}};
      try{requests.push(request);localStorage.setItem('el3rab-v2-service-requests',JSON.stringify(requests));if(!readArray('el3rab-v2-service-requests').some(row=>row.id===request.id))throw Error('request was not persisted');if(channel)channel.postMessage({type:'orders'});feedback.textContent='تم تسجيل طلب التصميم برقم '+request.id+'. الإدارة ستراجع التصميم وتتواصل معك لتأكيد الدفع. لم يتم خصم أي مبلغ.';document.dispatchEvent(new CustomEvent('raf:motion-event',{detail:{id:'s24',target:document.getElementById('customStickerOrderCard')}}));form.reset();draw()}catch(_){feedback.textContent='تعذر حفظ الطلب محليًا؛ راجع مساحة التخزين وحاول مرة أخرى.'}
    });
    window.addEventListener('storage',event=>{if(event.key==='el3rab-v2-site-data')draw()});draw();
  }
  function setupServiceDialogs() {
    const map = {
      borrow:["طلب استعارة", [["name","الاسم","text"],["book","اسم الكتاب","text"],["period","مدة الاستعارة بالأيام","number"],["phone","رقم الهاتف","tel"],["nationalId","رقم البطاقة الشخصية","text"],["guarantorPhone","رقم تليفون الضامن","tel"],["idPhoto","صورة البطاقة","file"],["agreementAccepted","أوافق على إقرار الاستعارة","checkbox"]]],
      return:["طلب إرجاع كتاب", [["name","الاسم","text"],["orderNumber","كود الطلب","text"],["book","اسم الكتاب المراد إرجاعه","text"],["phone","رقم الهاتف","tel"],["reason","سبب الإرجاع","select"],["details","تفاصيل إضافية","textarea"]]],
      trade:["طلب مقايضة", [["offered","الكتاب المعروض","text"],["publisher","دار النشر","text"],["condition","حالة النسخة","text"],["coverType","نوع الغلاف (ورقي أو مقوى)","text"],["pages","عدد الصفحات","number"],["wanted","الكتاب المطلوب","text"],["bookPhoto","صورة الكتاب المعروض","file"],["phone","رقم الهاتف","tel"]]],
      used:["اعرض كتابك المستعمل", [["title","اسم الكتاب","text"],["description","نبذة عن الكتاب","textarea"],["condition","حالة النسخة","text"],["pages","عدد الصفحات","number"],["price","السعر المقترح","number"],["bookPhoto","صورة الكتاب","file"],["phone","رقم الهاتف","tel"]]]
    };
    const fieldMarkup=(service,field)=>{const[name,label,type]=field;if(type==="file")return'<label class="file-field">'+label+'<input name="'+name+'" type="file" accept="image/*" '+(["borrow","trade","used"].includes(service)?"required":"")+'></label>';if(type==="checkbox")return'<label class="rental-agreement"><input name="'+name+'" type="checkbox" required><span>'+esc((data.settings.rental||{}).agreement||label)+'</span></label>';if(type==="select")return'<label>'+label+'<select name="'+name+'" required><option value="">اختار السبب</option><option>الكتاب تالف</option><option>وصلني كتاب مختلف</option><option>الطلب ناقص</option><option>تأخير أو مشكلة في التوصيل</option><option>سبب آخر</option></select></label>';if(type==="textarea")return'<label>'+label+'<textarea name="'+name+'" rows="2" '+(name==="description"?'required':'')+'></textarea></label>';return'<label>'+label+'<input name="'+name+'" type="'+type+'" '+(type==="number"?'min="1" step="1" ':'')+'required></label>'};
    $$("[data-service]").forEach(button => button.addEventListener("click", () => {
      const row = map[button.dataset.service];
      if(button.dataset.service==="borrow"&&overdueBorrowOrders().length){toast("لا يمكن طلب استعارة جديدة حتى إرجاع الاستعارة المتأخرة؛ تقدر تستخدم بقية خدمات المكتبة.");return}
      if(accountRequiredForService(button.dataset.service)&&!currentCustomer()){
        requestCustomerLogin("الاستعارة والمقايضة وبيع الكتب المستعملة تتطلب حسابًا مسجلًا.",button.dataset.service);
        return;
      }
      $("#serviceTitle").textContent = row[0];
      $("#serviceDialog").dataset.service = button.dataset.service;
      $("#serviceFields").innerHTML=row[1].map(field=>fieldMarkup(button.dataset.service,field)).join("");
      $("#serviceDialog").showModal();
    }));
    $("#serviceClose").addEventListener("click", () => $("#serviceDialog").close());
    $("#serviceForm").addEventListener("submit", async event => {
      event.preventDefault();
      const form=event.currentTarget,formData=new FormData(form),details={};
      for(const [key,value] of formData.entries())if(!(value instanceof File))details[key]=String(value);
      const serviceKey=$("#serviceDialog").dataset.service;
      if(serviceKey==="borrow"&&overdueBorrowOrders().length){toast("عندك استعارة متأخرة؛ الاستعارة الجديدة متوقفة لحد ما تسويها.");return}
      if(accountRequiredForService(serviceKey)&&!currentCustomer()){
        $("#serviceDialog").close();
        requestCustomerLogin("سجل الدخول لإرسال طلب الاستعارة أو المقايضة أو بيع المستعمل.",serviceKey);
        return;
      }
      const requests=readArray("el3rab-v2-service-requests");
      const fileFields=Array.from(form.querySelectorAll('input[type="file"]'));
      for(const input of fileFields){const file=input.files&&input.files[0];if(!file)continue;if(file.size>10*1024*1024){toast("حجم الصورة يجب أن يكون أقل من 10 ميجابايت.");return}if(!window.EL3RAB_MEDIA){toast("حفظ الصور غير متاح في هذا المتصفح.");return}try{const mediaKey="service-upload-"+Date.now()+"-"+input.name;await window.EL3RAB_MEDIA.put(mediaKey,file);details[input.name+"Source"]="media:"+mediaKey;details[input.name+"Name"]=file.name}catch(_){toast("تعذر حفظ الصورة؛ جرب صورة أصغر.");return}}
      if(serviceKey==="borrow"&&(!/^\d{14}$/.test(String(details.nationalId||""))||!details.agreementAccepted)){toast("لاستعارة كتاب، أدخل رقم البطاقة كاملًا ووافق على الإقرار.");return}
      if(serviceKey==="trade"){const trade=(data.settings&&data.settings.trade)||{},minimum=Math.max(200,Number(trade.minimumPoints)||200),account=currentCustomer();if(!account){$("#authDialog").showModal();return}if(readPoints()<minimum){toast("تحتاج إلى "+minimum+" نقطة على الأقل لعرض كتاب للمقايضة.");return}details.name=account.displayName;details.phone=account.phone;details.ownerUsername=account.username}
      if(serviceKey==="trade"||serviceKey==="used")details.language=activeCatalogLanguage;
      if(serviceKey==="used"&&currentCustomer()){details.name=currentCustomer().displayName;details.phone=currentCustomer().phone;details.ownerUsername=currentCustomer().username}
      const id="service-"+Date.now(),trackingCode=serviceKey==="return"?"RT-"+Date.now().toString().slice(-6)+Math.random().toString(36).slice(2,5).toUpperCase():"";requests.push({id,serviceKey,type:$("#serviceTitle").textContent,name:details.name||"عميل",customer:details.name||"عميل",phone:details.phone||"",trackingCode,details,createdAt:new Date().toISOString(),status:"جديد",approvalStatus:"pending"});
      localStorage.setItem("el3rab-v2-service-requests",JSON.stringify(requests));
      if(serviceKey==='trade')document.dispatchEvent(new CustomEvent('raf:motion-event',{detail:{id:'s25',target:document.getElementById('tradeBooks')}}));
      $("#serviceDialog").close();form.reset();
      renderTradeListings();renderUsedMarketplace();toast("اتسجل طلب الخدمة في لوحة الإدارة للمراجعة قبل النشر."+(trackingCode?" · كود المتابعة "+trackingCode:""));
    });
  }
  function setupNavigation() {
    $("#bookLanguageTabs").addEventListener("click",event=>{const button=event.target.closest("[data-catalog-language]");if(button)setCatalogLanguage(button.dataset.catalogLanguage)});
    document.addEventListener("click",event=>{const button=event.target.closest("[data-inventory-language]");if(!button)return;const id=button.dataset.inventoryLanguage;localStorage.setItem("el3rab-v2-inventory-language-"+id,button.dataset.language);localStorage.removeItem("el3rab-v2-inventory-category-"+id);renderInventorySections()});
    document.addEventListener('click',event=>{
      const step=event.target.closest('[data-rental-ribbon-step]');
      if(step){rentalRibbonPage+=Number(step.dataset.rentalRibbonStep)||0;renderInventorySections();return}
      const button=event.target.closest('[data-rental-ribbon-category]');if(!button)return;
      const category=button.dataset.rentalRibbonCategory;
      localStorage.setItem('el3rab-v2-inventory-category-borrowBooks',category);
      if((new URLSearchParams(location.search).get('page')||'home')==='home'){
        location.assign('/?page=borrowBooks');return;
      }
      renderInventorySections();
    });
    document.addEventListener("change",event=>{const select=event.target.closest("[data-inventory-category]");if(!select)return;localStorage.setItem("el3rab-v2-inventory-category-"+select.dataset.inventoryCategory,select.value);renderInventorySections()});
    document.addEventListener("change",event=>{const select=event.target.closest("[data-genre-sort]");if(select){localStorage.setItem("el3rab-v2-genre-sort-"+select.dataset.genreSort,select.value);renderGenreSections();return}if(event.target.id==="allBooksSort"){localStorage.setItem("el3rab-v2-all-books-sort",event.target.value);renderAllBooksShelf()}});
    $("#categoryRow").addEventListener("click", event => {
      const button = event.target.closest("[data-category]");
      if (!button) return;
      activeCategory = button.dataset.category;
      activeBookSectionId = button.dataset.bookSectionId || '';
      const url=new URL(location.href);if(activeBookSectionId)url.searchParams.set('section',activeBookSectionId);else url.searchParams.delete("section");if(activeCategory==="الكل")url.searchParams.delete("category");else url.searchParams.set("category",activeCategory);history.replaceState({page:"catalog"},"",url.pathname+url.search);
      renderCategories();
      renderCatalog();
    });
    $("#siteSearch").addEventListener("input", event => {
      searchTerm = event.target.value.trim();
      activeCategory = "الكل";
      activeBookSectionId = "";
      renderCategories();
      renderCatalog();
      if (searchTerm) navigateToPage("catalog",{replace:true,scroll:false,sectionId:"",category:"الكل"});
    });
    $("#authorStrip").addEventListener("click", event => {
      const button = event.target.closest("[data-author]");
      if (!button) return;
      $("#siteSearch").value = button.dataset.author;
      searchTerm = button.dataset.author;
      activeCategory = "الكل";
      activeBookSectionId = "";
      renderCategories();
      renderCatalog();
      navigateToPage("catalog",{sectionId:"",category:"الكل"});
    });
    $("#quoteRefresh").addEventListener("click", () => renderQuote(true));
    $("#menuToggle").addEventListener("click", () => {
      const menu = $("#navPopover");
      menu.hidden = !menu.hidden;
      $("#menuToggle").setAttribute("aria-expanded", String(!menu.hidden));
    });
    const fixedLinks = [
      ["الأكثر مبيعًا", pageHref("bestsellers")], ["حسب مزاجك", pageHref("mood")], ["خدمات المكتبة", pageHref("services")],
      ["تتبع الطلب",pageHref("trackOrder")],["حسابي",pageHref("account")],["رفوف المقايضة",pageHref("tradeBooks")],
      ["كتب للاستعارة",pageHref("borrowBooks")],["كتب PDF",pageHref("pdfBooks")],["الكتاب الصوتي",pageHref("audioBooks")],
      ["Gift Card",pageHref("giftCards")],["Book Mark",pageHref("bookmarks")],["كتب القراء المستعملة",pageHref("usedBooks")],["القهوة",pageHref("coffee")],
      ["كتب دراسية",pageHref("studyBooks")],["استيكرز",pageHref("stickers")],["السلاسل",pageHref("series")],["الصفقة الأسبوعية",pageHref("weekly-deal")],
      ["المؤلفون", pageHref("authors")],["فريق المكتبة",pageHref("team")],["آراء القراء",pageHref("libraryReviews")],["ترشيحات الاستعارة",pageHref("rentalRecommendations")],["ما يطلبه القراء",pageHref("readerRequests")],["نادي القراءة",pageHref("bookClub")],["الأسئلة الشائعة",pageHref("faq")], ["كل الكتب", pageHref("catalog")]
    ];
    const visibleLinks=fixedLinks.filter(item=>data.settings.sectionVisibility[new URL(item[1],location.href).searchParams.get("page")]!==false);
    const extraLinks=(data.settings.customSections||[]).map(item=>[item.title,pageHref(item.id)]);
    $("#navLinks").innerHTML = visibleLinks.concat(extraLinks).map(item => '<a href="' + item[1] + '">' + esc(item[0]) + "</a>").join("");
    $$("#navLinks a").forEach(link => {
      const id=new URL(link.href,location.href).searchParams.get("page");
      if(data.settings.sectionVisibility[id]===false)link.hidden=true;
    });
    $("#navLinks").addEventListener("click", () => { $("#navPopover").hidden = true; });
    $$("a[href^='#']").forEach(link=>{
      const fragment=link.getAttribute("href").slice(1),target=fragment==="home"||fragment==="top"?"intro":fragment;
      if(pageSections().some(section=>section.id===target))link.href=pageHref(target);
    });
    document.addEventListener("click",event=>{
      if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      const link=event.target.closest("a[href]");if(!link||link.target==="_blank"||link.hasAttribute("download"))return;
      // Placeholder links are actions, not invitations to jump to the page top.
      if(link.getAttribute("href")==="#"){event.preventDefault();return;}
      const url=new URL(link.href,location.href);if(url.origin!==location.origin||url.pathname!==location.pathname)return;
      const route=url.searchParams.get("page")||url.hash.slice(1);if(!route)return;
      if(route==="bookDetail"||route==="book") {event.preventDefault();navigateToPage("bookDetail",{bookId:url.searchParams.get("book")});$("#navPopover").hidden=true;return}
      if(route==="account") {event.preventDefault();navigateToPage("account");$("#navPopover").hidden=true;return}
      if(route==="readerProfile") {event.preventDefault();navigateToPage("readerProfile",{username:url.searchParams.get("username")||url.searchParams.get("phone")});$("#navPopover").hidden=true;return}
      if((route==="home"||route==="intro")&&homeRouteActive){event.preventDefault();$("#navPopover").hidden=true;return}
      if(pageSections().some(section=>section.id===(route==="home"?"intro":route))){event.preventDefault();const category=url.searchParams.get("category")||"",sectionId=url.searchParams.get("section")||"";navigateToPage(route,{series:url.searchParams.get("series")||"",category,sectionId,collectionId:url.searchParams.get('collection')||''});if(route==="trackOrder"&&url.searchParams.get("code")){$("#trackOrderCode").value=url.searchParams.get("code");$("#trackOrderForm").requestSubmit()}$("#navPopover").hidden=true}
    });
    window.addEventListener("popstate",()=>navigateToPage(pageIdFromLocation(),{history:false}));
    let scrollTick=false;
    window.addEventListener("scroll",()=>{
      if(!homeRouteActive||scrollTick)return;scrollTick=true;
      requestAnimationFrame(()=>{scrollTick=false;const sections=pageSections(),line=window.innerHeight*.36;let current=sections[0];
        sections.forEach(section=>{if(section.getBoundingClientRect().top<=line)current=section});
        if(current&&current.id!==activePageId){activePageId=current.id;syncReaderRequestMusic(activePageId);updateSectionRail()}
      });
    },{passive:true});
    navigateToPage(pageIdFromLocation(),{replace:true,scroll:false,series:currentSeriesName()});
    document.addEventListener("keydown", event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        $("#siteSearch").focus();
      }
    });
  }
  function mapTimeMode(){const hour=new Date().getHours();return hour<5||hour>=19?"night":hour>=16?"sunset":hour<11?"morning":"noon"}
  function renderSiteMapNodes(){
    const host=$("#siteMapNodes"),stage=$("#siteMapStage");if(!host||!stage)return;
    const mode=mapTimeMode();stage.dataset.time=mode;
    const available=$$("main [data-section]").filter(section=>data.settings.sectionVisibility[section.id]!==false&&data.settings.siteMapVisibility[section.id]!==false),savedOrder=data.settings.siteMapOrder||[],byId=new Map(available.map(section=>[section.id,section])),sections=[...savedOrder.map(id=>byId.get(id)).filter(Boolean),...available.filter(section=>!savedOrder.includes(section.id))];
    host.innerHTML=sections.map((section,index)=>{
      // Keep every shelf's original round logo separate from its animated mascot.
       const id=section.id,name=section.dataset.section||id,description=(data.settings.siteMapDescriptions||{})[id]||section.dataset.description||"افتح هذا القسم من مكتبة العرب.";
      const bookSection=(data.settings.customSections||[]).find(item=>item.id===id&&item.isBookGenre);
      const page=bookSection?'catalog':id,category=bookSection?String(bookSection.category||''):'',href='/?page='+encodeURIComponent(page)+(bookSection?'&category='+encodeURIComponent(category)+'&section='+encodeURIComponent(id):'');
      return '<a class="site-map-shelf" href="'+href+'" data-map-target="'+esc(page)+'" data-map-section="'+(bookSection?esc(id):'')+'" data-map-category="'+esc(category)+'" aria-label="'+esc(name+" — "+description)+'"><span class="shelf-thread" aria-hidden="true"></span><span class="shelf-plank"><b>'+esc(name)+'</b></span><span class="shelf-drop">'+esc(description)+'</span></a>';
    }).join("")||'<p class="map-empty">الأقسام ستظهر هنا بعد إضافتها.</p>';
    $("#siteMapAtmosphere").textContent=mode==="night"?"مشهد ليلي · أمواج وحيتان ونجوم ساقطة عند تشغيل الصوت.":"مشهد نهاري · طيور وموسيقى خفيفة عند تشغيل الصوت.";
  }
  let mapAudioContext=null,mapAmbientNodes=[],mapAmbientTimer=0;
  function stopMapAmbience(){if(mapAmbientTimer)clearInterval(mapAmbientTimer);mapAmbientTimer=0;mapAmbientNodes.forEach(node=>{try{node.stop&&node.stop()}catch(_){}});mapAmbientNodes=[];if(mapAudioContext){mapAudioContext.close().catch(()=>{});mapAudioContext=null}const button=$("#siteMapSoundToggle");if(button){button.setAttribute("aria-pressed","false");button.textContent="♪ أصوات المشهد"}}
  function startMapAmbience(){stopMapAmbience();const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx){toast("الصوت غير مدعوم في هذا المتصفح.");return}try{mapAudioContext=new Ctx();if(mapAudioContext.state==="suspended")mapAudioContext.resume().catch(()=>toast("الصوت متوقف من المتصفح؛ اضغط على زر الصوت مرة ثانية."));const ctx=mapAudioContext,night=mapTimeMode()==="night",master=ctx.createGain();master.gain.value=.10;master.connect(ctx.destination);mapAmbientNodes.push(master);const oscillators=night?[82,110]:[220,277,330];oscillators.forEach((frequency,index)=>{const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type="sine";osc.frequency.value=frequency;gain.gain.value=night?.24:.11;osc.connect(gain);gain.connect(master);osc.start();mapAmbientNodes.push(osc,gain)});if(night){const length=ctx.sampleRate*2,buffer=ctx.createBuffer(1,length,ctx.sampleRate),samples=buffer.getChannelData(0);for(let i=0;i<length;i++)samples[i]=(Math.random()*2-1)*.25;const noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();noise.buffer=buffer;noise.loop=true;filter.type="lowpass";filter.frequency.value=380;gain.gain.value=.16;noise.connect(filter);filter.connect(gain);gain.connect(master);noise.start();mapAmbientNodes.push(noise)}const chirp=()=>{if(night||!mapAudioContext)return;const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type="sine";const now=ctx.currentTime;osc.frequency.setValueAtTime(1700+Math.random()*700,now);osc.frequency.exponentialRampToValueAtTime(2900+Math.random()*600,now+.09);gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(.6,now+.025);gain.gain.exponentialRampToValueAtTime(.001,now+.16);osc.connect(gain);gain.connect(master);osc.start(now);osc.stop(now+.17);mapAmbientNodes.push(osc,gain)};if(!night){chirp();mapAmbientTimer=setInterval(chirp,2600)}else{const whale=()=>{if(!mapAudioContext)return;const osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;osc.type="sine";osc.frequency.setValueAtTime(170,now);osc.frequency.exponentialRampToValueAtTime(72,now+3.8);gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(.5,now+1.2);gain.gain.exponentialRampToValueAtTime(.001,now+4.3);osc.connect(gain);gain.connect(master);osc.start(now);osc.stop(now+4.4);mapAmbientNodes.push(osc,gain)};whale();mapAmbientTimer=setInterval(whale,9000)}$("#siteMapSoundToggle").setAttribute("aria-pressed","true");$("#siteMapSoundToggle").textContent="♪ إيقاف أصوات المشهد"}catch(_){stopMapAmbience();toast("تعذر تشغيل أصوات المشهد.")}}
  function updateFloatingClose(){const close=$("#closeFloatingWindow"),open=$("#siteMapDialog")?.open||$("#magazineViewDialog")?.open||$("#readerGameDialog")?.open||!$("#assistantPanel")?.hidden||!$("#cartDrawer")?.hidden||!$("#musicPanel")?.hidden||!$("#podcastPlayerPanel")?.hidden||!$("#videoFloat")?.hidden||!$("#socialHubMenu")?.hidden;if(close)close.hidden=!open}
  function closeFloatingWindows(){const map=$("#siteMapDialog");if(map&&map.open)map.close();["#magazineViewDialog","#readerGameDialog"].forEach(selector=>{const dialog=$(selector);if(dialog&&dialog.open)dialog.close()});$("#assistantPanel").hidden=true;$("#cartDrawer").hidden=true;$("#musicPanel").hidden=true;$("#podcastPlayerPanel")?.setAttribute("hidden","");$("#videoFloat").hidden=true;$("#socialHubMenu").hidden=true;$("#socialHubToggle").setAttribute("aria-expanded","false");$("#scrim").hidden=true;stopMapAmbience();updateFloatingClose()}
  function filterSiteMapShelves(){
    const input=$("#siteMapSearch"),nodes=$("#siteMapNodes"),result=$("#siteMapSearchResult");
    if(!input||!nodes)return;
    const q=String(input.value||'').trim().toLocaleLowerCase('ar');
    let visible=0,total=0;
    nodes.querySelectorAll('[data-map-target]').forEach(link=>{
      total++;
      const label=(link.textContent+' '+link.getAttribute('aria-label')+' '+(link.dataset.mapCategory||'')).toLocaleLowerCase('ar');
      link.hidden=!!q&&!label.includes(q);
      if(!link.hidden)visible++;
    });
    if(result)result.textContent=q?(visible?'نتائج البحث: '+visible:'لا توجد أقسام مطابقة'):'الأقسام المتاحة: '+total;
  }
  function setupSiteMap(){const dialog=$("#siteMapDialog");$("#siteMapOpen").addEventListener("click",()=>{renderSiteMapNodes();filterSiteMapShelves();dialog.showModal();updateFloatingClose()});$("#siteMapSearch")?.addEventListener("input",filterSiteMapShelves);$("#siteMapClose").addEventListener("click",()=>dialog.close());dialog.addEventListener("close",()=>{stopMapAmbience();updateFloatingClose()});$("#siteMapSoundToggle").addEventListener("click",()=>mapAudioContext?stopMapAmbience():startMapAmbience());$("#siteMapNodes").addEventListener("click",event=>{const link=event.target.closest("[data-map-target]");if(!link)return;event.preventDefault();const page=link.dataset.mapTarget;dialog.close();navigateToPage(page,{scroll:true,category:link.dataset.mapCategory||"",sectionId:link.dataset.mapSection||""})});dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close()});$("#closeFloatingWindow").addEventListener("click",closeFloatingWindows);$("#socialHubClose").addEventListener("click",()=>{$("#socialHubMenu").hidden=true;$("#socialHubToggle").setAttribute("aria-expanded","false");updateFloatingClose()});$("#assistantMascotOpen").addEventListener("click",()=>$("#assistantOpen").click())}
  function updateAssistantMascot(pageId,category){const mascot=$("#assistantMascot");if(!mascot)return;const page=String(pageId||""),cat=String(category||"").toLowerCase();mascot.hidden=page==="home"||page==="intro";const mood=page.includes("horror")||cat.includes("رعب")||cat.includes("horror")?"scared":page.includes("romantic")||cat.includes("رومانسي")||cat.includes("romance")?"romantic":page.includes("fantasy")||cat.includes("فانتازيا")||cat.includes("fantasy")||page==="series"?"wizard":page.includes("study")||page==="pdfBooks"||page==="audioBooks"?"reading":"friendly";mascot.dataset.mood=mood;$("#mascotCaption").textContent=({scared:"رفاوي خايف شوية…",romantic:"كتاب وقلوب!",wizard:"مستعد لسحر الحكايات",reading:"نقرأ سوا؟",friendly:"رفاوي ماسك كتابه"})[mood];$("#mascotEffects").textContent=mood==="romantic"?"♡  ♡":mood==="scared"?"…":mood==="wizard"?"✦ ✧":"";const avatar=$("#mascotAvatar"),fallback=$("#mascotAvatarFallback"),config=(data.settings&&data.settings.readerAssistant)||{};if(config.avatar){fallback.hidden=true;avatar.hidden=false;const source=config.avatar;if(source.startsWith("media:")&&window.EL3RAB_MEDIA)window.EL3RAB_MEDIA.get(source.slice(6)).then(blob=>{if(blob){if(avatar.dataset.objectUrl)URL.revokeObjectURL(avatar.dataset.objectUrl);avatar.dataset.objectUrl=URL.createObjectURL(blob);avatar.src=avatar.dataset.objectUrl}}).catch(()=>{avatar.hidden=true;fallback.hidden=false});else if(/^https:\/\//i.test(source))avatar.src=source;else{avatar.hidden=true;fallback.hidden=false}}else{avatar.hidden=true;fallback.hidden=false}}
  const assistantHistoryPrefix="el3rab-v2-assistant-chat:";
  function assistantIdentity(){const account=currentCustomer();if(account)return"account:"+account.id;let id=localStorage.getItem("el3rab-v2-assistant-guest");if(!id){id="guest:"+(crypto.randomUUID?crypto.randomUUID():Date.now()+"-"+Math.random().toString(36).slice(2));localStorage.setItem("el3rab-v2-assistant-guest",id)}return id}
  function assistantContext(){
    const account=currentCustomer(),orders=account?accountOrdersFor(account.phone).filter(order=>!['ملغي','مرفوض'].includes(order.status)):[],items=cart.map(row=>({row,product:bookById(row.id)})).filter(entry=>entry.product),list=(account&&account.readingList||[]).map(bookById).filter(Boolean),read=(account&&account.readBooks||[]),bought=orders.flatMap(order=>(order.items||[]).map(item=>({...item,order}))),allOrders=readArray("el3rab-v2-orders").filter(order=>!['ملغي','مرفوض'].includes(order.status)),accounts=customerAccounts(),reviews=readArray("el3rab-v2-reviews"),sourceIds=new Set([...list.map(item=>item.id),...bought.map(item=>item.id),...read.map(item=>(data.products||[]).find(product=>product.title.toLowerCase()===String(item.title||"").toLowerCase())?.id).filter(Boolean)]),alsoBought=new Map(),alsoRead=new Map();
    allOrders.forEach(order=>{const ids=(order.items||[]).map(item=>item.id);if(ids.some(id=>sourceIds.has(id)))ids.forEach(id=>{if(!sourceIds.has(id))alsoBought.set(id,(alsoBought.get(id)||0)+1)})});
    accounts.forEach(other=>{if(account&&other.id===account.id)return;const saved=(other.readingList||[]).map(bookById).filter(Boolean),shared=saved.some(book=>sourceIds.has(book.id));if(shared)saved.forEach(book=>{if(!sourceIds.has(book.id))alsoRead.set(book.id,(alsoRead.get(book.id)||0)+1)})});
    return{account,orders,items,list,read,bought,allOrders,accounts,reviews,alsoBought,alsoRead,sourceIds}
  }  function assistantNames(rows){return rows.map(item=>item.title||item.product&&item.product.title).filter(Boolean)}
  function assistantCatalogMatch(query,context){
    const words=String(query||"").toLowerCase().replace(/[\u064B-\u065F\u0670]/g,"").split(/[^\p{L}\p{N}]+/u).filter(word=>word.length>2),readTitles=context.read.map(item=>String(item.title||"").toLowerCase()),preferredTitles=[...context.list,...context.bought.map(item=>bookById(item.id)).filter(Boolean),...context.read.map(item=>(data.products||[]).find(product=>product.title.toLowerCase()===String(item.title||"").toLowerCase())).filter(Boolean)],preferredCategories=new Set(preferredTitles.map(item=>item.category).filter(Boolean)),preferredAuthors=new Set(preferredTitles.map(item=>item.author).filter(Boolean));
    return(data.products||[]).filter(product=>isCatalogBook(product)&&matchesCatalogLanguage(product)&&(!product.stockQuantity||Number(product.stockQuantity)>0)&&!readTitles.some(title=>title===String(product.title||"").toLowerCase())).map(product=>{const haystack=[product.title,product.author,product.category,product.description,product.series].join(" ").toLowerCase(),ratings=context.reviews.filter(review=>review.productId===product.id),ratingAverage=ratings.length?ratings.reduce((sum,item)=>sum+Number(item.rating||0),0)/ratings.length:0,coBought=context.alsoBought.get(product.id)||0,coRead=context.alsoRead.get(product.id)||0;let score=words.reduce((sum,word)=>sum+(haystack.includes(word)?3:0),0);if(preferredCategories.has(product.category))score+=2;if(preferredAuthors.has(product.author))score+=1;if(context.sourceIds.has(product.id))score-=4;score+=coBought*3+coRead*2+(ratingAverage>=4.2?1.5:0)+Math.min(3,Number(product.weeklySales||0)/30);return{product,score,ratings,ratingAverage,coBought,coRead}}).sort((a,b)=>b.score-a.score||Number(b.product.weeklySales||0)-Number(a.product.weeklySales||0)).slice(0,3).map(entry=>entry.product)
  }  function assistantRender(){
    const chat=$("#assistantChat"),context=assistantContext(),key=assistantHistoryPrefix+assistantIdentity(),history=readArray(key),config=(data.settings&&data.settings.readerAssistant)||{},name=String(config.name||"رفاوي");
    $("#assistantTitle").textContent=name;$("#assistantOpen").setAttribute("aria-label","افتح محادثة "+name);$("#assistantOpen").setAttribute("title",name);$("#assistantEyebrow").textContent="مساعدك الشخصي";$("#assistantGreeting").textContent=config.greeting||"أنا "+name+"، مساعدك في المكتبة. اسألني عن كتاب أو طلبك أو محتويات سلتك.";
    const avatar=$("#assistantAvatar"),avatarSrc=String(config.avatar||"");avatar.hidden=!avatarSrc;
    const applyImage=async(image,src)=>{if(!image||!src)return;try{let value=src;if(src.startsWith("media:")&&window.EL3RAB_MEDIA){const blob=await window.EL3RAB_MEDIA.get(src.slice(6));if(!blob)throw new Error("missing media");if(image.dataset.objectUrl)URL.revokeObjectURL(image.dataset.objectUrl);value=URL.createObjectURL(blob);image.dataset.objectUrl=value}else if(!/^https:\/\//i.test(src))throw new Error("invalid image URL");image.src=value;image.hidden=false}catch(_){image.hidden=true}};
    if(avatarSrc)applyImage(avatar,avatarSrc);
    const icon=$("#assistantIconMark"),iconSrc=String(config.icon||"");if(icon){icon.replaceChildren();if(iconSrc){const image=document.createElement("img");image.alt="";image.hidden=true;icon.append(image);applyImage(image,iconSrc)}else icon.textContent="✧"}
    const contextHost=$("#assistantContext");contextHost.innerHTML=(context.account?'<span>حساب '+esc(context.account.displayName||context.account.username)+'</span>':'<span>تصفح كزائر</span>')+'<span>السلة: '+context.items.reduce((sum,item)=>sum+item.row.quantity,0)+' كتاب</span><span>قائمة القراءة: '+context.list.length+'</span><span>طلبات سابقة: '+context.orders.length+'</span>';
    const bubble=item=>'<article class="assistant-message '+(item.role==="user"?"from-user":"from-assistant")+'"><span>'+esc(item.role==="user"?"أنت":name)+'</span><p dir="auto">'+esc(item.text).replace(/\n/g,"<br>")+'</p>'+(Array.isArray(item.books)&&item.books.length?'<div class="assistant-book-picks">'+item.books.map(book=>'<article class="assistant-book-pick"><strong>'+esc(book.title)+'</strong><small>'+esc(book.author||"مؤلف غير محدد")+' · '+esc(book.category||"من المكتبة")+'</small><div><button type="button" data-chat-open="'+esc(book.id)+'">التفاصيل</button><button type="button" data-chat-add="'+esc(book.id)+'">أضفه للسلة · '+money(productPrice(book))+'</button></div></article>').join("")+'</div>':"")+'</article>';
    chat.innerHTML=(history.length?history.map(bubble).join(""):bubble({role:"assistant",text:config.greeting||"أهلًا بيك! عارف رفّك وسلتك وطلباتك الموجودة على هذا الجهاز. تحب أساعدك في إيه؟"}));chat.scrollTop=chat.scrollHeight;return{history,key,context,config}
  }  function assistantCommunityPicks(category,context){
    const counts=new Map();let cohort=0;const accounts=context.accounts.length?context.accounts:[context.account].filter(Boolean);accounts.forEach(account=>{const orders=context.allOrders.filter(order=>order.accountId===account.id||order.accountUsername===account.username||phoneDigits(order.phone)===phoneDigits(account.phone)),owned=orders.flatMap(order=>order.items||[]),saved=(account.readingList||[]).map(bookById).filter(Boolean),read=(account.readBooks||[]).map(entry=>(data.products||[]).find(product=>product.title.toLowerCase()===String(entry.title||"").toLowerCase())).filter(Boolean),matched=[...owned.map(item=>bookById(item.id)).filter(Boolean),...saved,...read].some(book=>book.category===category);if(!matched)return;cohort++;owned.map(item=>bookById(item.id)).filter(Boolean).concat(saved,read).forEach(book=>{if(book.category!==category)counts.set(book.id,(counts.get(book.id)||0)+1)})});const picks=Array.from(counts.entries()).sort((a,b)=>b[1]-a[1]).map(([id])=>bookById(id)).filter(product=>product&&isCatalogBook(product)&&matchesCatalogLanguage(product)).slice(0,3);return{cohort,picks}}
  const assistantMemoryPrefix="el3rab-v2-assistant-memory:";
  function assistantMemory(){const key=assistantMemoryPrefix+assistantIdentity();try{return JSON.parse(localStorage.getItem(key)||"null")||{enabled:false,interests:[]}}catch(_){return{enabled:false,interests:[]}}}
  function assistantSaveMemory(value){try{localStorage.setItem(assistantMemoryPrefix+assistantIdentity(),JSON.stringify(value))}catch(_){toast("مساحة التخزين لا تكفي لحفظ تفضيلات رفاوي.")}}
  function assistantLocalAnswer(query,context,config,prior=[]){
    const raw=String(query||"").trim(),q=raw.toLowerCase().replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه"),word=re=>re.test(q),memory=assistantMemory();
    const answer=(text,books=[])=>({text,books});
    if(word(/^(سلام|مرحبا|اهلا|اهلين|هاي|hello|hi|صباح الخير|مساء الخير)[\s!.؟]*$/))return answer("أهلًا! أنا رفاوي. قولي بتحب تقرأ إيه، أو اسألني عن السلة والاستعارة والطلبات.");
    if(word(/شكرا|متشكر|thanks|thank you|تسلم/))return answer("العفو! تحب أساعدك في كتاب تاني، ولا نراجع طلبك؟");
    if(word(/انت مين|اسمك ايه|who are you|بتعمل ايه|ايه شغلك/))return answer("أنا رفاوي، مساعد مكتبة على الرف المحلي. براجع الكتب والسلة والطلبات الموجودة على جهازك، وبفهم أسئلة شائعة. لسه مش نموذج AI متصل بسيرفر، وممكن أسألك للتوضيح لما سؤالك يكون مبهم.");
    if(word(/امسح (ذاكرت|ذكريات|تفضيلات)|انسى (تفضيلات|اللي حفظته)|forget me|clear memory/)){assistantSaveMemory({enabled:false,interests:[]});return answer("اتمسحت تفضيلات القراءة المحفوظة لرفاوي على الجهاز ده. سجل المحادثة منفصل؛ تقدر تمسحه من زر مسح المحادثة.")}
    if(word(/افتكر اني بحب|احفظ اني بحب|remember i like|بحب اقرا/)&&raw.length>9){if(!memory.enabled)return answer("أقدر أفتكر تفضيلاتك، لكن لازم تفعل «حفظ تفضيلات القراءة» من لوحة رفاوي الأول.");const preference=raw.replace(/^(.*?)(افتكر اني بحب|احفظ اني بحب|remember i like|بحب اقرا)/i,"").trim().slice(0,100);if(preference){memory.interests=Array.from(new Set([...(memory.interests||[]),preference])).slice(-20);assistantSaveMemory(memory)}return answer("سجلت إنك مهتم بـ«"+preference+"». أقدر أستخدم ده في ترشيحاتك على الجهاز ده.")}
    if(word(/(ايه|ما) (اللي )?(فاكره|عارفه) عني|تفضيلاتي|اهتماماتي|my preferences/))return answer(memory.enabled&&memory.interests?.length?"التفضيلات اللي اخترت تحفظها:\n• "+memory.interests.join("\n• "):"مش محفوظ عندي تفضيلات شخصية. تقدر تفعّل الحفظ من لوحة رفاوي.");
    if(word(/توصيل|شحن|shipping|delivery|مترو|metro/)){
      const delivery=data.settings.delivery||{},metro=delivery.metroDiscount??10,min=delivery.metroMinFee??45,free=delivery.freeThreshold??500;
      return answer("التوصيل بيُحسب حسب عدد المنتجات ونظام المكتبة. خصم أقرب محطة مترو " + money(metro)+" لو رسوم التوصيل قبل الخصم على الأقل "+money(min)+" وللقاهرة والجيزة. الشحن المجاني حسب الإعدادات يبدأ من "+money(free)+". راجع الفاتورة قبل تأكيد الطلب.")}
    if(word(/انستا|instapay|محفظه|wallet|الدفع|ادفع|payment|تحويل/))return answer("في الطلبات الورقية تقدر تختار الدفع عند الاستلام أو InstaPay أو المحفظة. أما النسخة الرقمية فالدفع الإلكتروني فقط، والإدارة تراجع صورة التحويل قبل إتاحة المحتوى. بيانات التحويل بتظهر في إتمام الطلب.");
    if(word(/استعاره|استلف|تأمين|غرامه|تأخير|borrow|rental|deposit|late fee/)){const policy=data.settings.rental||{};return answer("الاستعارة ليها رسوم منفصلة عن تأمين الكتاب. التأمين بيرجع بعد خصم أي غرامات مستحقة؛ ولو الغرامة زادت عن التأمين الفرق بيبقى مديونية. مدة الكتاب وسعره موجودان في تفاصيل النسخة. شرائح التأخير الحالية يحددها المالك من الإدارة.")}
    if(word(/مقايضه|بدل كتاب|ابدل|trade|exchange|swap/)){const trade=data.settings.trade||{};return answer("المقايضة بتحتاج حساب مسجل وحد أدنى " +(trade.minimumPoints??200)+" نقطة، وتكلفة العملية بحسب الإعدادات " +(trade.pointsCost??100)+" نقطة. موافقات الأطراف النهائية محتاجة مراجعة الإدارة، والنسخة الحالية محلية.")}
    if(word(/كتاب مستعمل|كتب مستعمله|بيع كتاب|used book|secondhand/))return answer("تقدر تعرض كتابك المستعمل بعد تسجيل الدخول، والإدارة تراجع العرض قبل نشره. لو عايز تتفاوض على السعر، البائع يقدر يوافق على عرض السعر، وبعدها الإدارة تراجع السعر قبل تأكيد الشراء. كل ده محلي على نفس المتصفح.");
    if(word(/نادي كتاب|نادي قراءه|book club|حجز مكان/))return answer("نادي الكتاب بيعرض المواعيد والمقاعد المتاحة. الحجز المحلي موجود، لكن الدفع بالتذكرة والعدد المشترك بين الأجهزة محتاجين استكمال.");
    // Patch 22: account-scoped assistant responses. Never read another client's cards or orders.
    if(word(/نقاطي|رصيد نقاط|my points|points balance/)){
      if(!context.account)return answer("سجّل الدخول بحسابك الأول عشان أقدر أقولك رصيد نقاطك.");
      return answer("رصيد النقاط المسجل لحسابك دلوقتي "+Number(context.account.points||0).toLocaleString("en-US")+" نقطة. النقاط الجديدة بتتحسب بعد اعتماد الإدارة.");
    }
    if(word(/بطاقاتي|بطاقات الهدايا بتاعتي|رصيد بطاقه|رصيد gift|my gift card|my gift cards|gift card balance/)){
      if(!context.account)return answer("سجّل الدخول أولًا لعرض بطاقات الهدايا المرتبطة بحسابك فقط.");
      const account=context.account,phone=String(account.phone||"").replace(/\D/g,"");
      const cards=(data.commerce.giftCards||[]).filter(card=>card.accountId===account.id||card.accountUsername===account.username||phone&&String(card.recipientPhone||"").replace(/\D/g,"")===phone);
      return answer(cards.length?"بطاقات حسابك المسجلة على الجهاز ده:\n• "+cards.map(card=>"كود "+String(card.code||"غير مسجل")+" · الرصيد "+money(card.balance||0)+" · الصلاحية "+String(card.expiry||"غير محددة")).join("\n• "):"مافيش بطاقات هدايا مرتبطة بحسابك في البيانات المحلية حاليًا.");
    }
    if(word(/قسائمي|كوبوناتي|my vouchers|my coupons/)){
      if(!context.account)return answer("سجّل الدخول الأول عشان تشوف القسائم الخاصة بحسابك.");
      const me=context.account,rows=(data.commerce.vouchers||[]).filter(v=>v.accountId===me.id||v.accountUsername===me.username);
      return answer(rows.length?"القسائم المرتبطة بحسابك:\n• "+rows.map(v=>String(v.code||"")+" · متبقي "+Number(v.remaining||0).toLocaleString("en-US")+" استخدام · تنتهي "+String(v.expiry||"غير محدد")).join("\n• "):"مافيش قسائم مرتبطة بحسابك برقم العميل حاليًا؛ مش هعرض لك أكواد تخص أشخاص تانيين.");
    }
    if(word(/اشعاراتي|اشعارات حسابي|تنبيهاتي|my notifications|my inbox/)){
      if(!context.account)return answer("سجّل الدخول الأول عشان تراجع إشعارات طلباتك.");
      const history=context.orders.flatMap(order=>(order.statusHistory||[]).map(item=>({order,item}))).sort((a,b)=>Date.parse(b.item.at||0)-Date.parse(a.item.at||0)).slice(0,5);
      return answer(history.length?"آخر تحديثات طلباتك:\n• "+history.map(x=>String(x.order.number||"")+" · "+String(x.item.to||"تحديث")+" · "+new Date(x.item.at).toLocaleString("ar-EG-u-nu-latn")).join("\n• "):"مفيش تحديثات طلبات مسجلة لحسابك على الجهاز ده.");
    }
    if(word(/رفي|كتبي المشتراه|مكتبتي الشخصيه|my shelf|my books/)){
      if(!context.account)return answer("سجّل الدخول الأول لعرض رفّ مشترياتك.");
      const books=context.bought.filter(item=>!["ملغي","مرفوض"].includes(item.order.status)).slice(-8);
      return answer(books.length?"آخر الكتب المسجلة في رفّك:\n• "+books.map(row=>String(row.title||"كتاب")+" · "+String(row.type||"ورقي")).join("\n• "):"رفّك لسه مافيهوش كتب مشتراة مرتبطة بالحساب.");
    }
    if(word(/بطاقه هديه|gift card|قسيمه|voucher|كوبون|coupon|نقاط|points/))return answer("في صفحة حسابك هتلاقي نقاطك وبطاقات الهدايا. النقاط المكتسبة من المشتريات ما بتضافش إلا لما الإدارة تؤكد الطلب. أكواد القسائم والبطاقات بتدخلها في السلة.");
    if(word(/بي دي اف|pdf|صوتي|audio|ebook|نسخه رقميه/))return answer("النسخ الرقمية مالهاش توصيل. شوف العينة قبل الطلب، وبعد مراجعة الإدارة للدفع النسخة المشتراة بتظهر في حسابك بالصيغة المتاحة. الإرسال الحقيقي بالبريد وواتساب لسه محتاج خادم.");
    if(word(/مين مؤلف|من كتب|author of/)){const matched=(data.products||[]).find(b=>b.title&&q.includes(String(b.title).toLowerCase()));if(matched)return answer("المؤلف المسجل لكتاب «"+matched.title+"» هو "+(matched.author||"غير مذكور")+".")}
    if(word(/بكام|سعر|price|تكلفه/)){const matched=(data.products||[]).filter(b=>b.title&&q.includes(String(b.title).toLowerCase())).slice(0,2);if(matched.length)return answer(matched.map(b=>"«"+b.title+"»: "+money(productPrice(b))).join("\n"),matched)}
    if(word(/ارخص|اقل سعر|رخيص|budget|cheap/)){const matched=(data.products||[]).filter(b=>isCatalogBook(b)&&matchesCatalogLanguage(b)&&productPrice(b)>0).sort((a,b)=>productPrice(a)-productPrice(b)).slice(0,3);return matched.length?answer("دي من أقل الأسعار الموجودة في الكتالوج حاليًا:",matched):answer("مافيش أسعار متاحة للمقارنة حاليًا.")}
    if(word(/متوفر|موجود في المخزون|in stock|availability/)){const matched=(data.products||[]).filter(b=>b.title&&q.includes(String(b.title).toLowerCase()));if(matched.length)return answer(matched.map(b=>"«"+b.title+"»: "+(b.stockQuantity==null?"الكمية غير محددة":Number(b.stockQuantity)>0?"متاح "+Number(b.stockQuantity)+" نسخة":"نفد المخزون")).join("\n"));return answer("اكتب اسم الكتاب كاملًا عشان أراجع الكمية المسجلة في الكتالوج.")}
    if(word(/مش فاهم|وضح|اشرح اكتر|explain|clarify|كمل|وبعدين/)){const last=prior.slice().reverse().find(item=>item.role==="assistant"&&item.text);return answer(last?"طبعًا. آخر حاجة قلتها كانت عن: «"+last.text.slice(0,90)+"…». تقدر تحدد النقطة اللي عايز تفصيلها، وأنا هربطها بقواعد المكتبة الحالية.":"قولي أي جزء تقصده: السلة، الاستعارة، الدفع، المقايضة، ولا كتاب معين؟")}
    if(word(/رشح|اقترح|recommend|عايز كتاب|بحب/)&&memory.enabled&&memory.interests?.length){const suggestion=assistantCatalogMatch((memory.interests||[]).join(" "),context);if(suggestion.length)return answer("باستخدام تفضيلات القراءة اللي اخترت تحفظها، دي ترشيحات محتملة من الكتالوج:",suggestion)}
    return null;
  }
  function assistantReply(query,context,config,prior=[]){
    const local=assistantLocalAnswer(query,context,config,prior);if(local)return local;
    const text=String(query||"").trim(),lower=text.toLowerCase(),style=config.style||"friendly",compact=style==="concise",cartWords=/السلة|العربة|cart|basket/.test(lower),listWords=/قائمة القراءة|أريد قراءته|القائمة|saved|reading list/.test(lower),historyWords=/تاريخ|طلباتي|طلباتى|اشتريت|قرأت|قراءتي|history|orders|purchases/.test(lower),reviewWords=/رأي|تقييم|قالوا|القراء|الناس|review|rating/.test(lower),orderCode=text.match(/ER[-\s]?[A-Z0-9-]{3,}/i)?.[0],orders=context.orders;
    if(cartWords){const lines=context.items.map(entry=>entry.product.title+" × "+entry.row.quantity+" — "+money(productPrice(entry.product)*entry.row.quantity)),total=context.items.reduce((sum,entry)=>sum+productPrice(entry.product)*entry.row.quantity,0);return{text:lines.length?"دي محتويات سلتك دلوقتي:\n• "+lines.join("\n• ")+"\nالإجمالي التقريبي "+money(total)+". تحب أساعدك تقارن كتاب أو تشيل حاجة؟":"السلة فاضية حاليًا. أقدر أرشح لك كتاب حسب اللي قرأته أو حفظته.",books:[]}}
    if(listWords){const names=assistantNames(context.list);return{text:names.length?"قائمة أريد قراءته عندك فيها:\n• "+names.join("\n• "):context.account?"قائمة القراءة لسه فاضية. افتح كتاب واضغط علامة الحفظ، وبعدها أقدر أبني ترشيحاتي عليها.":"قائمة القراءة مرتبطة بحسابك. سجّل الدخول واحفظ الكتب عشان أقدر أراجعها معاك.",books:[]}}
    if(orderCode){const found=orders.find(order=>String(order.number||"").toLowerCase()===orderCode.toLowerCase());if(found)return{text:"طلبك "+found.number+" حالته «"+(found.status||"جديد")+"»، واتسجل في "+new Date(found.createdAt||Date.now()).toLocaleDateString("ar-EG-u-nu-latn")+". تقدر تفتح صفحة تتبع الطلب للتفاصيل.",books:[]}}
    if(historyWords){if(!context.account)return{text:"أقدر أراجع التاريخ لما تكون مسجل الدخول بالحساب اللي عمل الطلبات. حاليًا أقدر أشوف السلة وأرشح من الكتب المتاحة.",books:[]};const lines=[...orders.slice(-5).reverse().map(order=>order.number+" · "+(order.status||"جديد")+" · "+(order.items||[]).map(item=>item.title).slice(0,3).join("،")),...context.read.slice(-5).reverse().map(item=>"قرأت «"+item.title+"»")];return{text:lines.length?"ده ملخص آخر نشاط محفوظ لحسابك:\n• "+lines.join("\n• "):"لسه مفيش مشتريات أو كتب قراءة مسجلة في الحساب. أقدر أبدأ من قائمتك أو السلة.",books:[]}}
    const categoryAliases=[["Romance",/romance|رومانسي/],["Fantasy",/fantasy|فانتازيا/],["Mystery",/mystery|غموض/],["Crime",/crime|جريمة/],["Horror",/horror|رعب/],["Satire",/satire|ساخر/]],categoryMatch=categoryAliases.find(([,pattern])=>pattern.test(lower));
    if(reviewWords){const product=(data.products||[]).find(item=>isCatalogBook(item)&&lower.includes(String(item.title||"").toLowerCase())),reviews=context.reviews.filter(item=>item.productId===(product&&product.id)||!product&&categoryMatch&&bookById(item.productId)?.category===categoryMatch[0]),avg=reviews.length?reviews.reduce((sum,item)=>sum+Number(item.rating||0),0)/reviews.length:0,comments=reviews.map(item=>String(item.text||"").trim()).filter(Boolean).slice(-2);if(reviews.length)return{text:(product?"آراء القراء عن «"+product.title+"»":"آراء قراء "+categoryMatch[0])+": "+avg.toFixed(1)+" من 5 من "+reviews.length+" تقييم."+(comments.length?"\n• "+comments.join("\n• "):""),books:[]};return{text:"لسه مفيش تقييمات كفاية محفوظة هنا عشان أنقل رأي القراء بدقة. لو اتسجلت تقييمات على الكتب، هستخدم متوسطها وتعليقاتها في الترشيحات.",books:[]}}
    if(categoryMatch&&/الناس|القراء|اشتر|قرأت|قرا|readers|bought|purchase/.test(lower)){const aggregate=assistantCommunityPicks(categoryMatch[0],context);return{text:aggregate.picks.length?"بناءً على "+aggregate.cohort+" حساب/طلب محفوظ في نسخة الموقع، القراء اللي اختاروا "+categoryMatch[0]+" رجعوا كمان للعناوين دي:":"مافيش دلوقتي بيانات مشتركة كفاية عن قراء "+categoryMatch[0]+" عشان أقول إن الناس اشترتها فعلًا. هتظهر التوصية لما تتجمع طلبات وقوائم قراءة.",books:aggregate.picks}}
    const mayRecommend=/رشح|اقترح|مناسب|كتاب|شبه|زي |مشابه|أحب|بحب|عايز|عاوزه|أريد|recommend|book/.test(lower),queryForBooks=text.replace(/رشح|اقترح|مناسب|كتاب|لي|من فضلك|عايز|عاوزه|أريد|please/gi," ").trim(),relatedToCart=/السلة|العربة|اللي عندي|الاختيارات|cart/.test(lower)?context.items.map(entry=>entry.product.category+" "+entry.product.title).join(" "):"",interestCategory=categoryMatch&&categoryMatch[0]||context.list[0]?.category||context.bought[0]?.category||"",community=interestCategory?assistantCommunityPicks(interestCategory,context):{cohort:0,picks:[]};let books=assistantCatalogMatch([queryForBooks,relatedToCart].filter(Boolean).join(" "),context);if(community.picks.length)books=[...community.picks,...books.filter(item=>!community.picks.some(pick=>pick.id===item.id))].slice(0,3);
    if(mayRecommend||books.length){if(!books.length)return{text:"مش لاقي عنوان مطابق في الكتب المتاحة حاليًا. جرّب تقول لي نوع الكتاب أو اسم مؤلف بتحبه.",books:[]};const communityText=community.cohort&&community.picks.length?" وراجعت كمان اختيارات قراء شاركوك الاهتمام.":"",lead=style==="detailed"?"راجعت الكتب اللي قرأتها والمشتريات وقائمة القراءة والسلة، واخترت الأقرب لاهتمامك"+communityText+":":compact?"أقرب ترشيحاتك من رفوف المكتبة:":"بصيت على رفّك والسلة والكتب اللي حفظتها"+communityText+"، ودي ترشيحات قريبة من اهتماماتك:";return{text:lead,books}}
    const boughtCount=context.bought.length,readCount=context.read.length,cartCount=context.items.reduce((sum,item)=>sum+item.row.quantity,0);return{text:"أقدر أراجع سلتك، قائمة القراءة، طلباتك والكتب اللي سجلت إنك قرأتها. عرفت من حسابك "+boughtCount+" نسخة في طلبات سابقة، و"+readCount+" كتاب قراءة، وفي السلة "+cartCount+" كتاب. وبستخدم تقييمات القراء والاختيارات المتكررة لتحسين ترتيب ترشيحاتي على هذا المتصفح. جرّب تسألني: «رشح لي حاجة شبه اللي في السلة» أو «لخص تاريخ قراءتي».",books:[]}
  }  function setupAssistantChat(){
    const form=$("#assistantForm"),chat=$("#assistantChat"),input=$("#assistantInput");if(!form||!chat)return;assistantRender();const panel=$("#assistantPanel"),controls=document.createElement("div");controls.className="assistant-memory-controls";controls.innerHTML='<label><input type="checkbox" id="assistantMemoryConsent"> حفظ تفضيلات القراءة فقط (اختياري)</label><button type="button" id="assistantClearHistory">مسح سجل المحادثة</button><small>رفاوي يعمل بقواعد محلية؛ لا يرسل بيانات إلى نموذج AI خارجي. تغيير الحساب يغير الذاكرة المحفوظة.</small>';form.before(controls);$("#assistantMemoryConsent").checked=Boolean(assistantMemory().enabled);$("#assistantMemoryConsent").addEventListener("change",event=>{const memory=assistantMemory();memory.enabled=event.target.checked;if(!memory.enabled)memory.interests=[];assistantSaveMemory(memory);toast(memory.enabled?"اتفعّل حفظ تفضيلات القراءة بموافقتك.":"اتوقف الحفظ واتمسحت التفضيلات.")});$("#assistantClearHistory").addEventListener("click",()=>{if(!confirm("مسح المحادثة الحالية المحفوظة على الجهاز؟"))return;localStorage.removeItem(assistantHistoryPrefix+assistantIdentity());assistantRender();toast("اتمسح سجل المحادثة.")});
    $("#assistantOpen").addEventListener("click",()=>{const panel=$("#assistantPanel");panel.hidden=false;$("#socialHubMenu").hidden=true;$("#socialHubToggle").setAttribute("aria-expanded","false");assistantRender();input.focus();updateFloatingClose()});
    $("#assistantClose").addEventListener("click",()=>{$("#assistantPanel").hidden=true;updateFloatingClose()});
    const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition,mic=$("#assistantMic");if(SpeechRecognition&&mic){mic.addEventListener("click",()=>{const recognition=new SpeechRecognition();recognition.lang=document.documentElement.lang==="en"?"en-US":"ar-EG-u-nu-latn";recognition.interimResults=false;recognition.maxAlternatives=1;recognition.onresult=event=>{input.value=(input.value?input.value+" ":"")+event.results[0][0].transcript;input.focus()};recognition.onerror=()=>toast("تعذر التقاط الصوت؛ اكتب رسالتك لرفاوي.");try{recognition.start()}catch(_){toast("الميكروفون قيد الاستخدام.")}})}else if(mic){mic.disabled=true;mic.title="الإملاء الصوتي غير مدعوم في هذا المتصفح"}
    document.addEventListener("click",event=>{const prompt=event.target.closest("[data-assistant-prompt]");if(prompt){input.value=prompt.dataset.assistantPrompt;form.requestSubmit();return}const add=event.target.closest("[data-chat-add]");if(add){addToCart(add.dataset.chatAdd);assistantRender();return}const open=event.target.closest("[data-chat-open]");if(open)navigateToPage("bookDetail",{bookId:open.dataset.chatOpen})});
    form.addEventListener("submit",event=>{event.preventDefault();const query=input.value.trim();if(!query)return;const state=assistantRender(),context=assistantContext(),identity=state.key.slice(assistantHistoryPrefix.length),history=state.history;history.push({role:"user",text:query,at:new Date().toISOString()});const answer=assistantReply(query,context,state.config,history.slice(0,-1));history.push({role:"assistant",text:answer.text,books:answer.books,at:new Date().toISOString()});localStorage.setItem(state.key,JSON.stringify(history.slice(-80)));input.value="";assistantRender();const mascot=$("#assistantMascot");if(answer.books&&answer.books.length){mascot.dataset.reaction="happy";setTimeout(()=>mascot.removeAttribute("data-reaction"),2200)}trackActivity("assistant_chat",identity,query,1)});
    window.addEventListener("storage",event=>{if(event.key===dataKey||event.key==="el3rab-v2-cart"||event.key===customerSessionKey)assistantRender()})
  }
  function setupSocialAndAssistant() {
    $("#socialHubToggle").addEventListener("click",()=>{
      const menu=$("#socialHubMenu"),open=menu.hidden;menu.hidden=!open;$("#socialHubToggle").setAttribute("aria-expanded",String(open));
      $("#socialHubToggle").textContent=open?"×":"✦";updateFloatingClose();
    });
    setupAssistantChat();
    $("#socialHubMenu").addEventListener("click",event=>{const quick=event.target.closest("[data-quick-action]");if(!quick)return;event.preventDefault();$("#socialHubMenu").hidden=true;$("#socialHubToggle").setAttribute("aria-expanded","false");$("#socialHubToggle").textContent="✦";if(quick.dataset.quickAction==="cart")$("#cartOpen").click();else if(quick.dataset.quickAction==="account")navigateToPage("account",{scroll:true});updateFloatingClose()});
    $$(".social-menu-item[data-social]").forEach(button => {
      button.addEventListener("click", () => {
        $("#socialHubMenu").hidden=true;$("#socialHubToggle").setAttribute("aria-expanded","false");
        $("#socialHubToggle").textContent="✦";updateFloatingClose();
        const social=(data.settings&&data.settings.social)||{};
        let url=button.dataset.social==="whatsapp"&&social.whatsapp?"https://wa.me/"+social.whatsapp.replace(/\D/g,""):social[button.dataset.social];
        if(!url){toast("بيانات التواصل تضاف من الإدارة.");return}
        if(!/^https?:\/\//i.test(url))url="https://"+url;
        window.open(url,"_blank","noopener,noreferrer");
      });
    });
    setupSiteMap();
  }
  function setupThemeDialog() {
    $("#themeOpen").addEventListener("click", () => $("#themeDialog").showModal());
    $("#footerTheme").addEventListener("click", () => $("#themeDialog").showModal());
  }
  const libraryReviewsKey="el3rab-v2-library-reviews";
  function renderCommunitySections(){
    const reviews=readArray(libraryReviewsKey),reviewHost=$("#libraryReviewList"),recommendations=readArray("el3rab-v2-service-requests").filter(item=>item.serviceKey==="rental-recommendation"),recommendationHost=$("#rentalRecommendationList"),requests=readArray("el3rab-v2-service-requests").filter(item=>item.serviceKey==="reader-book-request"),requestHost=$("#readerRequestList");
    if(reviewHost)reviewHost.innerHTML=reviews.length?reviews.slice().reverse().slice(0,8).map(review=>'<article class="community-card"><strong>'+esc(review.name)+'</strong><span class="community-stars">'+"★".repeat(Number(review.rating)||0)+'</span><p>'+esc(review.text)+'</p></article>').join(""):'<p class="manage-empty">آراء القراء هتظهر هنا بعد ما يشاركونا تجربتهم.</p>';
    if(recommendationHost)recommendationHost.innerHTML=recommendations.length?recommendations.slice().reverse().slice(0,8).map(item=>'<article class="community-card"><strong>'+esc(item.details.title||"كتاب مرشّح")+'</strong><small>'+esc(item.details.author||"مؤلف غير محدد")+' · رشّحه '+esc(item.customer||"قارئ")+'</small><p>'+esc(item.details.reason||"ترشيح للاستعارة")+'</p></article>').join(""):'<p class="manage-empty">كن أول من يرشح كتابًا للاستعارة.</p>';
    if(requestHost)requestHost.innerHTML=requests.length?requests.slice().reverse().slice(0,8).map(item=>'<article class="community-card reader-request-card"><span class="request-sticker">🎙️ طلب قارئ</span><strong>'+esc(item.details.title||"كتاب")+'</strong><small>'+esc(item.details.author||"")+' · السعر المتوقع '+money(item.details.expectedPrice)+'</small><p>الحالة: '+esc(item.status||"قيد المراجعة")+'</p></article>').join(""):'<p class="manage-empty">طلبات الكتب الجديدة هتظهر هنا.</p>';
    renderBookClub();
  }
  function renderBookClub(){
    const config=(data.settings&&data.settings.bookClub)||{},title=$("#monthlyBookTitle"),author=$("#monthlyBookAuthor"),date=$("#monthlyBookDate"),slot=$("#bookClubSlot"),status=$("#clubSeatStatus");if(!title||!slot)return;
    title.textContent=config.title||"يوتوبيا";author.textContent=config.author||"أحمد خالد توفيق";date.textContent=config.date?"موعد اللقاء: "+new Date(config.date+"T12:00:00").toLocaleDateString("ar-EG-u-nu-latn"):"موعد اللقاء يحدده فريق المكتبة.";
    const slots=Array.isArray(config.slots)?config.slots:[],selected=slot.value;slot.innerHTML=slots.map(value=>'<option>'+esc(value)+'</option>').join("")||'<option value="">المواعيد ستعلن قريبًا</option>';if(slots.includes(selected))slot.value=selected;
    const reservations=readArray("el3rab-v2-service-requests").filter(item=>item.serviceKey==="bookclub-reservation"&&item.status!=="ملغي"),capacity=Math.max(1,Number(config.capacity)||20);
    const seats=reservations.reduce((sum,item)=>sum+(item.details&&item.details.slot===slot.value?Number(item.details.seats)||1:0),0);const remaining=Math.max(0,capacity-seats);status.textContent="المقاعد المتاحة في هذا الموعد: "+remaining+" من "+capacity;
    const price=Math.max(0,Number(config.ticketPrice)||0),reservationForm=$("#bookClubReservationForm"),qty=Math.max(1,Math.min(8,Number(reservationForm?.elements?.seats?.value)||1)),fee=$("#bookClubTicketPriceSummary"),proofWrap=$("#bookClubPaymentProofWrap");
    const transfer=data.settings?.payments||{};
    if(fee)fee.textContent=price?"سعر المقعد: "+money(price)+" · إجمالي "+qty.toLocaleString('en-US')+" مقعد: "+money(price*qty)+". حوّل إلى "+(transfer.instapay||transfer.wallet||"حساب التحويل الذي تحدده الإدارة")+" وارفع الإيصال.":"الدخول مجاني · رقم تذكرة مستقل لكل حجز.";
    if(proofWrap){proofWrap.hidden=price<=0;const input=proofWrap.querySelector('input[type=file]');if(input){input.required=price>0;input.disabled=price<=0}}
    const ticketImage=$("#bookClubTicketImage"),ticketSource=String(config.ticketImageSource||"");
    if(ticketImage&&ticketImage.dataset.source!==ticketSource){ticketImage.dataset.source=ticketSource;if(ticketImage.dataset.objectUrl){URL.revokeObjectURL(ticketImage.dataset.objectUrl);delete ticketImage.dataset.objectUrl}ticketImage.hidden=!ticketSource;
      if(ticketSource.startsWith("media:")&&window.EL3RAB_MEDIA){window.EL3RAB_MEDIA.get(ticketSource.slice(6)).then(blob=>{if(!blob||ticketImage.dataset.source!==ticketSource){ticketImage.hidden=true;return}const url=URL.createObjectURL(blob);ticketImage.dataset.objectUrl=url;ticketImage.src=url;ticketImage.hidden=false}).catch(()=>{ticketImage.hidden=true})}
      else if(/^https:\/\//.test(ticketSource)||ticketSource.startsWith('/'))ticketImage.src=ticketSource;else ticketImage.hidden=true;
    }
    const submit=$("#bookClubReservationForm button[type=submit]")||$("#bookClubReservationForm button:not([type])");if(submit){const unavailable=remaining===0||qty>remaining;submit.disabled=unavailable;submit.classList.toggle("sold-out",unavailable);submit.title=remaining===0?"الموعد كامل العدد":qty>remaining?"عدد المقاعد المطلوب أكبر من المتاح":""}
  }
  function setupCommunitySections(){
    $("#customBookmarkForm").addEventListener("submit",async event=>{event.preventDefault();const fields=new FormData(event.target),name=String(fields.get("name")||"").trim(),phone=String(fields.get("phone")||"").trim(),file=fields.get("image"),id="custom-bookmark-"+Date.now(),details={design:String(fields.get("design")||"").trim(),size:String(fields.get("size")||"متوسط"),quantity:Math.max(1,Number(fields.get("quantity"))||1),imageName:file&&file.name||""};if(file&&file.size){if(file.size>6*1024*1024){toast("الصورة كبيرة؛ اختار صورة أقل من 6 ميجابايت.");return}if(!window.EL3RAB_MEDIA){toast("حفظ الصور غير متاح في هذا المتصفح.");return}try{const key="custom-bookmark-image-"+id;await window.EL3RAB_MEDIA.put(key,file);const saved=await window.EL3RAB_MEDIA.get(key);if(!saved||saved.size!==file.size)throw new Error('media not persisted');details.imageSource="media:"+key}catch(_){toast("تعذر حفظ صورة التصميم.");return}}const requests=readArray("el3rab-v2-service-requests");const account=currentCustomer();requests.push({id,serviceKey:"custom-bookmark",type:"طلب فاصل مخصص",customer:name,name,phone,accountId:account?.id||'',accountUsername:account?.username||'',details,createdAt:new Date().toISOString(),status:"جديد"});try{localStorage.setItem("el3rab-v2-service-requests",JSON.stringify(requests));if(!readArray("el3rab-v2-service-requests").some(row=>row.id===id))throw new Error('request not persisted')}catch(_){toast("تعذر حفظ طلب الفاصل في هذا المتصفح؛ جرّب مساحة تخزين متاحة.");return}event.target.reset();toast("وصل طلب التصميم للإدارة للمراجعة والتسعير.")});
    $("#libraryReviewForm").addEventListener("submit",event=>{event.preventDefault();const fields=new FormData(event.target),items=readArray(libraryReviewsKey);items.push({id:"library-review-"+Date.now(),name:String(fields.get("name")||"قارئ").trim(),phone:String(fields.get("phone")||"").trim(),rating:Number(fields.get("rating"))||5,text:String(fields.get("text")||"").trim(),createdAt:new Date().toISOString()});localStorage.setItem(libraryReviewsKey,JSON.stringify(items));event.target.reset();renderCommunitySections();toast("شكرًا على تقييمك للمكتبة.")});
    $("#rentalRecommendationForm").addEventListener("submit",event=>{event.preventDefault();const fields=new FormData(event.target),items=readArray("el3rab-v2-service-requests");items.push({id:"rental-recommendation-"+Date.now(),serviceKey:"rental-recommendation",type:"ترشيح كتاب للاستعارة",customer:String(fields.get("name")||"قارئ").trim(),phone:String(fields.get("phone")||"").trim(),details:{title:String(fields.get("title")||"").trim(),author:String(fields.get("author")||"").trim(),reason:String(fields.get("reason")||"").trim()},createdAt:new Date().toISOString(),status:"جديد"});localStorage.setItem("el3rab-v2-service-requests",JSON.stringify(items));event.target.reset();renderCommunitySections();toast("وصل ترشيح الكتاب للإدارة.")});
    $("#readerRequestForm").addEventListener("submit",async event=>{event.preventDefault();const fields=new FormData(event.target),items=readArray("el3rab-v2-service-requests");let photo="";try{photo=await window.RAF_P111_REQUEST_IMAGE?.(event.target)||""}catch(error){toast(String(error.message||"تعذر تحميل صورة الغلاف"));return}items.push({id:"reader-book-request-"+Date.now(),serviceKey:"reader-book-request",type:"ما يطلبه القراء",customer:String(fields.get("name")||"قارئ").trim(),phone:String(fields.get("phone")||"").trim(),details:{title:String(fields.get("title")||"").trim(),author:String(fields.get("author")||"").trim(),expectedPrice:Number(fields.get("expectedPrice"))||0,...(photo?{coverImage:photo}:{})},createdAt:new Date().toISOString(),status:"جديد"});try{localStorage.setItem("el3rab-v2-service-requests",JSON.stringify(items))}catch{toast("مساحة التخزين المحلية لا تكفي للصورة؛ جرّب صورة أصغر.");return}event.target.reset();renderCommunitySections();toast("اتسجل طلب الكتاب والسعر المتوقع.")});
    $("#bookClubSlot").addEventListener("change",renderBookClub);$("#bookClubReservationForm")?.elements?.seats?.addEventListener("input",renderBookClub);
    window.addEventListener("storage",event=>{if(["el3rab-v2-service-requests",dataKey].includes(event.key))renderBookClub()});
    $("#bookClubReservationForm").addEventListener("submit",async event=>{event.preventDefault();const fields=new FormData(event.target),slot=String(fields.get("slot")||""),seats=Math.max(1,Math.min(8,Number(fields.get("seats"))||1)),items=readArray("el3rab-v2-service-requests"),config=data.settings.bookClub||{},reserved=items.filter(item=>item.serviceKey==="bookclub-reservation"&&item.status!=="ملغي"&&item.details&&item.details.slot===slot).reduce((sum,item)=>sum+(Number(item.details.seats)||1),0),capacity=Math.max(1,Number(config.capacity)||20);if(!slot||reserved+seats>capacity){toast("المقاعد المتاحة في الموعد ده مش كفاية.");return}
      const ticketPrice=Math.max(0,Number(config.ticketPrice)||0),ticketNumber="BC-"+Date.now().toString().slice(-8)+Math.random().toString(36).slice(2,5).toUpperCase(),paymentProof=fields.get("paymentProof"),details={book:config.title||"يوتوبيا",displayName:String(fields.get("displayName")||"").trim(),secondGuest:String(fields.get("secondGuest")||"").trim(),slot,seats,ticketNumber,ticketPrice,totalPrice:Math.round(ticketPrice*seats*100)/100};
      if(ticketPrice>0){const payments=data.settings?.payments||{};if(!payments.instapay&&!payments.wallet){toast("بيانات تحويل قيمة التذكرة لسه مش موجودة في الإدارة.");return}
        if(!(paymentProof instanceof File)||!/^image\/(png|jpeg|webp)$/i.test(paymentProof.type)||paymentProof.size>8*1024*1024||!paymentProof.size){toast("ارفع إيصال تحويل صالحًا بصيغة PNG/JPG/WEBP وحجم أقل من 8 ميجابايت.");return}
        try{const key="bookclub-proof-"+ticketNumber;await window.EL3RAB_MEDIA.put(key,paymentProof);const stored=await window.EL3RAB_MEDIA.get(key);if(!stored||stored.size!==paymentProof.size)throw Error('not saved');details.paymentProofSource="media:"+key;details.paymentProofName=paymentProof.name}catch(_){toast("تعذر حفظ إيصال التحويل في المتصفح.");return}
      }
      const account=currentCustomer();items.push({id:"bookclub-"+Date.now(),serviceKey:"bookclub-reservation",type:"تذكرة نادي القراءة",customer:String(fields.get("displayName")||"قارئ").trim(),phone:String(fields.get("phone")||"").trim(),accountId:account?.id||"",details,createdAt:new Date().toISOString(),status:ticketPrice>0?"بانتظار مراجعة الدفع":"جديد",paymentStatus:ticketPrice>0?"إيصال تحت المراجعة":"بدون رسوم"});
      try{localStorage.setItem("el3rab-v2-service-requests",JSON.stringify(items))}catch(_){toast("تعذر حفظ الحجز؛ اتأكد إن مساحة المتصفح متاحة.");return}
      event.target.reset();renderBookClub();toast("اتسجل طلب التذكرة برقم "+ticketNumber+(ticketPrice>0?" · بانتظار مراجعة الإيصال":""))});
  }
  function syncReaderRequestMusic(pageId){
    if(pageId==="readerRequests"&&!readerRequestTrackActive){readerRequestTrackActive=true;const track=tracks.find(item=>item.id===(data.settings||{}).readerRequestTrackId);if(track)playTrack(track);return}
    if(pageId!=="readerRequests"&&readerRequestTrackActive){readerRequestTrackActive=false;$("#musicMedia").replaceChildren();$("#videoMedia").replaceChildren();$("#musicPanel").hidden=true;$("#videoFloat").hidden=true}
  }
  function setupViewMode(){
    const key="el3rab-v2-view-mode",toggle=$("#viewModeToggle");localStorage.setItem(key,"user");toggle.checked=false;
    toggle.addEventListener("change",()=>{localStorage.setItem(key,toggle.checked?"owner":"user");if(toggle.checked)location.href="admin.html"});
    $$(".admin-entry").forEach(link=>link.addEventListener("click",()=>localStorage.setItem(key,"owner")));
    $("#brandOrbitCart").addEventListener("click",()=>$("#cartOpen").click());
    $("#brandOrbitManagement").addEventListener("click",()=>localStorage.setItem(key,"owner"));
  }
  function setupDraggableFloatingControls(){
    let saved={};try{saved=JSON.parse(localStorage.getItem("el3rab-v2-floating-positions")||"{}")||{}}catch(_){saved={}}
    const mounted=[],persist=()=>localStorage.setItem("el3rab-v2-floating-positions",JSON.stringify(saved));
    const clampControl=(id,element,save=false)=>{const rect=element.getBoundingClientRect(),autoLift=Number(element.dataset.rafFloatingLift)||0,left=Math.max(6,Math.min(innerWidth-rect.width-6,rect.left)),top=Math.max(6,Math.min(innerHeight-rect.height-6,rect.top+autoLift));element.style.left=left+"px";element.style.top=top+"px";element.style.right="auto";element.style.bottom="auto";element.dataset.floatingEdge=left+rect.width/2>innerWidth/2?"right":"left";if(save){saved[id]={left:Math.round(left),top:Math.round(top),viewportWidth:innerWidth,viewportHeight:innerHeight};persist()}};
    [["music",".music-dock","#musicToggle"],["podcast","#podcastDock","#podcastToggle"],["contact",".social-hub","#socialHubToggle"],["navigation",".scroll-rail",".rail-label"]].forEach(([id,selector,handleSelector])=>{const element=$(selector),handle=$(handleSelector);if(!element||!handle)return;mounted.push([id,element]);if(saved[id]){const position=saved[id],left=Number(position.left)||0,top=Number(position.top)||0,oldW=Number(position.viewportWidth)||innerWidth,oldH=Number(position.viewportHeight)||innerHeight;element.style.left=Math.round(left*innerWidth/oldW)+"px";element.style.top=Math.round(top*innerHeight/oldH)+"px";element.style.right="auto";element.style.bottom="auto";requestAnimationFrame(()=>{if(!element.hidden)clampControl(id,element,false)})}/* When the visitor has NOT dragged a control, leave the CSS default untouched. */let active=null,moved=false;handle.addEventListener("pointerdown",event=>{if(event.button!==0)return;const rect=element.getBoundingClientRect();active={x:event.clientX-rect.left,y:event.clientY-rect.top-(Number(element.dataset.rafFloatingLift)||0)};moved=false;handle.setPointerCapture(event.pointerId)});handle.addEventListener("pointermove",event=>{if(!active)return;const left=Math.max(6,Math.min(innerWidth-element.offsetWidth-6,event.clientX-active.x)),top=Math.max(6,Math.min(innerHeight-element.offsetHeight-6,event.clientY-active.y));if(Math.abs(left-element.getBoundingClientRect().left)>3||Math.abs(top-element.getBoundingClientRect().top)>3)moved=true;if(!moved)return;element.style.left=left+"px";element.style.top=top+"px";element.style.right="auto";element.style.bottom="auto";element.dataset.floatingEdge=left+element.offsetWidth/2>innerWidth/2?"right":"left"});handle.addEventListener("pointerup",()=>{if(!active)return;active=null;if(moved){clampControl(id,element,true);handle.dataset.justDragged="1";setTimeout(()=>delete handle.dataset.justDragged,100)}});handle.addEventListener("click",event=>{if(handle.dataset.justDragged){event.preventDefault();event.stopImmediatePropagation()}},true)});
    let resizeTimer=0;addEventListener("resize",()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>mounted.forEach(([id,element])=>{if(saved[id]&&!element.hidden)clampControl(id,element,false)}),80)});
  }
  function setupClipboardHelpers(){
    const pasteTargets=["trackOrderCode","rentalLookupCode","accountGiftCode","checkoutCode"];
    pasteTargets.forEach(id=>{const input=document.getElementById(id);if(!input||input.parentElement.querySelector('[data-paste-target="'+id+'"]'))return;const button=document.createElement("button");button.type="button";button.className="inline-paste-button";button.dataset.pasteTarget=id;button.textContent="لصق";input.insertAdjacentElement("afterend",button)});
    const decorate=()=>{[[".order-confirm-code",node=>node.textContent.trim()],[".account-order-head strong",node=>node.textContent.trim()],[".gift-wallet-card>p>b",node=>node.textContent.trim()],[".order-track-result-head strong",node=>node.textContent.trim()],[".rental-track-card>strong",node=>node.textContent.split(" · ")[0].trim()]].forEach(([selector,value])=>{$$(selector).forEach(node=>{if(node.parentElement.querySelector(':scope > .inline-copy-button[data-copy-for="'+selector.replace(/[^a-z]/gi,"")+'"]'))return;const button=document.createElement("button");button.type="button";button.className="inline-copy-button";button.dataset.copyValue=value(node);button.dataset.copyFor=selector.replace(/[^a-z]/gi,"");button.textContent="نسخ";button.setAttribute("aria-label","نسخ الكود");node.insertAdjacentElement("afterend",button)})})};
    document.addEventListener("click",async event=>{const copy=event.target.closest("[data-copy-value]");if(copy){try{await navigator.clipboard.writeText(copy.dataset.copyValue||"");toast("اتنسخ الكود.")}catch(_){toast("تعذر النسخ التلقائي؛ حدّد الكود وانسخه يدويًا.")}return}const paste=event.target.closest("[data-paste-target]");if(!paste)return;const input=document.getElementById(paste.dataset.pasteTarget);try{input.value=await navigator.clipboard.readText();input.dispatchEvent(new Event("input",{bubbles:true}));input.focus()}catch(_){toast("المتصفح منع اللصق التلقائي؛ اضغط داخل الخانة والصق يدويًا.")}});
    // Limit observation to the areas where copy links are created. Watching all
    // page changes (including every hover UI update) caused full-document scans.
    let decoratePending=false;
    const queueDecorate=()=>{
      if(decoratePending)return;
      decoratePending=true;
      requestAnimationFrame(()=>{decoratePending=false;decorate()});
    };
    decorate();
    ['#account','#orderConfirmDialog','#trackOrder','#rentalLookupResult'].forEach(selector=>{
      const host=$(selector);
      if(host)new MutationObserver(queueDecorate).observe(host,{childList:true,subtree:true});
    });
  }
  // Organize existing account widgets without deleting or recreating their data or event handlers.
  function setupAccountMenu(){
    const account=$("#account"),menu=$("#rafAccountMenu");if(!account||!menu)return;
    const parentOf=id=>document.getElementById(id)?.closest("#account .account-subsection, #account .account-columns > section")||null;
    const options={
      profile:[".account-lookup","#accountPasswordForm","#accountSecondaryPhoneForm","#accountSummary","#accountAvatarSection","#readerProfileSummary"],
      serverOrders:["#rafServerAccount"],serverLoans:["#rafServerAccount"],serverBargains:["#rafServerAccount"],serverNotes:["#rafServerAccount"],serverPreferences:["#rafServerAccount"],serverPoints:["#rafServerAccount"],
      orders:[parentOf("accountOrders")],shelf:[parentOf("accountOwnedBooks")],
      points:["#accountSummary"],gift:[parentOf("accountGiftCards")],library:["#libraryCardSection"],
      borrow:["#rentalLookupForm","#rentalLookupResult","#rafTransactionInboxCustomer"],trade:[parentOf("tradeReviewQueue"),"#rafTransactionInboxCustomer"],
      used:[parentOf("usedSellerInbox"),parentOf("accountUsedConversations")],
      bookmarks:[parentOf("accountBookmarkDeliveries")],reading:[parentOf("readingListItems")],
      challenge:[parentOf("readingChallengeForm")],reviews:[parentOf("accountReviews")],
      inbox:["#accountNotifications","#stockNotifications","#rafTransactionInboxCustomer"]
    };
    const groups=Object.fromEntries(Object.entries(options).map(([name,entries])=>[name,entries.map(node=>typeof node==="string"?account.querySelector(node):node).filter(Boolean)]));
    const allPanels=new Set(Object.values(groups).flat());
    // Include any old or newly introduced account blocks in the visibility gate;
    // a forgotten widget must not appear below the selected account section.
    account.querySelectorAll(".account-subsection,.account-columns > section,.account-notifications,.rental-lookup,#rentalLookupResult,.account-lookup,#accountPasswordForm,#accountSecondaryPhoneForm,#accountSummary").forEach(node=>allPanels.add(node));
    const mobileToggle=menu.querySelector("#rafAccountMenuToggle");
    const mobileQuery=window.matchMedia("(max-width:760px)");
    const syncMenu=()=>{menu.classList.toggle("is-collapsed",mobileQuery.matches);mobileToggle?.setAttribute("aria-expanded",String(!mobileQuery.matches))};
    mobileToggle?.addEventListener("click",()=>{const collapsed=menu.classList.toggle("is-collapsed");mobileToggle.setAttribute("aria-expanded",String(!collapsed))});
    mobileQuery.addEventListener?.("change",syncMenu);syncMenu();
    const show=view=>{
      activeAccountView=Object.hasOwn(groups,view)?view:"profile";
      allPanels.forEach(node=>{node.hidden=!groups[activeAccountView].includes(node);node.dataset.accountPanel="1"});
      menu.querySelectorAll("[data-account-view]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.accountView===activeAccountView)));
      const selected=menu.querySelector('[data-account-view="'+activeAccountView+'"]');
      if(selected)selected.closest("details")?.setAttribute("open","");
      if(mobileQuery.matches){menu.classList.add("is-collapsed");mobileToggle?.setAttribute("aria-expanded","false")}
      const password=$("#accountPasswordForm");if(password)password.hidden=!currentCustomer()||activeAccountView!=="profile";const secondary=$("#accountSecondaryPhoneForm");if(secondary)secondary.hidden=!currentCustomer()||activeAccountView!=="profile";
    };
    account.classList.add("raf-account-enhanced");
    // One content column beside the menu; keep the existing nodes and bound events intact.
    const content=document.createElement("div");content.className="raf-account-panel-container";
    Array.from(account.children).filter(node=>node!==menu&&node.id!=="rafAccountGuestGateway"&&!node.classList.contains("section-heading")).forEach(node=>content.appendChild(node));
    account.appendChild(content);
    menu.addEventListener("click",event=>{const button=event.target.closest("[data-account-view]");if(button)show(button.dataset.accountView)});
    show(activeAccountView);
  }
  function setupClickAwayPanels(){
    document.addEventListener('pointerdown',event=>{
      const target=event.target;
      // Native dialog backdrops are handled centrally in raf-click-away.js.
      const popups=[
        {menu:'#socialHubMenu',parent:'.social-hub',onClose:()=>{const button=$('#socialHubToggle');if(button){button.setAttribute('aria-expanded','false');button.textContent='✦'}}},
        {menu:'#musicPanel',parent:'.music-dock'},
        {menu:'#podcastPlayerPanel',parent:'#podcastDock'},
        {menu:'#assistantPanel',parent:'#assistantPanel'}
      ];
      for(const item of popups){const panel=$(item.menu),parent=$(item.parent);if(!panel||panel.hidden||!parent||parent.contains(target))continue;panel.hidden=true;item.onClose?.();}
      updateFloatingClose();
    });
    document.addEventListener('keydown',event=>{if(event.key!=='Escape')return;for(const selector of ['#socialHubMenu','#musicPanel','#podcastPlayerPanel','#assistantPanel']){const node=$(selector);if(node&&!node.hidden)node.hidden=true}updateFloatingClose()});
  }
  function setupPage() {
    const handlers=[['navigation',setupNavigation],['rail',setupSectionRail],
      ['click-away',setupClickAwayPanels],['book-actions',setupBookButtons],
      ['tracking',setupOrderTracking],['account',setupAccount],['account-menu',setupAccountMenu],
      ['auth',setupCustomerAuth],['community',setupCommunitySections],['gifts',setupGiftCardBuilder],
      ['trade',setupTradeBoard],['used-marketplace',setupUsedMarketplace],
      ['view-mode',setupViewMode],['floating-controls',setupDraggableFloatingControls],
      ['clipboard',setupClipboardHelpers],['recommendations',setupRecommendations],
      ['cart',setupCart],['player',setupPlayer],['podcast',setupMagazinePodcast],
      ['games',setupGames],['themes',setupThemes],['weather',setupWeather],
      ['settings-refresh',refreshRuntimeSettings],['services',setupServiceDialogs],
      ['custom-stickers',setupCustomStickerRequests],['social',setupSocialAndAssistant],
      ['theme-dialog',setupThemeDialog]];
    for(const [name,action] of handlers)safeStorefrontStep('bind:'+name,action);
    window.addEventListener("storage", syncAcrossTabs);
    window.addEventListener("focus",()=>refreshSiteAfterAdminVisit());
    window.addEventListener("pageshow",event=>{if(event.persisted)refreshSiteAfterAdminVisit()});
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshSiteAfterAdminVisit()});
    if (channel) channel.addEventListener("message", syncAcrossTabs);
  }
  async function start() {
    try {
      const response = await fetch("/data/home.json", {cache:"no-store"});
      if (response.ok) data = {...fallback, ...await response.json()};
    } catch (_) {}
    const importedQuoteSeed=Array.isArray(data.dailyQuotes)&&data.dailyQuotes.length===1000?data.dailyQuotes:null;
    try { normalizeSiteData(JSON.parse(localStorage.getItem(dataKey) || "null")); } catch (_) {}
    if(importedQuoteSeed&&localStorage.getItem('raf-quotes-replaced-20261121')!=='1'){
      try{const old=data.dailyQuotes||[];if(old.length)localStorage.setItem('raf-previous-quotes-backup-20261121',JSON.stringify(old));}catch(error){console.warn('Quote backup unavailable:',error)}
      data.dailyQuotes=importedQuoteSeed;
      try{localStorage.setItem(dataKey,JSON.stringify(data));localStorage.setItem('raf-quotes-replaced-20261121','1')}catch(error){console.warn('New quote bank is in memory but could not be saved yet:',error)}
    }
    lastSyncedSiteDataRaw=localStorage.getItem(dataKey);
    try {
      const [sceneResponse,designResponse,giftResponse,quoteDesignResponse]=await Promise.all([fetch("/data/scenes.json",{cache:"no-store"}),fetch("/data/designs.json",{cache:"no-store"}),fetch("/data/gift-card-templates.json",{cache:"no-store"}),fetch("/data/daily-quote-designs.json",{cache:"no-store"})]);
      if(sceneResponse.ok)availableScenes=await sceneResponse.json();
      if(designResponse.ok)availableDesigns=await designResponse.json();
      if(giftResponse.ok){const gifts=await giftResponse.json();if(Array.isArray(gifts)&&gifts.length)availableGiftCardDesigns=gifts}
      if(quoteDesignResponse.ok){const quoteDesigns=await quoteDesignResponse.json();if(Array.isArray(quoteDesigns))availableDailyQuoteDesigns=quoteDesigns}
    } catch (_) {}
    applySceneFromStorage();
    applyVisualPreferences();
    customerTracks=readArray("el3rab-v2-tracks");
    tracks=[...(data.tracks||[]),...customerTracks];
    // The entry greeting should appear for guests and returning signed-in readers,
    // even when secondary catalogue rendering is slow.
    showFirstVisitWelcome();
    renderAll();
    setupPage();
    document.getElementById('musicToggle')?.addEventListener('click',restoreMusicResume,{once:true});
  }
  // ---- الفصال (bargaining) bridge ----
  // The bargaining panel is a separate script; these hooks keep an agreed deal on
  // the same cart, code and checkout path as any other sale. No pricing here.
  window.RAF_BARGAIN_BRIDGE={
    products:()=>(Array.isArray(data.products)?data.products:[]).filter(product=>!product.cartOnly&&!product.archivedAt&&Number(product.price)>0),
    price:product=>productPrice(product||{}),
    addProduct:id=>changeCartQuantity(id,1),
    openCart(){const drawer=$("#cartDrawer"),scrim=$("#scrim");if(drawer)drawer.hidden=false;if(scrim)scrim.hidden=false},
    applyVoucher(voucher){
      if(!voucher||!voucher.code)return false;
      const code=String(voucher.code).toUpperCase();
      data.commerce=data.commerce||{};
      const list=data.commerce.vouchers=data.commerce.vouchers||[];
      if(!list.some(item=>String(item.code||"").toUpperCase()===code)){list.push({...voucher,code});localStorage.setItem("el3rab-v2-site-data",JSON.stringify(data))}
      const field=$("#checkoutCode"),apply=$("#applyCheckoutCode");
      if(!field||!apply)return false;
      field.value=code;apply.click();return true;
    },
    setPoints(points){
      const input=$("#pointsUse");if(!input)return false;
      input.value=String(Math.max(0,Math.floor(Number(points)||0)));
      input.dispatchEvent(new Event("input",{bubbles:true}));
      input.dispatchEvent(new Event("change",{bubbles:true}));
      return true;
    },
    customer(){const account=currentCustomer();return account?{id:account.id,displayName:account.displayName||account.username||"",phone:account.phone||""}:null}
  };
  document.addEventListener("el3rab-language-change",applyLocalizedBrand);document.addEventListener("el3rab-language-change",applySiteSettings);
  start();
})();






