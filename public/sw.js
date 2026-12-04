// Minimal service worker so ClosetKeeper is installable as a PWA on Android & desktop.
// Intentionally avoids caching API/auth responses so Supabase data is always fresh.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', () => {
  // Pass through to network
});
