// Recebe os avisos mesmo com o aplicativo fechado
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('push', e => {
  let a = {};
  try { a = e.data.json(); } catch { /* aviso sem texto */ }
  e.waitUntil(self.registration.showNotification(a.titulo || 'Dimeve', {
    body: a.texto || '', icon: 'img/icone-192.png', tag: `aviso-${a.id || ''}`, lang: 'pt-BR', data: { demanda: a.demanda },
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const { demanda } = e.notification.data || {};
  e.waitUntil((async () => {
    const abertas = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (abertas.length) {
      abertas[0].postMessage({ demanda });
      return abertas[0].focus();
    }
    return clients.openWindow(demanda ? `./#demanda-${demanda}` : './');
  })());
});
