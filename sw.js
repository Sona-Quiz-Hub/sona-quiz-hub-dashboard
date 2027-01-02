const CACHE_NAME = "sona-quiz-hub-v36";
const CORE_ASSETS = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("message", (event) => {
  if (event && event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const reqUrl = new URL(event.request.url);
  if (/\/OmniQuiz-Multilang(\.html)?$/i.test(reqUrl.pathname)) {
    event.respondWith(withHomeButton(event.request));
    return;
  }
  if (reqUrl.pathname.endsWith(".html") || reqUrl.pathname.endsWith("/")) {
    event.respondWith(
      fetch(event.request, { cache: "no-store" })
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
          return response;
        })
        .catch(() => caches.match(event.request).then((cached) => cached || caches.match("./index.html")))
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});

const HOME_BTN = '<a id="sqhHomeBtn" href="./index.html" style="position:fixed;left:12px;bottom:12px;z-index:2147483647;padding:10px 16px;border-radius:999px;background:#f59e0b;color:#0f172a;font:800 15px system-ui;text-decoration:none;border:2px solid #fde047">\u{1F3E0} Home</a>';

async function withHomeButton(request) {
  let response;
  try {
    response = await fetch(request.url, { cache: "no-store" });
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request.url, response.clone());
    }
  } catch (e) {
    response = await caches.match(request.url);
  }
  if (!response) return Response.error();
  if (!response.ok) return response;
  let html = await response.text();
  if (!html.includes('id="sqhHomeBtn"')) {
    const i = html.lastIndexOf("</body>");
    html = i < 0 ? html + HOME_BTN : html.slice(0, i) + HOME_BTN + html.slice(i);
  }
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
