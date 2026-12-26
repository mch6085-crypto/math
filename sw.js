// 알림만 맡는다. 화면 파일은 저장해 두지 않는다(묵은 화면이 남지 않게).
// 알림에는 쪽지 내용을 싣지 않는다. 내용은 화면을 열어야 보인다.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => e.waitUntil((async () => {
  await self.registration.showNotification('수학행', { body: '선생님 쪽지가 왔어요. 눌러서 확인하세요.', icon: 'icon-192.png', tag: 'hk-msg', renotify: true, data: { at: Date.now() } });
  for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) c.postMessage('hk-msg');
})()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const home = self.registration.scope, open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const c = open.find(x => x.url.startsWith(home) && !x.url.includes('teacher.html'));
    if (c) { c.postMessage('hk-msg'); return c.focus(); }
    return self.clients.openWindow(home);
  })());
});
