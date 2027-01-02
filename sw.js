const CACHE_NAME = "sona-quiz-hub-v38";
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

const HOME_BTN = `<a id="sqhHomeBtn" href="./index.html" title="Home" aria-label="Home" style="position:fixed;left:4px;top:4px;z-index:2147483647;display:inline-flex;flex:0 0 auto;align-items:center;justify-content:center;box-sizing:border-box;width:32px;height:32px;border-radius:50%;background:#f59e0b;border:2px solid #fde047;font-size:16px;line-height:1;text-decoration:none">\u{1F3E0}</a><script>(function(){
function place(){
  var h=document.getElementById("sqhHomeBtn");
  var plus=[].find.call(document.querySelectorAll("button,a,[role=button]"),function(e){return /^(\\+|\u2795|\u271A|\uFF0B)\uFE0F?$/.test(e.textContent.trim())&&e.offsetWidth>0});
  if(!h||!plus)return;
  var row=plus.parentNode,before=row.offsetHeight,size=Math.min(plus.offsetHeight,52)+"px";
  h.style.position="static";h.style.width=h.style.height=size;h.style.fontSize="22px";h.style.marginRight="6px";
  row.insertBefore(h,plus);
  if(row.offsetHeight>before+4||row.scrollWidth>row.clientWidth+2){
    h.style.width=h.style.height="34px";h.style.fontSize="17px";h.style.marginRight="0";
    if(row.offsetHeight>before+4||row.scrollWidth>row.clientWidth+2){h.style.position="fixed";document.body.appendChild(h)}
  }
}
if(document.readyState==="complete")place();else window.addEventListener("load",place);
})();<\/script>`;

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
