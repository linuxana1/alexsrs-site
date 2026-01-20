const CACHE = "alexs-cache-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./app.css",
  "./app.js",
  "./manifest.webmanifest",
  "./data/lessons_ar.json",
  "./assets/dragon.jpg"
];

self.addEventListener("install", (e)=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)));
});

self.addEventListener("fetch", (e)=>{
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request))
  );
});
