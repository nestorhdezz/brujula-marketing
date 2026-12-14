// Service worker de la Brújula: guarda la app para que funcione sin conexión.
// Primero intenta la red (así siempre se ve la última versión) y, si no hay internet, usa lo guardado.
const CACHE = 'brujula-v6';
const ARCHIVOS = ['./', 'index.html', 'estilo.css', 'estadistica.js', 'datos.js', 'analisis.js', 'extras.js', 'graficos.js', 'musica.js', 'marca.js', 'qr.js',
  'anuncios.js', 'resenas.js', 'promo.js', 'app.js', 'asistente.js', 'cliente.html', 'cliente.js', 'manifest.webmanifest',
  'icono-192.png', 'icono-512.png', 'icono-maskable.png', 'icono-apple.png', 'opiniones_hotel.csv', 'encuesta_tienda_inventada.csv'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const propio = new URL(r.url).origin === location.origin;
  if (propio) {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(r, copia)); } return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('index.html'))));
  } else {
    // Fuentes y librerías externas: lo guardado primero
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const copia = res.clone(); caches.open(CACHE).then(c => c.put(r, copia)); } return res; })));
  }
});
