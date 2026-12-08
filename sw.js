// رحلة: يخلي الصفحات اللي اتفتحت قبل كده تفتح بسرعة ولو النت ضعيف. دايمًا بيجيب الأحدث من النت الأول.
const C='rehla-v1';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==C)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/admin'))return;
  e.respondWith((async()=>{try{const n=await fetch(r);if(n.ok){const c=await caches.open(C);c.put(r,n.clone())}return n}
    catch(x){const m=await caches.match(r,{ignoreSearch:true});if(m)return m;throw x}})())});
