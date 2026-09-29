import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching';
import { registerRoute, NavigationRoute, setCatchHandler } from 'workbox-routing';
import { NetworkFirst, NetworkOnly } from 'workbox-strategies';

// ─── Precache all Vite-emitted assets (hashes injected at build time) ─────────
precacheAndRoute(self.__WB_MANIFEST);

// Clean up caches from older SW versions on activate
cleanupOutdatedCaches();

// ─── API & Socket routes: always network-only, never cache ───────────────────
// This is a real-time multiplayer app — game state must never be served stale.
registerRoute(
  ({ url }) => url.pathname.startsWith('/api/') || url.pathname.startsWith('/socket.io/'),
  new NetworkOnly()
);

// ─── Navigation (HTML pages): network-first, offline fallback ────────────────
// If the network fails, serve the offline page instead of a blank error.
const offlineFallback = '/offline.html';

registerRoute(
  new NavigationRoute(
    new NetworkFirst({
      cacheName: 'cherie-pages',
      networkTimeoutSeconds: 5,
    }),
    {
      // Exclude API routes from navigation handling
      denylist: [/^\/api\//, /^\/socket\.io\//],
    }
  )
);

// ─── Offline fallback handler ─────────────────────────────────────────────────
// Workbox catch handler returns the offline fallback without conflicting listeners.
setCatchHandler(async ({ event }) => {
  if (event.request.destination === 'document' || event.request.mode === 'navigate') {
    return (await caches.match(offlineFallback)) || Response.error();
  }
  return Response.error();
});

// ─── Activate immediately (don't wait for existing tabs to close) ─────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});
