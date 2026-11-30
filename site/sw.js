"use strict";
// Zyveriq v8 : changement de logo et actualisation des ressources de marque.
const CACHE_NAME = "zyveriq-public-v8";
const CORE_URLS = [
 "./","./index.html","./methode.html","./documentaire-test.html","./offline.html",
 "./manifest.webmanifest","./icon.svg","./logo.svg","./zyveriq.css","./articles.json",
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
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith("zyveriq-public-")&&key!==CACHE_NAME).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET")return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE_NAME);
  const cached=await cache.match(request);
  if(cached)return cached;
  try{
   const response=await fetch(request);
   if(response.ok&&request.destination!=="document")cache.put(request,response.clone()).catch(()=>{});
   return response;
  }catch(error){return cached||Response.error();}
 })());
});