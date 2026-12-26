self.addEventListener("push", event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = {}; }
  const title = typeof payload.title === "string" ? payload.title : "Muchera Connect";
  const options = {
    body: typeof payload.body === "string" ? payload.body : "You have a new project update.",
    icon: "/favicon.png",
    badge: "/favicon.png",
    data: { url: typeof payload.url === "string" && payload.url.startsWith("/") ? payload.url : "/projects" },
    tag: typeof payload.tag === "string" ? payload.tag : "muchera-connect-update",
    renotify: false,
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = event.notification.data && typeof event.notification.data.url === "string" ? event.notification.data.url : "/projects";
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if ("focus" in client) { await client.focus(); if ("navigate" in client) await client.navigate(target); return; }
    }
    if (self.clients.openWindow) await self.clients.openWindow(target);
  })());
});
