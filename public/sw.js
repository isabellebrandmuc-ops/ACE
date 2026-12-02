// Minimaler Service Worker, damit Ace als App installiert werden kann. Kein Offline-Cache von Lerndaten.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
