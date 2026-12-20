/* ampCAP service worker: immediate updates, Web Push delivery, notification focus.
 *
 * This worker never caches or intercepts responses. Every page, asset, and API
 * request goes directly to the network so app data is never served stale.
 */

self.addEventListener("install", () => {
  // Activate this version immediately instead of waiting for all tabs to close.
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  // Take control of open pages so the client can reload once onto the new build.
  event.waitUntil(self.clients.claim());
});

// A fetch handler keeps the worker eligible for install prompts. No respondWith
// and no Cache Storage: browser requests pass through to the network unchanged.
self.addEventListener("fetch", () => {});

self.addEventListener("push", (event) => {
  let payload = {
    title: "ampCAP",
    body: "Projected use crossed a threshold this cycle.",
    tag: "ampcap-threshold",
    url: "/dashboard",
  };

  if (event.data) {
    try {
      const data = event.data.json();
      if (data && typeof data === "object") {
        payload = {
          title: typeof data.title === "string" ? data.title : payload.title,
          body: typeof data.body === "string" ? data.body : payload.body,
          tag: typeof data.tag === "string" ? data.tag : payload.tag,
          url: typeof data.url === "string" ? data.url : payload.url,
        };
      }
    } catch {
      // Keep the plain fallback text if the payload is not JSON.
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      tag: payload.tag,
      renotify: false,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      data: { url: payload.url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/dashboard", self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url === target && "focus" in client) {
          return client.focus();
        }
      }
      return self.clients.openWindow(target);
    }),
  );
});
