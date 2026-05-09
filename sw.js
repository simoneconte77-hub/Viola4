// Service Worker — Allenamento Viola
// Usa percorsi RELATIVI: funziona su GitHub Pages sotto qualsiasi repo-name
const CACHE = 'viola-v2';

// Calcola la base URL automaticamente (es. /viola-app/)
const BASE = self.location.pathname.replace('sw.js', '');

const SHELL = [
  BASE + 'index.html',
  BASE + 'manifest.json',
  BASE + 'icon.svg',
];

// ── INSTALL: pre-cache app shell ─────────────────────────────────
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

// ── ACTIVATE: pulisce vecchie cache ──────────────────────────────
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// ── FETCH: cache-first per file locali, network per il resto ─────
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  const url = new URL(e.request.url);

  // Salta le richieste non-http (es. chrome-extension://)
  if (!url.protocol.startsWith('http')) return;

  // Google Fonts: network-first con fallback cache
  if (url.hostname.includes('fonts.g')) {
    e.respondWith(
      fetch(e.request)
        .then(res => {
          caches.open(CACHE).then(c => c.put(e.request, res.clone()));
          return res;
        })
        .catch(() => caches.match(e.request))
    );
    return;
  }

  // Tutto il resto: cache-first
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(res => {
        if (res && res.status === 200 && res.type !== 'opaque') {
          caches.open(CACHE).then(c => c.put(e.request, res.clone()));
        }
        return res;
      }).catch(() => {
        // Offline fallback: ritorna index.html per navigazione
        if (e.request.mode === 'navigate') {
          return caches.match(BASE + 'index.html');
        }
      });
    })
  );
});
