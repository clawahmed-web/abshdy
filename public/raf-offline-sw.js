/* Patch 90: cache ONLY public storefront assets; never cache API, customer, order, payment or media uploads. */
'use strict';
const VERSION='raf-public-cache-p144';
const OFFLINE_CLIENTS=new Map();
let ORIGIN_OFFLINE=false;
const SHELL=['/raf-side-characters-retired-p122.css','/raf-design-studio-p122.js','/raf-design-studio-p122.css','/raf-media-handoff-p122.js','/raf-media-handoff-p122.css','/raf-attachment-clear-p121.css','/raf-attachment-clear-p121.js','/raf-owned-digital.js','/raf-p116-core.css','/checkout-field-rules.js','/raf-hero-slider.js','/raf-auto-carousels.js','/','/index.html','/styles.css','/app.js','/i18n.js','/translations-en.js','/raf-online-translate.js','/raf-public-translation.js','/raf-offline-assets.js','/raf-p119r2-fixes.js','/raf-p119r2-fixes.css','/raf-offline-client.js','/raf-offline.css','/raf-p99-tools.js','/raf-p99-toolkit-ui.js','/raf-p99-toolkit.css','/raf-custom-sticker-calc.js','/raf-sticker-physical-preview.js','/raf-sticker-physical-preview.css','/raf-custom-stickers.css','/raf-p100-tools.js','/raf-p100-toolkit-ui.js','/raf-p99-toolkit.css','/raf-motion-core.js','/raf-motion-scenarios.js','/raf-motion-client.js','/raf-motion.css','/raf-new-features.js','/raf-p118-home-books-layout.css','/raf-p118-home-books-layout.js','/raf-service-cards.js','/raf-original-service-grid-p123.css','/raf-customer-notes.js','/raf-customer-notes-p126.css','/raf-team-notes-core-p127.js','/raf-public-bulletins-p127.js','/raf-public-bulletins-p127.css','/raf-ludo-classic-p124.js','/raf-ludo-classic-p124.css','/raf-p119-unified-books.css','/raf-p119-account-gateway.css','/raf-library-benefits-p119.css','/raf-library-benefits-p119.js','/raf-library-stock.css','/raf-library-stock.js','/raf-p119-scroll-rail.css','/qr-tools.html','/raf-arcade-p115.html','/raf-game18.html','/raf-game20.html','/raf-arcade-p115.js','/raf-arcade-p115.css','/raf-game18.js','/raf-game20.js','/raf-game-data-p115.js','/raf-game-tier-p115.js','/raf-game-p115.css','/raf-library-program.js','/raf-qr-tools.css','/raf-qr-tools.js','/raf-qr-core.js','/raf-qr-member.js','/assets/vendor/qrcode-generator.js','/raf-p112-core.js','/raf-p112-public.js','/raf-p112.css','/raf-games-p113.js','/raf-games-p113.css','/raf-p111-core.js','/raf-p111-public.js','/raf-p111-test-parity.js','/raf-p111.css'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(VERSION);
  await Promise.allSettled(SHELL.map(async url=>{
    const response=await fetch(url,{cache:'reload',credentials:'omit'});
    if(response.ok&&response.type==='basic')await cache.put(url,response);
  }));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(n=>n.startsWith('raf-public-cache-')&&n!==VERSION).map(n=>caches.delete(n)));
  await self.clients.claim();
})()));
self.addEventListener('message',event=>{
  if(event.data?.type!=='raf-network-simulation'||!event.source?.id)return;
  // A separate TEST loopback origin exists for each iframe. Never changes LIVE.
  ORIGIN_OFFLINE=event.data.offline===true;
  if(ORIGIN_OFFLINE)OFFLINE_CLIENTS.set(event.source.id,true);
  else OFFLINE_CLIENTS.delete(event.source.id);
});
function isPublic(request,url){
  if(request.method!=='GET'||url.origin!==self.location.origin)return false;
  // Probe MUST hit the network: being on Wi-Fi does not imply the hosting server is alive.
  if(url.pathname==='/raf-online-probe.txt'||url.pathname.startsWith('/__raf_'))return false;
  // hk: /hakayat has its own service worker; never cache it in the store cache
  if(url.pathname==='/hakayat'||url.pathname.startsWith('/hakayat/'))return false;
  if(url.searchParams.has('token')||url.searchParams.has('auth')||url.searchParams.has('key'))return false;
  if(/\.(?:pdf|mp4|m4v|webm|mp3|m4a|wav|ogg|zip|rar|json)$/i.test(url.pathname))return false;
  if(/(?:^|\/)(?:private|uploads|account|admin|checkout|payment|orders|otp|identity|customer|receipt)(?:\/|\.|$)/i.test(url.pathname))return false;
  // The store is a single public index page. Do not ever cache an admin document as index.html.
  if(request.mode==='navigate')return ['/', '/index.html', '/qr-tools.html','/raf-arcade-p115.html','/raf-game18.html','/raf-game20.html'].includes(url.pathname);
  return /\.(?:js|css|svg|png|jpe?g|webp|gif|woff2?)$/i.test(url.pathname);
}
function pageKeyFor(path){return ['/qr-tools.html','/raf-arcade-p115.html','/raf-game18.html','/raf-game20.html'].includes(path)?path:'/index.html'}
async function cachedOrOffline(request,asPage){
  const cache=await caches.open(VERSION);
  const requestedPath=new URL(request.url).pathname;const pageKey=asPage&&['/qr-tools.html','/raf-arcade-p115.html','/raf-game18.html','/raf-game20.html'].includes(requestedPath)?requestedPath:'/index.html';
  const matched=await cache.match(asPage?pageKey:request,{ignoreSearch:true});
  if(matched)return matched;
  return new Response('Offline: public asset not previously cached',{status:503,statusText:'Offline'});
}
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(!isPublic(request,url))return;
  const asPage=request.mode==='navigate';
  event.respondWith((async()=>{
    if(ORIGIN_OFFLINE||OFFLINE_CLIENTS.get(event.clientId))return cachedOrOffline(request,asPage);
    const cache=await caches.open(VERSION);
    // Public images and fonts are cache-first to avoid downloading large art on each visit.
    const isArt=/\.(?:svg|png|jpe?g|webp|gif|woff2?)$/i.test(url.pathname);
    if(isArt){const prior=await cache.match(request,{ignoreSearch:true});if(prior)return prior;}
    try{
      const response=await fetch(request);
      if(response.ok&&response.type==='basic'){
        const type=response.headers.get('content-type')||'';
        const size=Number(response.headers.get('content-length')||0);
        if(!/attachment|application\/pdf|application\/json|text\/html/i.test(type)||(asPage&&/text\/html/i.test(type))){
          if(size<=5_000_000){
            event.waitUntil((async()=>{try{await cache.put(asPage?pageKeyFor(url.pathname):request,response.clone())}catch(_){}})());
          }
        }
      }
      return response;
    }catch(_){return cachedOrOffline(request,asPage)}
  })());
});
