// sw.js - Minimal service worker for installability
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  // Pass-through fetch handler required by some Chromium versions
  event.respondWith(fetch(event.request));
});