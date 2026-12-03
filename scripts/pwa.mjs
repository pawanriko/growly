import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
async function files(dir) {
  return (
    await Promise.all(
      (await readdir(dir, { withFileTypes: true })).map((e) =>
        e.isDirectory() ? files(`${dir}/${e.name}`) : `${dir}/${e.name}`,
      ),
    )
  ).flat();
}
const paths = (await files("dist")).filter((p) => !p.endsWith("/sw.js")).sort();
const hash = createHash("sha256");
for (const p of paths) hash.update(await readFile(p));
const version = hash.digest("hex").slice(0, 16);
const urls = paths.map((p) => "/" + p.slice(5));
await writeFile(
  "dist/sw.js",
  `const CACHE='growly-shell-${version}';
const FILES=${JSON.stringify(urls)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
// Waiting workers activate when all old tabs close, keeping each open session consistent.
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('growly-shell-')&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const url=new URL(e.request.url);if(['https://fonts.googleapis.com','https://fonts.gstatic.com'].includes(url.origin)){e.respondWith(caches.open('growly-fonts-v1').then(async c=>{const cached=await c.match(e.request);if(cached)return cached;const response=await fetch(e.request);if(response.ok||response.type==='opaque')await c.put(e.request,response.clone());return response;}));return;}if(url.origin!==self.location.origin)return;if(e.request.mode==='navigate'){e.respondWith(caches.open(CACHE).then(c=>c.match('/index.html')).then(r=>r||fetch(e.request)));return;}if(FILES.includes(url.pathname))e.respondWith(caches.open(CACHE).then(c=>c.match(url.pathname)).then(r=>r||fetch(e.request)));});
`,
);
console.log("PWA shell:", urls.length, "files, version", version);
