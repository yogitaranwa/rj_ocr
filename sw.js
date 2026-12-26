/* rj_ocr / sw.js — offline shell.
   The app itself works with no network. Tesseract and its Hindi model are
   cached the first time they load, so the second run works offline too. */
const CACHE = 'rjocr-v5';   // bump on every deploy that changes the shell
const SHELL = [
  './', './index.html', './style.css', './app.js',
  './algorithms.js', './dictionary.js', './docx.js', './pdf.js',
  './forms.js', './manifest.webmanifest', './hero.jpg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  // Never serve a stale HTML shell: network first, cache only as a fallback.
  if (req.mode === 'navigate' || (sameOrigin && /\.html?$/.test(url.pathname))) {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  if (sameOrigin) {
    // static assets: cache first, refreshed in the background
    e.respondWith(
      caches.match(req).then((hit) => {
        const fresh = fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        }).catch(() => hit);
        return hit || fresh;
      })
    );
    return;
  }

  // CDN (Tesseract) and language data: cache first, then network
  if (/cdn\.jsdelivr\.net|tessdata|unpkg\.com/.test(url.hostname + url.pathname)) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }))
    );
  }
});
