import type { MetadataRoute } from "next";

// Web app manifest: name, colours and icons used when a visitor adds the site to a
// phone home screen. One manifest for every locale, in Catalan (the default locale).
// Icons are built by scripts/generate-app-icons.mjs.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Darkstone Catalunya",
    short_name: "Darkstone",
    description: "Associació de jocs de taula i rol a Terrassa",
    lang: "ca",
    start_url: "/",
    display: "browser",
    background_color: "#EEE8DC",
    theme_color: "#1C1917",
    icons: [
      { src: "/images/app-icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/images/app-icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/images/app-icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
