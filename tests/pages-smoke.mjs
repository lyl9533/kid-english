import assert from "node:assert/strict";
import { access, readFile, readdir, stat } from "node:fs/promises";
import { gzipSync } from "node:zlib";
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const html = await readFile("out/index.html", "utf8");
assert.match(html, /七七趣味英语/);
assert.match(html, /守护家园大冒险/);
assert.ok(html.includes(base + "/media/art/home-scene.webp"));
assert.ok(html.includes(base + "/media/art/mimi-cheer.webp"));
await assert.rejects(access("out/api"), { code: "ENOENT" });
const paths = new Set();
function include(url) {
  if (url.startsWith("data:") || url.startsWith("#")) return;
  assert.ok(
    url.startsWith(base + "/") && !url.startsWith("//"),
    "资源路径不正确 " + url,
  );
  const path = url.slice(base.length).split(/[?#]/)[0];
  if (path !== "/") paths.add(path);
}
for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) include(url);
for (const [, url] of html.matchAll(
  /url\((?:&quot;|")?([^"&()]+)(?:&quot;|")?\)/g,
))
  include(url);
let js = 0;
for (const path of paths) {
  const data = await readFile("out" + path);
  if (path.endsWith(".js")) js += gzipSync(data).length;
  if (path.endsWith(".css"))
    for (const [, url] of data
      .toString()
      .matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      if (url.startsWith("/")) include(url);
      else if (!url.startsWith("data:"))
        include(new URL(url, "https://local.invalid" + base + path).pathname);
    }
}
assert.ok(js > 0 && js < 250 * 1024, "首屏脚本超出预算 " + js);
const art = await readdir("public/media/art");
assert.ok(art.length >= 15);
for (const file of art) {
  assert.ok(file.endsWith(".webp"));
  const path = "/media/art/" + file;
  assert.deepEqual(
    await readFile("out" + path),
    await readFile("public" + path),
  );
  assert.ok(
    (await stat("out" + path)).size < 350 * 1024,
    file + " 超出图片预算",
  );
}
const clips = JSON.parse(
  await readFile("out/media/voice/v2/manifest.json", "utf8"),
);
for (const clip of clips)
  assert.equal((await stat("out" + clip.file)).size, clip.bytes);
console.log(
  "Verified",
  base || "/",
  paths.size,
  "page assets,",
  art.length,
  "illustrations,",
  clips.length,
  "clips. Initial JS gzip",
  js,
  "bytes.",
);
