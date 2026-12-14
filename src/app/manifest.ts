import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pagalba šalia",
    short_name: "Pagalba šalia",
    description: "Kaimynai padeda kaimynams.",
    lang: "lt",
    start_url: "/namai",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fbf6ee",
    theme_color: "#1c5d63",
    categories: ["social", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Man reikia pagalbos", url: "/reikia" },
      { name: "Padėti kitiems", url: "/padeti" },
    ],
  };
}
