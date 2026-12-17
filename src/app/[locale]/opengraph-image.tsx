import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import ca from "@/messages/ca.json";
import es from "@/messages/es.json";
import en from "@/messages/en.json";

// Share image (WhatsApp, Telegram, social networks, search results): the home hero
// on its beige background. Every asset is read from disk at build time; fetching
// the logo from the live site left the production image without it.

const HERO = { ca: ca.hero, es: es.hero, en: en.hero } as const;
type OgLocale = keyof typeof HERO;

const ALT: Record<OgLocale, string> = {
  ca: "Darkstone Catalunya — Jocs de taula i rol a Terrassa",
  es: "Darkstone Catalunya — Juegos de mesa y rol en Terrassa",
  en: "Darkstone Catalunya — Board games & RPG in Terrassa",
};

const BEIGE = "#EEE8DC";
const STONE = "#1C1917";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function toLocale(locale: string): OgLocale {
  return locale in HERO ? (locale as OgLocale) : "ca";
}

const assets = (file: string) => readFile(join(process.cwd(), "src/assets/og", file));

export async function generateImageMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return [{ id: "og", alt: ALT[toLocale(locale)], size, contentType }];
}

export default async function OgImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const hero = HERO[toLocale(locale)];
  const [logo, black, light] = await Promise.all([
    assets("logo.png"),
    assets("Geist-Black.ttf"),
    assets("Geist-Light.ttf"),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: BEIGE,
          color: STONE,
          fontFamily: "Geist",
          textAlign: "center",
          padding: "0 80px",
        }}
      >
        <img src={`data:image/png;base64,${logo.toString("base64")}`} alt="" width={250} height={250} />
        <div style={{ marginTop: 20, fontSize: 76, fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 1 }}>
          Darkstone Catalunya
        </div>
        <div style={{ marginTop: 22, fontSize: 36, fontWeight: 300, opacity: 0.65 }}>{hero.tagline}</div>
        <div style={{ marginTop: 18, maxWidth: 900, fontSize: 24, fontWeight: 300, lineHeight: 1.35, opacity: 0.65 }}>
          {hero.description}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Geist", data: black, style: "normal", weight: 900 },
        { name: "Geist", data: light, style: "normal", weight: 300 },
      ],
    }
  );
}
