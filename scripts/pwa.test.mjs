import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import vm from "node:vm";
const code = await readFile("dist/sw.js", "utf8");
const manifest = JSON.parse(
  await readFile("dist/manifest.webmanifest", "utf8"),
);
test("manifest and all offline shell resources exist", async () => {
  assert.equal(manifest.name, "Growly");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "/");
  for (const size of ["192x192", "512x512"])
    assert(manifest.icons.some((i) => i.sizes === size));
  assert(manifest.icons.some((i) => i.purpose === "maskable"));
  const paths = JSON.parse(code.match(/const FILES=(.*);/)[1]);
  assert(paths.some((p) => p.endsWith(".js")));
  assert(paths.some((p) => p.endsWith(".css")));
  for (const p of paths) {
    assert(!p.includes("qa-"));
    await access("dist" + p);
  }
});
test("offline navigation and assets use cache; activation only removes old Growly shells", async () => {
  const handlers = {},
    stores = new Map([
      ["growly-shell-old", new Map()],
      ["unrelated-app", new Map()],
    ]);
  const caches = {
    keys: async () => [...stores.keys()],
    delete: async (k) => stores.delete(k),
    open: async (k) => {
      if (!stores.has(k)) stores.set(k, new Map());
      const m = stores.get(k);
      return {
        addAll: async (paths) => {
          for (const p of paths) m.set(p, { url: p });
        },
        match: async (p) => m.get(p),
      };
    },
  };
  let claimed = false;
  vm.runInNewContext(code, {
    URL,
    caches,
    fetch: () => {
      throw Error("offline");
    },
    self: {
      location: { origin: "https://growly.test" },
      clients: {
        claim: async () => {
          claimed = true;
        },
      },
      addEventListener: (type, fn) => (handlers[type] = fn),
    },
  });
  let pending;
  handlers.install({ waitUntil: (p) => (pending = p) });
  await pending;
  handlers.activate({ waitUntil: (p) => (pending = p) });
  await pending;
  assert(claimed);
  assert(!stores.has("growly-shell-old"));
  assert(stores.has("unrelated-app"));
  let response;
  handlers.fetch({
    request: { method: "GET", mode: "navigate", url: "https://growly.test/" },
    respondWith: (p) => (response = p),
  });
  assert.equal((await response).url, "/index.html");
  handlers.fetch({
    request: { method: "GET", url: "https://growly.test/icons/icon-192.png" },
    respondWith: (p) => (response = p),
  });
  assert.equal((await response).url, "/icons/icon-192.png");
  assert(!code.includes("skipWaiting"));
  assert(!code.includes("reload("));
});
