// パルナビ お知らせ（管理者用）v1 2026-12-02【勤怠】16-01
// 合図（中身なし）が来たら、勤怠のプログラムに今日の文面を聞いて、お知らせを出す。聞けなかったときも必ず1つ出す
var KINTAI_URL = 'https://script.google.com/macros/s/AKfycbwE38Pa0hp-TcLK5CDJx4fYiRa_X8-l6OYuF7emAfSZSxthN71ERwEPxeeDw6E1LBbe/exec';
var OPEN_URL = 'https://assistnet-shift.github.io/palnavi/';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('push', function (e) {
  e.waitUntil(self.registration.pushManager.getSubscription().then(function (sub) {
    if (!sub) return null;
    return fetch(KINTAI_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ act: 'oshi_msg', ep: sub.endpoint }) })
      .then(function (r) { return r.json(); });
  }).catch(function () { return null; }).then(function (m) {
    var title = m && m.ok && m.title ? m.title : 'パルナビのお知らせ';
    var body = m && m.ok && m.body ? m.body : '未出勤のお知らせです。開いて確かめてください。';
    return self.registration.showNotification(title, { body: body, icon: '../icon-192.png', badge: '../icon-192.png', tag: 'mishukkin', renotify: true, data: { url: OPEN_URL } });
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || OPEN_URL;
  e.waitUntil(self.clients.openWindow(url));
});
