import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import sharp from "sharp";
import OgImage, { generateImageMetadata, size } from "@/app/[locale]/opengraph-image";

const BEIGE = { r: 0xee, g: 0xe8, b: 0xdc };

async function render(locale: string) {
  const res = await OgImage({ params: Promise.resolve({ locale }) });
  const png = Buffer.from(await res.arrayBuffer());
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const pixel = (x: number, y: number) => {
    const i = (y * info.width + x) * info.channels;
    return { r: data[i], g: data[i + 1], b: data[i + 2] };
  };
  return { res, info, pixel };
}

describe("opengraph-image", () => {
  // The image must not depend on the network: a self-fetch of the logo failed in production.
  beforeAll(() => {
    vi.stubGlobal("fetch", () => Promise.reject(new Error("network disabled in this test")));
  });
  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it("renders a 1200x630 PNG on the beige home background", async () => {
    const { res, info, pixel } = await render("ca");
    expect(res.headers.get("content-type")).toBe("image/png");
    expect({ width: info.width, height: info.height }).toEqual(size);
    expect(pixel(10, 10)).toEqual(BEIGE);
    expect(pixel(1190, 620)).toEqual(BEIGE);
  }, 30_000);

  it("draws the logo without fetching it", async () => {
    const { pixel } = await render("ca");
    // Scan the logo column above the title: some pixels must differ from the background.
    let painted = 0;
    for (let y = 40; y < 280; y += 4) {
      const p = pixel(600, y);
      if (Math.abs(p.r - BEIGE.r) + Math.abs(p.g - BEIGE.g) + Math.abs(p.b - BEIGE.b) > 60) painted++;
    }
    expect(painted).toBeGreaterThan(10);
  }, 30_000);

  it.each(["es", "en", "xx"])("renders for locale %s", async (locale) => {
    const { info } = await render(locale);
    expect(info.width).toBe(1200);
  }, 30_000);

  it("keeps a localised alt text", async () => {
    const [ca] = await generateImageMetadata({ params: Promise.resolve({ locale: "ca" }) });
    const [en] = await generateImageMetadata({ params: Promise.resolve({ locale: "en" }) });
    expect(ca.alt).toContain("Terrassa");
    expect(en.alt).toContain("Board games");
  });
});
