"use strict";
// Zyveriq v15 : purge des anciens caches et stratégie réseau prioritaire pour éviter les anciennes ressources sur PWA.
const CACHE_NAME = "zyveriq-public-v21";
const CORE_URLS = [
  "./",
  "./index.html",
  "./methode.html",
  "./documentaire-test.html",
  "./offline.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./logo.svg",
  "./zyveriq.css",
  "./articles.json",
  "./atelier.html",
  "./editeur.html",
  "./espace.html",
  "./compte.html",
  "./communaute.html",
  "./confidentialite.html",
  "./fonctionnement.html",
  "./conditions.html",
  "./regles-communaute.html",
  "./securite.html",
  "./region.html",
  "./auth-guard.js",
  "./documentaire-test.json",
  "./data/agents.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.allSettled(
        CORE_URLS.map(async (path) => {
          const response = await fetch(path, { cache: "reload" });
          if (response.ok) await cache.put(path, response);
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter(
            (name) =>
              (name.startsWith("nexora-public-") ||
                name.startsWith("zyveriq-public-")) &&
              name !== CACHE_NAME,
          )
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (
    request.method !== "GET" ||
    new URL(request.url).origin !== self.location.origin
  )
    return;

  // Les requêtes Range renvoient souvent HTTP 206 ; Cache API ne peut pas les stocker.
  if (request.headers.has("range")) {
    event.respondWith(fetch(request));
    return;
  }

  const path = new URL(request.url).pathname.toLowerCase();
  // Ne jamais mettre les gros médias ni les fichiers privés en cache.
  // Ne pas mettre en cache les médias lourds.\n if ([".mp3", ".mp4", ".webm", ".m4a", ".ogg", ".wav"].some(ext => path.endsWith(ext))) return;
  if (path.includes("/.laboratoire_prive/")) return;

  // Réseau prioritaire pour HTML, CSS, JavaScript, JSON et autres ressources.
  // Le cache ne sert que de secours hors ligne : une visite connectée reçoit la version publiée.
  event.respondWith(
    (async () => {
      try {
        const response = await fetch(request, { cache: "no-store" });
        if (response.ok && response.type !== "opaque") {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (_) {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === "navigate") {
          return (
            (await caches.match("./offline.html")) ||
            new Response("Zyveriq est hors ligne.", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            })
          );
        }
        return new Response("", { status: 504, statusText: "Offline" });
      }
    })(),
  );
});
