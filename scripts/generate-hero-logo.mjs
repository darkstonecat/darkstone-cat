#!/usr/bin/env node
// ---------------------------------------------------------------------------
// One-time script: encodes the home hero logo into the static AVIF and WebP
// variants listed in src/lib/hero-logo.ts (HERO_LOGO_WIDTHS).
// Re-run it only when public/images/darkstone_logo_768px.webp changes:
//   node scripts/generate-hero-logo.mjs
// ---------------------------------------------------------------------------

import { mkdirSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = resolve(ROOT, "public/images/darkstone_logo_768px.webp");
const OUT_DIR = resolve(ROOT, "public/images/hero-logo");
const WIDTHS = [384, 640, 768];

mkdirSync(OUT_DIR, { recursive: true });
for (const width of WIDTHS) {
  const base = sharp(SOURCE).resize(width);
  const avif = await base.clone().avif({ quality: 60, effort: 9 }).toFile(resolve(OUT_DIR, `logo-${width}.avif`));
  const webp = await base
    .clone()
    .webp({ quality: 75, alphaQuality: 60, effort: 6 })
    .toFile(resolve(OUT_DIR, `logo-${width}.webp`));
  console.log(`logo-${width}: avif ${avif.size} B, webp ${webp.size} B`);
}
