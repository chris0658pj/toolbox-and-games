// Legacy root Service Worker retirement script.
// Automatically removes old toolbox-and-games-* caches and unregisters itself
// so standalone sub-apps (games/*, tools/*) run with clean isolated scopes.

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('toolbox-and-games-'))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.registration.unregister())
      .then(() => self.clients.claim())
  );
});
