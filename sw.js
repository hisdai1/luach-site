const VERSION = "9995e36ff6be6001";
const FILES = ["favicon.ico", "icons/apple-touch-icon.png", "icons/icon-128.png", "icons/icon-16.png", "icons/icon-192.png", "icons/icon-24.png", "icons/icon-256.png", "icons/icon-32.png", "icons/icon-40.png", "icons/icon-48.png", "icons/icon-512.png", "icons/icon-64.png", "icons/icon-96.png", "icons/icon-mac-512.png", "icons/icon-maskable-512.png", "index.html", "manifest-mac.webmanifest", "manifest.webmanifest"];

// The service worker of the calendar's site (build_site.py).
//
// build_site.py puts two constants before this file: VERSION, a hash of every file of the site, and FILES,
// their paths from the site's folder. The worker keeps a copy of all of them and answers the page from it,
// so the calendar opens at once and works without the network. A new build is a new VERSION, so a new
// worker: the browser checks this file when the app opens, installs the new worker, which keeps the new
// files and drops the old copy - and the app shows them from its next start.
/* global VERSION, FILES */
'use strict';

const PREFIX = 'luach-site-';
const CACHE = PREFIX + VERSION;
const BASE = new URL('./', self.location.href);   // the site's folder (a project's site is under a path)

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES.map((path) => new Request(new URL(path, BASE), { cache: 'no-store' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== BASE.origin || !url.pathname.startsWith(BASE.pathname)) return;
  // The page under any address of its own (back from Google's sign-in, say) is the one page; a file, by its path.
  const page = request.mode === 'navigate' || url.pathname === BASE.pathname;
  const key = page ? new URL('index.html', BASE).href : url.origin + url.pathname;
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(key))
    .then((kept) => kept || fetch(request)));
});
