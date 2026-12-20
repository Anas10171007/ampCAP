import type { MetadataRoute } from "next";
import { PALETTE_BLACK } from "./_lib/theme";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "ampCAP",
    short_name: "ampCAP",
    description: "Forecast household electricity use in kWh.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: PALETTE_BLACK,
    theme_color: PALETTE_BLACK,
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
