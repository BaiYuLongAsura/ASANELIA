const CACHE_NAME = "asanelia-v11";

const APP_FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./config.js",
    "./script.js",
    "./manifest.json",
    "./assets/icons/asanelia-icon.png",
    "./assets/images/asanelia-world.png",
    "./assets/images/birthday-opening-bg.png",
    "./assets/images/birthday-tree-portal.png",
    "./assets/images/portal-ornate-frame.png",
    "./assets/images/celestial-white-dragon.png"
];

// INSTALL
self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(APP_FILES))
            .then(() => self.skipWaiting())
    );
});

// ACTIVATE
self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => {
                return Promise.all(
                    keys
                        .filter((key) => {
                            return (
                                key.startsWith("asanelia-") &&
                                key !== CACHE_NAME
                            );
                        })
                        .map((key) => caches.delete(key))
                );
            })
            .then(() => self.clients.claim())
    );
});

// FETCH
self.addEventListener("fetch", (event) => {
    if (event.request.method !== "GET") {
        return;
    }

    const requestUrl = new URL(event.request.url);

    if (requestUrl.origin !== self.location.origin) {
        return;
    }

    // PAGE NAVIGATION
    if (event.request.mode === "navigate") {
        event.respondWith(
            fetch(event.request)
                .then((response) => {
                    if (response.ok) {
                        const copy = response.clone();

                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put("./index.html", copy);
                        });
                    }

                    return response;
                })
                .catch(() => {
                    return caches.match("./index.html");
                })
        );

        return;
    }

    // OTHER FILES
    event.respondWith(
        caches.match(event.request)
            .then((cached) => {
                if (cached) {
                    return cached;
                }

                return fetch(event.request)
                    .then((response) => {
                        if (response.ok) {
                            const copy = response.clone();

                            caches.open(CACHE_NAME).then((cache) => {
                                cache.put(event.request, copy);
                            });
                        }

                        return response;
                    });
            })
    );
});