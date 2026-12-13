/* Service worker لحاسبة قطاعات السرايا — يخلي التطبيق يفتح من غير إنترنت.
   الاستراتيجية: الشبكة الأول للصفحة (عشان التحديثات توصل)، ولو مفيش شبكة
   يفتح آخر نسخة محفوظة. الملفات الثابتة: من الكاش الأول.
   أي تعديل في index.html محتاج ترفع sw.js معاه (أو تزود رقم CACHE) عشان
   الأجهزة تاخد النسخة الجديدة. */
const CACHE = "saraya-2026-12-13-1";
const ASSETS = ["./", "index.html", "manifest.webmanifest"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.allSettled(ASSETS.map((a) => c.add(new Request(a, { cache: "reload" })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf("saraya-") === 0 && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== location.origin) return;

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true })
            .then((hit) => hit || caches.match("index.html") || caches.match("./"))
            .then((hit) => hit || new Response("<h1>التطبيق مش محفوظ على الجهاز ده لسه</h1>", { headers: { "Content-Type": "text/html; charset=utf-8" }, status: 200 }))
        )
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => hit);
    })
  );
});
