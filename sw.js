const CACHE = 'systems-thinking-v1';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './main.js',
  './course-bundle.js',
  './course-data.js',
  './capstone.json',
  './nano-projects.json',
  './diagnostic.json',
  './icon.svg',
  './manifest.webmanifest',
  './js/course.js',
  './js/evidence-dates.js',
  './js/evidence-text.js',
  './js/progress.js',
  './js/review.js',
  './js/navigation.js',
  './js/quiz.js',
  './js/capstone.js',
  './js/capstone-shared.js',
  './js/labs.js',
  './js/study-tools.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith('systems-thinking-') && key !== CACHE)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

function isAppShellRoute(url) {
  const scope = self.registration?.scope || `${self.location.origin}/`;
  const rootUrl = new URL('./', scope);
  const indexUrl = new URL('./index.html', scope);
  return url.origin === rootUrl.origin
    && (url.pathname === rootUrl.pathname || url.pathname === indexUrl.pathname);
}

function isAppShellResponse(response) {
  const contentType = response.headers?.get?.('content-type') || '';
  if (contentType.split(';', 1)[0].trim().toLowerCase() !== 'text/html') return false;
  try {
    return isAppShellRoute(new URL(response.url));
  } catch {
    return false;
  }
}

async function networkFirst(request, cacheKey, shellRoute, navigation) {
  let response;
  try {
    response = await fetch(request);
  } catch {
    const cached = await caches.match(cacheKey);
    if (cached) return cached;
    if (navigation && shellRoute) {
      const index = await caches.match('./index.html');
      if (index) return index;
    }
    return Response.error();
  }
  if (response.ok) {
    if (response.status === 200 && (!shellRoute || (navigation && isAppShellResponse(response)))) {
      try {
        const cache = await caches.open(CACHE);
        await cache.put(cacheKey, response.clone());
      } catch {
        // A cache-write failure must not turn a valid online response into a stale one.
      }
    }
    return response;
  }
  const cached = await caches.match(cacheKey);
  return cached || response;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const navigation = request.mode === 'navigate';
  const shellRoute = isAppShellRoute(url);
  event.respondWith(networkFirst(request, shellRoute ? './index.html' : request, shellRoute, navigation));
});
