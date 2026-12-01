const CACHE = "nexus265-v2";
const HOME_URL = new URL("/", self.location.origin).toString();
const MANIFEST_URL = new URL("/manifest.webmanifest", self.location.origin).toString();

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith("nexus265-") && key !== CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Only handle same-origin GET requests. Let APIs, Next.js assets, RSC
  // payloads, uploads, and third-party resources use the normal network path.
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/_next/")
  ) {
    return;
  }

  // HTML must be network-first so a deployment cannot leave visitors with
  // markup that references JavaScript/CSS chunks from an older deployment.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (url.pathname === "/" && response.ok) {
            const cache = await caches.open(CACHE);
            await cache.put(HOME_URL, response.clone());
          }
          return response;
        } catch (error) {
          // Only the public homepage is an offline fallback. Never serve
          // cached admin, login, or other potentially private pages.
          if (url.pathname === "/") {
            const cachedHome = await caches.match(HOME_URL);
            if (cachedHome) return cachedHome;
          }
          throw error;
        }
      })()
    );
    return;
  }

  // Keep the web app manifest fresh, with a cached copy only as an
  // offline fallback. Other resources are deliberately not runtime-cached.
  if (url.pathname === "/manifest.webmanifest") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok) {
            const cache = await caches.open(CACHE);
            await cache.put(MANIFEST_URL, response.clone());
          }
          return response;
        } catch (error) {
          const cachedManifest = await caches.match(MANIFEST_URL);
          if (cachedManifest) return cachedManifest;
          throw error;
        }
      })()
    );
  }
});

// Notification click → open admin chat
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = event.notification.data?.url || "/admin/chat";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if (client.url.includes("/admin") && "focus" in client) {
          client.postMessage({ type: "OPEN_CHAT", sessionId: event.notification.data?.sessionId });
          return client.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(target);
    })
  );
});

// Allow page to show notification via SW (works better when tab is in background)
self.addEventListener("message", (event) => {
  if (event.data?.type === "SHOW_NOTIFICATION") {
    const { title, body, sessionId } = event.data;
    self.registration.showNotification(title || "New chat message", {
      body: body || "Someone needs help",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: sessionId || "nexus265-chat",
      renotify: true,
      requireInteraction: true,
      data: { url: "/admin/chat", sessionId },
      vibrate: [400, 200, 400, 200, 400, 200, 800],
    });
  }
});
