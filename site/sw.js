"use strict";
// Zyveriq v9 : cache de la scène animée Canvas et de ses styles.
const CACHE_NAME = "zyveriq-public-v10";
const CORE_URLS = [
 "./","./index.html","./methode.html","./documentaire-test.html","./offline.html",
 "./manifest.webmanifest","./icon.svg","./logo.svg","./zyveriq.css","./zyveriq-scroll-story.css","./zyveriq-scroll-story.js","./clubs.html","./clubs.css","./compte.html","./compte.css","./navigation.js","./articles.json",
 "./atelier.html","./editeur.html","./espace.html","./documentaire-test.json","./data/agents.json"
];
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_NAME);
  await Promise.allSettled(CORE_URLS.map(async path=>{
   const response=await fetch(path,{cache:"reload"});
   if(response.ok)await cache.put(path,response);
  }));
  await self.skipWaiting();
 })());
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(name => (name.startsWith("nexora-public-") || name.startsWith("zyveriq-public-")) && name !== CACHE_NAME).map(name=>caches.delete(name)));
  await self.clients.claim();
 })());
});
self.addEventListener("fetch",event=>{
 const request=event.request;
 if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
 // Les requêtes Range (lecture audio/vidéo) renvoient souvent HTTP 206 ; Cache API ne peut pas les stocker.
 if (request.headers.has("range")) { event.respondWith(fetch(request)); return; }
 const url=new URL(request.url),path=url.pathname.toLowerCase();
 // Ne pas mettre en cache les médias lourds ; extensions : ".mp3", ".mp4", ".webm", ".m4a", ".ogg", ".wav".
 if ([".mp3", ".mp4", ".webm", ".m4a", ".ogg", ".wav"].some(ext => path.endsWith(ext))) return;
 if(path.includes("/.laboratoire_prive/"))return;
 const freshResource=request.mode === "navigate" ||[".json",".css",".svg",".html",".webmanifest"].some(ext=>path.endsWith(ext));
 if(freshResource){
  event.respondWith((async()=>{
   try{
    const response=await fetch(request,{cache:"no-store"});
    if(response.ok)(await caches.open(CACHE_NAME)).put(request,response.clone());
    return response;
   }catch(_){
    return (await caches.match(request)) || (await caches.match("./offline.html")) ||new Response("Zyveriq est hors ligne.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
   }
  })());
  return;
 }
 event.respondWith((async()=>{
  const cached=await caches.match(request);
  if(cached){
   event.waitUntil(fetch(request).then(async response=>{if(response.ok)(await caches.open(CACHE_NAME)).put(request,response.clone());}).catch(()=>{}));
   return cached;
  }
  try{
   const response=await fetch(request);
   if(response.ok)(await caches.open(CACHE_NAME)).put(request,response.clone());
   return response;
  }catch(_){return new Response("",{status:504,statusText:"Offline"});}
 })());
});
