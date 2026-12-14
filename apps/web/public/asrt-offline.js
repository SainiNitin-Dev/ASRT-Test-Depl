const offlinePage = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>ASRT is offline</title>
<style>
  * { box-sizing: border-box }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 16px; background: #141415; color: #f4f4f1; font: 1rem/1.6 system-ui, sans-serif }
  main { width: min(100%, 448px); padding: clamp(20px, 6vw, 32px); border: 1px solid #3b3b3d; border-radius: 12px; background: #1b1b1d }
  main::before { content: ""; display: block; width: 32px; height: 2px; background: #e10600 }
  h1 { margin: 16px 0 8px; font-size: 1.75rem; font-weight: 600; line-height: 1.2 }
  p { margin: 0 0 20px; color: #b4b4b9 }
  a { display: inline-flex; min-height: 44px; align-items: center; padding: 8px 16px; border-radius: 8px; background: #f4f4f1; color: #141415; text-decoration: none; font-weight: 600 }
  a:hover { background: #dededb }
  a:active { background: #c5c5c2 }
  a:focus-visible { outline: 2px solid #f4f4f1; outline-offset: 3px }
</style>
<main>
  <h1>ASRT is offline</h1>
  <p>This page couldn’t reach ASRT. Check your connection, then try again.</p>
  <a href="">Try again</a>
</main>
</html>`;

self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.mode !== "navigate" || request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname === "/api" || url.pathname.startsWith("/api/")) return;

  event.respondWith(fetch(request).catch(() => new Response(offlinePage, {
    status: 503,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  })));
});
