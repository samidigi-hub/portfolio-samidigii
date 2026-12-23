// Só mostra as notificações do painel. Não guarda cópia de nenhuma página.
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>{const j=l.find(c=>c.url.includes('painel.html'));return j?j.focus():clients.openWindow('painel.html#visitas')}))});
