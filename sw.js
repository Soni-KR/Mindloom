
const prefix='/Mindloom'
const assets=["/adventure-assets/world-ground-v1.png","/assets/Arcade-BkuKYk-B.js","/assets/Arcade-Ck6edNFZ.css","/assets/CanvasAdventureGame-Bde715mt.js","/assets/CanvasAdventureGame-HNjan4lT.css","/assets/Research-zjIXH8Ay.js","/assets/Review-DtHtHS3U.js","/assets/Study-DxL4PA4w.js","/assets/Trail-CHz8DbsB.js","/assets/Workshop-T7KjBQGW.js","/assets/arrow-left-TATr0Xpo.js","/assets/index-ComlcGrA.css","/assets/index-sCF5xYVS.js","/assets/land-DDkzXYq2.svg","/assets/manrope-cyrillic-wght-normal-DfGDO6bq.woff2","/assets/manrope-greek-wght-normal-DYTlBpHj.woff2","/assets/manrope-latin-ext-wght-normal-C-cYlMBm.woff2","/assets/manrope-latin-wght-normal-B6Sd7_ZV.woff2","/assets/manrope-vietnamese-wght-normal-CYN2vEce.woff2","/assets/play-lptBxowI.js","/assets/route-DRcfA1g5.js","/assets/study-D-4p1d90.js","/assets/study-GrlBQdto.css","/index.html","/manifest.webmanifest","/mark.svg"].map(path=>prefix+path)
const version='mindloom-5a1c3758d2a40f43'
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('mindloom-')&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=='GET'||url.origin!==location.origin)return
 const path=url.pathname===prefix+'/'?prefix+'/index.html':url.pathname
 if(!assets.includes(path))return
 e.respondWith(caches.open(version).then(async c=>(await c.match(path))||fetch(e.request)))
})