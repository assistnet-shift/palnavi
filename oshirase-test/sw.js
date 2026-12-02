// パルナビ お知らせの試し（v1）：合図が来たらお知らせを出すだけ
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  e.waitUntil(self.registration.showNotification('パルナビ（お知らせの試し）', {
    body: 'お知らせが届きました。試しは成功です。',
    icon: '../icon-192.png', badge: '../icon-192.png', tag: 'oshirase-test'
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow('./')));
});
