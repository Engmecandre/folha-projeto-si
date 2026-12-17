// sw.js — Service worker: deixa o aplicativo instalável (celular e Windows) e abre o
// "Meu dia" quando a pessoa clica num aviso. Não guarda cópia das telas: sempre busca a
// versão mais nova no servidor, para ninguém trabalhar com tela antiga.
'use strict';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', ev => ev.waitUntil(self.clients.claim()));

// Necessário para o navegador oferecer "Instalar aplicativo"; só repassa para a rede
self.addEventListener('fetch', () => {});

self.addEventListener('notificationclick', ev => {
  ev.notification.close();
  const destino = (ev.notification.data && ev.notification.data.url) || './#/meudia';
  ev.waitUntil((async () => {
    const abertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of abertas) {
      if ('focus' in c) { await c.focus(); if ('navigate' in c) c.navigate(destino); return; }
    }
    await self.clients.openWindow(destino);
  })());
});

// Pronto para o envio pelo servidor da TI (Web Push), quando houver HTTPS
self.addEventListener('push', ev => {
  let d = {};
  try { d = ev.data ? ev.data.json() : {}; } catch (e) { d = { titulo: 'Engenharia SI', corpo: ev.data ? ev.data.text() : '' }; }
  ev.waitUntil(self.registration.showNotification(d.titulo || 'Engenharia SI', {
    body: d.corpo || '', icon: 'icone-192.png', badge: 'icone-192.png', tag: d.tag || 'si', data: { url: d.url || './#/meudia' }
  }));
});
