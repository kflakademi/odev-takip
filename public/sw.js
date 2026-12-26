// KFL Ödev Takip service worker: yalnızca bildirimleri gösterir ve dokununca ilgili sayfayı açar.
// Sayfa önbelleğe alınmaz (çevrimdışı mod yok); böylece her zaman güncel veri gösterilir.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let veri = {};
  try {
    veri = event.data ? event.data.json() : {};
  } catch {
    veri = { govde: event.data ? event.data.text() : "" };
  }
  const baslik = typeof veri.baslik === "string" && veri.baslik ? veri.baslik : "KFL Ödev Takip";
  event.waitUntil(
    self.registration.showNotification(baslik, {
      body: typeof veri.govde === "string" ? veri.govde : "",
      icon: "/icon-192.png",
      lang: "tr",
      tag: typeof veri.tag === "string" ? veri.tag : undefined,
      data: { url: typeof veri.url === "string" ? veri.url : "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const hedef = new URL(event.notification.data?.url || "/", self.location.origin);
  // Yalnızca bu sitenin sayfaları açılır.
  if (hedef.origin !== self.location.origin) return;

  event.waitUntil(
    (async () => {
      const pencereler = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const pencere of pencereler) {
        if (new URL(pencere.url).origin !== hedef.origin) continue;
        try {
          await pencere.focus();
          await pencere.navigate(hedef.href);
          return;
        } catch {
          // Bu sekme yönlendirilemiyorsa yeni pencere açılır.
        }
      }
      await self.clients.openWindow(hedef.href);
    })(),
  );
});
