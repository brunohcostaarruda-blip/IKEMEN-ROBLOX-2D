/* Persistent cache for the IKEMEN Web build.
 * Range requests are cached individually because the engine streams content.zip.
 */
"use strict";

const CACHE_NAME = "ikemen-web-cache-v3";
const RANGE_PARAM = "__ikemen_cached_range";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("ikemen-web-cache-") && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

function rangeKey(request, range) {
  const url = new URL(request.url);
  url.searchParams.set(RANGE_PARAM, range);
  return new Request(url.toString(), { method: "GET" });
}

function makePartial(bytes, original) {
  const headers = new Headers();
  for (const name of ["Content-Type", "Content-Encoding", "Accept-Ranges", "Content-Range"]) {
    const value = original.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("Content-Length", String(bytes.byteLength));
  const contentRange = original.headers.get("Content-Range");
  if (contentRange) {
    return new Response(bytes, { status: 206, statusText: "Partial Content", headers });
  }
  return new Response(bytes, { status: 200, headers });
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  const url = new URL(request.url);
  if (url.pathname.endsWith("/service-worker.js")) return;

  // Keep the HTML fresh so new deployments and fixes are picked up.
  if (url.pathname.endsWith("/") || url.pathname.endsWith("/index.html") || url.pathname.endsWith("/version.txt")) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok && !request.headers.has("Range")) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        const cached = await caches.match(request);
        if (cached) return cached;
        throw error;
      }
    })());
    return;
  }

  const range = request.headers.get("Range");
  if (range && url.pathname.endsWith("/content.zip")) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const key = rangeKey(request, range);
      const cached = await cache.match(key);
      if (cached) {
        const bytes = await cached.arrayBuffer();
        const headers = new Headers(cached.headers);
        headers.set("Content-Range", cached.headers.get("x-original-content-range") || "");
        return new Response(bytes, { status: 206, statusText: "Partial Content", headers });
      }

      const response = await fetch(request);
      if (response.status === 206) {
        const bytes = await response.arrayBuffer();
        const storedHeaders = new Headers();
        for (const name of ["Content-Type", "Content-Encoding", "Accept-Ranges"]) {
          const value = response.headers.get(name);
          if (value) storedHeaders.set(name, value);
        }
        const contentRange = response.headers.get("Content-Range");
        if (contentRange) storedHeaders.set("x-original-content-range", contentRange);
        await cache.put(key, new Response(bytes, { status: 200, headers: storedHeaders }));
        return makePartial(bytes, response);
      }
      // If the host ignores Range and sends the full archive, cache that full
      // response and let the caller continue with the server's response.
      if (response.ok) await cache.put(request.url, response.clone());
      return response;
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  })());
});
