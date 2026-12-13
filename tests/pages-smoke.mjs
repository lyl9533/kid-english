import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";

const prefix = process.env.NEXT_PUBLIC_BASE_PATH;
assert.ok(prefix, "Specify the GitHub Pages base path");
const html = await readFile("out/index.html", "utf8");
assert.match(html, /七七趣味英语/);
assert.match(html, /小猫的野餐/);
assert.ok(html.includes(prefix + "/media/mimi-cat.webp"));
assert.ok(html.includes(prefix + "/media/castle-picnic.webp"));
await assert.rejects(access("out/api"), { code: "ENOENT" });

const assets = new Set();
for (const [, url] of html.matchAll(/(?:src|href)="(\/[^"]+)"/g)) {
  assert.ok(url.startsWith(prefix + "/"), "Incorrect project path " + url);
  if (url !== prefix + "/") assets.add(url.slice(prefix.length).split("?")[0]);
}
const clips = JSON.parse(await readFile("out/media/voice/v2/manifest.json", "utf8"));
for (const {file} of clips) assets.add(file);
for (const file of assets) await access("out" + file);
console.log("Verified static page paths and " + assets.size + " exported assets.");
