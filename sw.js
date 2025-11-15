const CACHE_NAME = 'meow-ttt-mp-v1';
const FILES = ['.','/index.html','/manifest.json','/icon.svg','/background.png'];

self.addEventListener('install', evt=>{
  evt.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', evt=>{
  evt.waitUntil(caches.keys().then(keys => Promise.all(keys.map(k => k===CACHE_NAME?Promise.resolve():caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', evt=>{
  evt.respondWith(caches.match(evt.request).then(r=>r||fetch(evt.request)));
});
