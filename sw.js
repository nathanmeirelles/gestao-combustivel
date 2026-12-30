'use strict';

// O deploy (deploy-pages.yml) troca __VERSAO__ por um hash dos arquivos do app.
// Assim, cada mudança publicada gera uma versão nova sem edição manual aqui.
const VERSION = '__VERSAO__';

// O endereço github.io é compartilhado com outros sites do mesmo usuário:
// o prefixo garante que só os caches deste app sejam apagados.
const CACHE_PREFIX = 'gestao-combustivel-';
const CACHE_NAME = CACHE_PREFIX + VERSION;

const APP_FILES = [
  './',
  'css/styles.css',
  'js/app.js',
  'js/pwa.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
];

const scopeUrl = new URL(self.registration.scope);
const appUrls = new Set(APP_FILES.map((file) => new URL(file, scopeUrl).href));

// addAll é tudo ou nada: se um arquivo falhar, a versão anterior continua valendo.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll([...appUrls].map((url) => new Request(url, { cache: 'reload' })))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    )
  );
});

// A versão nova só assume quando a pessoa toca em "Atualizar" (ou fecha o app).
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  url.search = '';
  url.hash = '';
  if (url.href === new URL('index.html', scopeUrl).href) url.href = scopeUrl.href;
  if (!appUrls.has(url.href)) return;

  event.respondWith(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.match(url.href))
      .then((cached) => cached || fetch(event.request))
  );
});
