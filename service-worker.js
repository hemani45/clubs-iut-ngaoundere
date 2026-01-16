const CACHE_NAME = 'clubs-iut-v1.0';

// ✅ NOUVELLE LISTE SANS style.css
const FILES_TO_CACHE = [
  // === PAGES HTML ===
  './index.html',
  './connexion.html',  
  './dashboard.html',
  './creer_club.html',
  './inscription.html',
  
  // === FICHIERS JAVASCRIPT ===
  './connexion.js',
  './dashboard.js',
  './creer_club.js',
  './inscription.js',
  
  // === FICHIERS PWA ===
  './manifest.json',
  
  // === ICÔNES ===
  './icons/icon-192x192.png'
];

// Installation
self.addEventListener('install', (event) => {
  console.log('[SW] 📦 Installation...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] 💾 Mise en cache de', FILES_TO_CACHE.length, 'fichiers');
        return cache.addAll(FILES_TO_CACHE);
      })
      .then(() => {
        console.log('[SW] ✅ Cache terminé!');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.log('[SW] ⚠️ Erreur:', error);
        return self.skipWaiting();
      })
  );
});

// Activation
self.addEventListener('activate', (event) => {
  console.log('[SW] 🔄 Activation...');
  
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('[SW] 🗑️ Suppression:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
    .then(() => {
      console.log('[SW] ✅ Prêt!');
      return self.clients.claim();
    })
  );
});

// Interception
self.addEventListener('fetch', (event) => {
  const url = event.request.url;
  
  // Ignorer Firebase/Google
  if (url.includes('firebase') || 
      url.includes('googleapis') ||
      url.includes('gstatic')) {
    return;
  }
  
  // Ignorer les requêtes non-GET
  if (event.request.method !== 'GET') {
    return;
  }
  
  event.respondWith(
    caches.match(event.request)
      .then((cachedResponse) => {
        // 1. Depuis le cache
        if (cachedResponse) {
          return cachedResponse;
        }
        
        // 2. Depuis le réseau
        return fetch(event.request)
          .then((networkResponse) => {
            // Mettre en cache si valide
            if (networkResponse && networkResponse.status === 200) {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME)
                .then((cache) => {
                  cache.put(event.request, responseToCache);
                });
            }
            return networkResponse;
          })
          .catch(() => {
            // Fallback pour les pages
            if (event.request.headers.get('accept').includes('text/html')) {
              return caches.match('./index.html');
            }
            return new Response('Mode hors ligne');
          });
      })
  );
});