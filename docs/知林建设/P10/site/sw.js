'use strict';
const prefix='p10:'+self.registration.scope+':',cacheKey=prefix+'dff5192b21b7d214';
const home=new URL('./index.html',self.location).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(cacheKey);
 await c.add(new Request(home,{cache:'reload'}));await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cacheKey)await caches.delete(k);
 await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);url.hash='';url.search='';
 if(e.request.method==='GET'&&[self.registration.scope,home].includes(url.href)){
   e.respondWith((async()=>{const cache=await caches.open(cacheKey);return (await cache.match(home))||fetch(e.request)})())
 }
});
