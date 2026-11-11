import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Wishwreath",
    short_name: "Wishwreath",
    description: "Private Christmas gift lists for your family.",
    start_url: "/circles",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0f2b23",
    theme_color: "#0f2b23",
    icons: [
      { src: "/pwa/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/pwa/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/pwa/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
