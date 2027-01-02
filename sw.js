const VERSION = "6b8d38b9042a";
const FILES = {
  "assets/geist-cyrillic-ext-wght-normal-BOzIcAHo.woff2": "sha256-d4ZaX8SLD5gcpO0JIjR+yDWa7UaLRrff1Bk9ESLs3o8=",
  "assets/geist-cyrillic-wght-normal-zH2VbvRe.woff2": "sha256-QWYh8Bj6LR0A4GmwYilXNvO4bSXaypi1etyw2pMXhRM=",
  "assets/geist-extra-wght-normal-DI-rvYuU.woff2": "sha256-Lp6RXVhuVsaOeWnAsRMlipb2bNHNO4BLntAdsEMsYUc=",
  "assets/geist-latin-ext-wght-normal-Byya5ZkJ.woff2": "sha256-htsnNWjfG3vaM1ev1/76kkqKR6I3CJLGePaoZxa39x8=",
  "assets/geist-latin-wght-normal-vyGq5Bj8.woff2": "sha256-PiApluSNBtrsKh5wQUkCiXEH33cNYzDExZkZD6P6mDE=",
  "assets/geist-vietnamese-wght-normal-B4mEViZ6.woff2": "sha256-7sc6z/qNPUbgYBLe3G0pctorZSgwM5Ms+miaV5dehcI=",
  "assets/index-By48tiFP.css": "sha256-h2vSmiJhtW0EZKIA4XK8SKqtjw7Hqc7KryDBPXd3gHc=",
  "assets/index-iuUu1GFW.js": "sha256-tjzACFVcwEhB0BF5If/HibqFr0Og8Eu5ufpbHNzdQEQ=",
  "icon-180.png": "sha256-H6JWWynYVV2I6+pE/yM+b8qnNCFdNBe4z7Kc5d3wsvU=",
  "icon-512.png": "sha256-2JM4xYHLDFVmkbyEHOEgK5JzBjPDAxzC2GFvHch32f4=",
  "index.html": "sha256-h6g9142+hu5F876DHTTj6+ORvuuh/PN+QL14n6bfGao=",
  "manifest.webmanifest": "sha256-Gyu+ZD8Py/CgHGE6CEyiQ+Lb04MTXb1gtgHkNk09HrY="
};
/* global VERSION, FILES */
// Has the app itself start without a signal. It runs in the browser beside the pages, and holds only the app, never the
// person's data. The build puts two lines above this (scripts/phone-worker.mts): VERSION, and FILES with the hash of each.

const PREFIX = 'theo-app-';
const CACHE = PREFIX + VERSION;
const urlOf = (file) => new URL(file, self.location.href).href;
const PAGE = urlOf('index.html');
const KEPT = new Set(Object.keys(FILES).map(urlOf));

// All or nothing. The hash refuses a file of another version, which a server that is behind may still hand out: with
// that kept, Theo might never start again.
self.addEventListener('install', (e) => e.waitUntil(keepAll()));
async function keepAll() {
  const cache = await caches.open(CACHE);
  await Promise.all(
    Object.entries(FILES).map(async ([file, integrity]) => {
      const res = await fetch(urlOf(file), { cache: 'reload', integrity });
      if (!res.ok) throw new Error(`${file}: ${res.status}`);
      await cache.put(urlOf(file), res);
    }),
  );
}

// The browser starts a new version only once no page runs the old one, so nothing changes in the middle of reading.
// Only when the old one can't go on does the page ask to be quicker: see newVersion.ts.
self.addEventListener('message', (e) => {
  if (e.data === 'take over') e.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (e) => e.waitUntil(dropOldVersions()));
async function dropOldVersions() {
  // Other sites of the same GitHub account share this storage.
  const old = (await caches.keys()).filter((name) => name.startsWith(PREFIX) && name !== CACHE);
  await Promise.all(old.map((name) => caches.delete(name)));
}

self.addEventListener('fetch', (e) => {
  const { method, mode, url } = e.request;
  const { origin, pathname } = new URL(url);
  const asked = origin + pathname;
  const file = mode === 'navigate' && asked === urlOf('./') ? PAGE : asked;
  // Google, YouTube and anything else is the browser's.
  if (method === 'GET' && KEPT.has(file)) e.respondWith(kept(file, e.request));
});
async function kept(file, request) {
  const cache = await caches.open(CACHE);
  return (await cache.match(file)) ?? fetch(request);
}
