import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const source = fileURLToPath(new URL("../art-src/", import.meta.url));
const output = fileURLToPath(new URL("../public/media/art/", import.meta.url));

// In the two original 1024px drawings a whisker touches the wand, enclosing
// a white gap. Limit the extra matte to that gap without seeding a flood inside.
const wandGaps = {
  "mimi-idle": [250, 475, 389, 591],
  "mimi-cheer": [272, 463, 306, 505],
};

function backgroundMask(rgba, width, height, name) {
  const size = width * height;
  const white = new Uint8Array(size);
  const background = new Uint8Array(size);
  const queue = new Uint32Array(size);
  let tail = 0;

  for (let i = 0; i < size; i++) {
    const p = 4 * i;
    if (Math.min(rgba[p], rgba[p + 1], rgba[p + 2]) < 238) continue;
    white[i] = 1;
    const x = i % width;
    if (i < width || i >= size - width || x === 0 || x === width - 1) {
      background[i] = 1;
      queue[tail++] = i;
    }
  }

  function visit(from, to) {
    if (!white[to] || background[to]) return;
    const dr = rgba[4 * from] - rgba[4 * to];
    const dg = rgba[4 * from + 1] - rgba[4 * to + 1];
    const db = rgba[4 * from + 2] - rgba[4 * to + 2];
    if (dr * dr + dg * dg + db * db >= 18 ** 2) return;
    background[to] = 1;
    queue[tail++] = to;
  }

  // Only flood from the four sides. Enclosed whites such as eyes stay opaque.
  for (let head = 0; head < tail; head++) {
    const i = queue[head];
    if (i % width > 0) visit(i, i - 1);
    if (i % width < width - 1) visit(i, i + 1);
    if (i >= width) visit(i, i - width);
    if (i < size - width) visit(i, i + width);
  }

  if (width === 1024 && height === 1024 && wandGaps[name]) {
    const [left, top, right, bottom] = wandGaps[name];
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        const i = y * width + x;
        if (white[i]) background[i] = 1;
      }
    }
  }
  return background;
}

function removeBackground(rgba, width, height, name) {
  const background = backgroundMask(rgba, width, height, name);
  for (let i = 0; i < background.length; i++) {
    const p = 4 * i;
    if (background[i]) {
      rgba.fill(0, p, p + 4);
      continue;
    }

    // Feather only the first foreground pixel and remove the white matte
    // from its RGB channels before scaling the transparent sprite.
    const x = i % width;
    const edge = background[i - width] || background[i + width] ||
      (x > 0 && (background[i - 1] || background[i - width - 1] || background[i + width - 1])) ||
      (x < width - 1 && (background[i + 1] || background[i - width + 1] || background[i + width + 1]));
    if (!edge) continue;

    const min = Math.min(rgba[p], rgba[p + 1], rgba[p + 2]);
    const alpha = Math.min(1, (255 - min) / 200);
    rgba[p + 3] = Math.round(255 * alpha);
    if (alpha === 0) continue;
    for (let c = p; c < p + 3; c++) {
      rgba[c] = Math.round(255 - (255 - rgba[c]) / alpha);
    }
  }
}

async function sprite(image, name) {
  const { data, info } = await image.toColourspace("srgb").ensureAlpha()
    .raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  removeBackground(data, width, height, name);
  return sharp(data, { raw: { width, height, channels } })
    .trim({ background: "transparent", threshold: 1, lineArt: true })
    .resize(640, 640, { fit: "inside" })
    .webp({ quality: 85 });
}

const files = (await readdir(source)).filter(name => /\.jpg$/i.test(name)).sort();
if (!files.length) throw new Error("No JPEGs found in art-src/");
await mkdir(output, { recursive: true });
for (const file of files) {
  const name = path.parse(file).name;
  const image = sharp(path.join(source, file));
  const result = /^(mimi|monster)-/.test(name)
    ? await sprite(image, name)
    : image.resize({ width: 1920, withoutEnlargement: true }).webp({ quality: 80 });
  const { width, height, size } = await result.toFile(path.join(output, name + ".webp"));
  console.log(`${name}.webp  ${width}×${height}  ${size} bytes`);
}
