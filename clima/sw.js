// Solo guarda la app; el último pronóstico lo guarda la propia app.
const PREFIJO = 'clima-'
const CACHE = PREFIJO + 'af2001974f'
const ARCHIVOS = ["./","manifest.webmanifest","icono-180.png","icono-192.png","assets/index-Bz7D5m0G.js","assets/index-D5HBMy_y.css"]

addEventListener('install', (e) =>
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => skipWaiting())),
)

// Comparte dominio con otras apps: borra únicamente sus propias versiones viejas.
addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIJO) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => clients.claim()),
  ),
)

const guardar = async (peticion, respuesta) => {
  if (respuesta.ok) await (await caches.open(CACHE)).put(peticion, respuesta)
}

addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
  const red = () =>
    fetch(request).then((r) => {
      e.waitUntil(guardar(request, r.clone()))
      return r
    })
  if (request.mode === 'navigate') {
    // Primero la red, para recibir versiones nuevas; sin internet, la copia guardada.
    e.respondWith(red().catch(async () => (await caches.match('./', { ignoreSearch: true })) || Response.error()))
  } else {
    e.respondWith(caches.match(request).then((r) => r || red()))
  }
})
