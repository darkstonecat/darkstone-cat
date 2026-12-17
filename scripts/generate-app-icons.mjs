#!/usr/bin/env node
// ---------------------------------------------------------------------------
// One-time script: builds the app icons from the logo.
//   src/app/icon.png                      512 px, transparent (browsers, search results)
//   src/app/apple-icon.png                180 px on beige (iOS home screen, iMessage)
//   public/images/app-icons/icon-*.png    manifest icons: 192 / 512 transparent, 512 maskable on beige
// The favicon (src/app/favicon.ico) is kept as is.
// Re-run it only when public/images/darkstone_logo_768px.webp changes:
//   node scripts/generate-app-icons.mjs
// ---------------------------------------------------------------------------

import { mkdirSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = resolve(ROOT, "public/images/darkstone_logo_768px.webp");
const MANIFEST_DIR = resolve(ROOT, "public/images/app-icons");
const BEIGE = { r: 0xee, g: 0xe8, b: 0xdc, alpha: 1 };

/** The logo scaled to `logo` px, centred on a `size` px canvas. */
async function render(size, logo, background, file) {
  const inner = await sharp(SOURCE).resize(logo, logo).png().toBuffer();
  const pad = Math.round((size - logo) / 2);
  let image = sharp({
    create: { width: size, height: size, channels: 4, background: background ?? { r: 0, g: 0, b: 0, alpha: 0 } },
  }).composite([{ input: inner, top: pad, left: pad }]);
  // Opaque icons drop the alpha channel: iOS and Android paint transparency black.
  if (background) image = image.flatten({ background });
  const info = await image.png({ compressionLevel: 9, palette: true, quality: 90, effort: 10 }).toFile(file);
  console.log(`${file.replace(`${ROOT}/`, "")}: ${size}px, ${info.size} B`);
}

mkdirSync(MANIFEST_DIR, { recursive: true });
await render(512, 512, null, resolve(ROOT, "src/app/icon.png"));
// iOS rounds the corners: keep the logo inside them.
await render(180, 150, BEIGE, resolve(ROOT, "src/app/apple-icon.png"));
await render(192, 192, null, resolve(MANIFEST_DIR, "icon-192.png"));
await render(512, 512, null, resolve(MANIFEST_DIR, "icon-512.png"));
// Maskable: Android may crop to a circle of 80 % of the side (410 px); the logo is square,
// so its corners must fit inside that circle: 410 / sqrt(2) = 290 px.
await render(512, 290, BEIGE, resolve(MANIFEST_DIR, "icon-maskable-512.png"));
