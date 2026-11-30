// Service worker: lets the app open without internet.
// OWNER: Member 3
// Network first (so teammates always see fresh code), cache as the offline fallback.
const CACHE = "voice-rescue-v1";
const SHELL = [
  "./", "./index.html", "./styles.css", "./manifest.json",
  "./js/main.js", "./js/state.js", "./js/lines.js", "./js/keywords.js", "./js/speak.js", "./js/speech.js",
  "./js/ui.js", "./js/simulator.js", "./js/location.js", "./js/hospitals.js", "./js/alerts.js", "./js/voicenote.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match("./index.html")))
  );
});
