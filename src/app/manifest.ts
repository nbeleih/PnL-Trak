import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PnL Trak",
    short_name: "PnL Trak",
    description: "Mobile-first trading journal with an AI analyst.",
    start_url: "/app/dashboard",
    display: "standalone",
    background_color: "#101114",
    theme_color: "#101114",
    icons: [
      { src: "/icon.svg", type: "image/svg+xml", sizes: "any" },
      {
        src: "/icon-192.png",
        type: "image/png",
        sizes: "192x192",
        purpose: "maskable",
      },
      {
        src: "/icon-512.png",
        type: "image/png",
        sizes: "512x512",
        purpose: "maskable",
      },
    ],
  };
}
