// QUREXION: nur für Mitteilungen aufs Handy (v1.50). Speichert nichts zwischen und fängt keine Seitenaufrufe ab.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let m = {}; try { m = e.data ? e.data.json() : {}; } catch { /* leere Nachricht */ }
  e.waitUntil(self.registration.showNotification(String(m.t || 'QUREXION'), { body: String(m.b || ''), icon: '/icon-192.png', badge: '/icon-192.png', tag: m.tag || undefined, renotify: !!m.tag, data: { url: m.url || '/' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  let u = new URL('/', self.location.origin); try { const x = new URL((e.notification.data || {}).url || '/', self.location.origin); if (x.origin === self.location.origin) u = x; } catch { /* Startseite */ }
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { const c = l[0]; if (!c) return self.clients.openWindow(u.href); c.postMessage({ qx: 'open', url: u.href }); return c.focus(); }));
});
