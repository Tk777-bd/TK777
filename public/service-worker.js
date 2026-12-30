const TK777_OFFLINE_CACHE = 'tk777-offline-v1';

self.addEventListener('install', event => {
 event.waitUntil(
  caches.open(TK777_OFFLINE_CACHE)
   .then(cache => cache.add('/offline.html'))
   .then(() => self.skipWaiting())
 );
});

self.addEventListener('activate', event => {
 event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
 const request = event.request;
 if (request.method !== 'GET' || request.mode !== 'navigate') return;
 const url = new URL(request.url);
 if (url.origin !== self.location.origin) return;
 event.respondWith(
  fetch(request).catch(() => caches.match('/offline.html'))
 );
});

self.addEventListener('push',event=>{
 let data={title:'TK777',body:'আপনার জন্য নতুন নোটিশ এসেছে।',url:'/'};
 try{if(event.data)data={...data,...event.data.json()};}catch(_){try{if(event.data)data.body=event.data.text();}catch(__){}}
 const notificationTag=String(data.tag||('tk777-notice-'+(data.id||Date.now())));
 event.waitUntil(self.registration.showNotification(String(data.title||'TK777'),{
  body:String(data.body||''),
  icon:'/tk777-icon.svg',
  badge:'/tk777-icon.svg',
  tag:notificationTag,
  data:{url:String(data.url||'/'),id:String(data.id||'')},
  renotify:false
 }));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const target=new URL(event.notification.data?.url||'/',self.location.origin).href;
 event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
  for(const client of list){if(client.url.startsWith(self.location.origin)&&'focus'in client){client.navigate(target);return client.focus();}}
  return clients.openWindow(target);
 }));
});
self.addEventListener('pushsubscriptionchange',event=>{
 event.waitUntil((async()=>{
  const subscription=await self.registration.pushManager.getSubscription();
  if(!subscription)return;
  const clientsList=await clients.matchAll({type:'window',includeUncontrolled:true});
  for(const client of clientsList){client.postMessage({type:'TK777_PUSH_SUBSCRIPTION_CHANGED'});}
 })());
});
