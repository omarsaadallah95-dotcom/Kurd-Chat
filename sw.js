const CACHE_NAME = 'kurdchat-v53';
const ASSETS = [
  './',
  './index.html',
  './manifest.json?v=52',
  './icon-512.png.JPEG?v=52',
  './chat-rooms.js?v=1'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'کورد چات',
    body: 'نامەیەکی نوێ یان پەیوەندیت پێوە کراوە',
    tag: 'kurdchat-push',
    data: {}
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = {
        title: parsed.title || payload.title,
        body: parsed.body || payload.body,
        tag: parsed.tag || payload.tag,
        data: parsed.data || parsed
      };
    } catch (e) {
      payload.body = event.data.text() || payload.body;
    }
  }

  const isCall = payload.data?.callType === 'video' || payload.data?.callType === 'audio' || Boolean(payload.data?.callFromId);

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      tag: payload.tag,
      renotify: true,
      requireInteraction: isCall,
      icon: './icon-512.png.JPEG?v=52',
      badge: './icon-512.png.JPEG?v=52',
      vibrate: isCall ? [300, 120, 300, 120, 300] : [150, 70, 150],
      data: payload.data
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({ type: 'NOTIFICATION_CLICK', data });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        const params = new URLSearchParams();
        if (data.callFromId) params.set('callFrom', data.callFromId);
        if (data.senderEmail) params.set('chatEmail', data.senderEmail);
        if (data.isPublic) params.set('room', 'public');
        const query = params.toString();
        return self.clients.openWindow(query ? `./?${query}` : './');
      }
    })
  );
});
