const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");

const worker = fs.readFileSync(path.join(__dirname, "../public/asrt-offline.js"), "utf8");
const page = { mode: "navigate", method: "GET", url: "https://asrt.test/drivers" };

function dispatch(request, fetch) {
  const listeners = {};
  vm.runInNewContext(worker, {
    self: {
      location: { origin: "https://asrt.test" },
      addEventListener: (type, listener) => { listeners[type] = listener; },
    },
    Response,
    URL,
    fetch,
  });
  let result;
  listeners.fetch({ request, respondWith: value => { result = value; } });
  return result;
}

test("passes through a real response and shows a static page only if navigation fails", async () => {
  const notFound = new Response("original page", { status: 404 });
  assert.equal(await dispatch(page, async request => {
    assert.equal(request, page);
    return notFound;
  }), notFound);

  const fallback = await dispatch(page, async () => { throw new TypeError("Offline"); });
  assert.equal(fallback.status, 503);
  assert.equal(fallback.headers.get("cache-control"), "no-store");
  assert.match(await fallback.text(), /ASRT is offline/);
});

test("does not intercept API, mutations, assets or other origins", () => {
  const noFetch = () => assert.fail("The navigation should be left to the browser");
  for (const request of [
    { ...page, url: "https://asrt.test/api" },
    { ...page, url: "https://asrt.test/api/v1/auth" },
    { ...page, method: "POST" },
    { ...page, mode: "cors" },
    { ...page, url: "https://example.com/drivers" },
  ]) {
    assert.equal(dispatch(request, noFetch), undefined);
  }
});
