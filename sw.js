const CACHE_NAME = 'kurdchat-v54';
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
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // بۆ index.html و داواکارییەکانی پەڕە: Network First (تا کۆدی نوێ خێرا بگات)
  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((c) => c || caches.match('./index.html')))
    );
    return;
  }

  // بۆ فایلە جێگیرەکان: Cache First + نوێکردنەوەی باکگراوند
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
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
        data: parsed.data || parsed || {}
      };
    } catch (_) {
      try {
        payload.body = event.data.text() || payload.body;
      } catch (_) {}
    }
  }

  const d = payload.data || {};
  const isCall =
    d.callType === 'video' ||
    d.callType === 'audio' ||
    Boolean(d.callFromId);

  const options = {
    body: payload.body,
    tag: payload.tag || (isCall ? 'kurdchat-call' : 'kurdchat-msg'),
    renotify: true,
    requireInteraction: isCall,
    icon: './icon-512.png.JPEG?v=52',
    badge: './icon-512.png.JPEG?v=52',
    vibrate: isCall ? [300, 120, 300, 120, 300] : [150, 70, 150],
    data: d
  };

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};

  const params = new URLSearchParams();
  if (data.callFromId) params.set('callFrom', String(data.callFromId));
  if (data.senderEmail) params.set('chatEmail', String(data.senderEmail));
  if (data.isPublic) params.set('room', 'public');
  const query = params.toString();
  const targetUrl = query ? `./?${query}` : './';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url && new URL(client.url).origin === self.location.origin) {
            client.postMessage({ type: 'NOTIFICATION_CLICK', data });
            if ('focus' in client) return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});
