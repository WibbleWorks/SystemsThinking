# PWA and Offline

The course works from a static HTTP(S) host with offline precaching and directly from `file://` without a service worker.

## Service worker (`sw.js`)

- **Cache name:** `systems-thinking-v1`; activation removes other `systems-thinking-*` caches and claims clients.
- **Precache:** 22 local assets including shell, styles, `main.js`, `course-data.js`, `course-bundle.js`, `capstone.json`, `nano-projects.json`, `diagnostic.json`, icon, manifest, and all `js/*` modules.
- **Fetch:** same-origin GET only; network-first with cache write awaited when `response.ok`. HTTP errors fall back to cached responses.
- **Shell-route-only protection:** only status-200 `text/html` responses to **navigation** requests on app-shell routes (`./` or `index.html`) may replace the cached shell. Non-navigation requests, 204/206 responses, and HTML on non-shell routes cannot poison the cache.
- **Offline fallback:** cached assets first; offline navigation on shell routes falls back to cached `index.html`; uncached non-shell navigations fail instead of receiving HTML.
- **Registration:** only on HTTP(S), avoiding `file://` errors.

## Direct-file support

`browser-entry.js` is bundled into the classic IIFE `course-bundle.js` by esbuild (`format: iife`), avoiding Chromium’s native-module CORS restriction on `file://`. Tests cover direct `file://` lesson/lab/quiz rendering using an isolated generated bundle that never rewrites committed drift.

## Updates and tests

Returning online users get revalidated assets and updated Cache Storage while offline users keep the last cached version. Verified with mocked install/offline/online tests and real Chromium offline reload, including shell-route-only fallback and poisoning guards.

## Privacy boundary

Offline caching is browser-local; progress stays in `systemsThinkingCourseProgress` and travels via JSON export/import. See [Progress and Evidence](progress-evidence.md) and [Validation and Release Gates](validation-release-gates.md).

Last updated: 2027-01-01 | Sources: sw.js, manifest.webmanifest, browser-entry.js, README.md, docs/IMPLEMENTATION.md, docs/VALIDATION.md, tests/pwa.test.mjs
