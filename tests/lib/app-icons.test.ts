import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import sharp from "sharp";
import manifest from "@/app/manifest";

const ROOT = process.cwd();

async function meta(file: string) {
  return sharp(join(ROOT, file)).metadata();
}

/** True when every pixel is fully opaque (iOS paints transparent areas black). */
async function isOpaque(file: string) {
  const { data, info } = await sharp(join(ROOT, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = info.channels - 1; i < data.length; i += info.channels) {
    if (data[i] !== 255) return false;
  }
  return true;
}

describe("app icons", () => {
  it("has a large square icon for browsers and search results", async () => {
    const m = await meta("src/app/icon.png");
    expect(m.format).toBe("png");
    expect(m.width).toBe(512);
    expect(m.height).toBe(512);
  });

  it("has an opaque 180x180 apple-touch-icon", async () => {
    const m = await meta("src/app/apple-icon.png");
    expect([m.width, m.height]).toEqual([180, 180]);
    expect(await isOpaque("src/app/apple-icon.png")).toBe(true);
  });

  it("keeps the favicon at the app root", () => {
    expect(existsSync(join(ROOT, "src/app/favicon.ico"))).toBe(true);
  });
});

describe("manifest", () => {
  const m = manifest();

  it("names the association and uses the brand colours", () => {
    expect(m.name).toBe("Darkstone Catalunya");
    expect(m.start_url).toBe("/");
    expect(m.background_color).toBe("#EEE8DC");
    expect(m.theme_color).toBe("#1C1917");
  });

  it("lists icons that exist with the declared size", async () => {
    expect(m.icons?.length).toBeGreaterThan(0);
    for (const icon of m.icons ?? []) {
      const file = join("public", icon.src);
      expect(existsSync(join(ROOT, file)), file).toBe(true);
      const { width, height } = await meta(file);
      expect(`${width}x${height}`).toBe(icon.sizes);
    }
  });

  it("offers a 192 and a 512 icon, and an opaque maskable one", async () => {
    const icons = m.icons ?? [];
    expect(icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
    const maskable = icons.find((i) => i.purpose === "maskable");
    expect(maskable).toBeDefined();
    expect(await isOpaque(join("public", maskable!.src))).toBe(true);
  });
});
