// sw.js: the "service worker" that makes TRUST777 installable as a phone app.
// It runs in the background and keeps a copy of the site's own files, so the
// app opens instantly and still shows its screen when you are offline.
// It never touches the speed test itself (Cloudflare) or the visit counter (/api),
// because those must always be live to give honest numbers.

const CACHE = 'trust777-v1'

// Take over straight away when a new version arrives.
self.addEventListener('install', () => self.skipWaiting())

// Delete copies from older versions, then start handling the page.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)

  // Leave alone: anything that is not a simple GET, other websites, and the counter.
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.includes('/api/')) return

  // "Network first": always try the internet for the newest version,
  // save a copy, and use the saved copy only when the internet is down.
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(request, copy))
        }
        return response
      })
      .catch(() =>
        caches.match(request).then((saved) => saved || caches.match(self.registration.scope))
      )
  )
})
