import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bingo!",
    short_name: "Bingo!",
    description:
      "Acompanhe partidas de bingo físico cadastrando sua cartela por foto ou manualmente.",
    start_url: "/",
    display: "standalone",
    background_color: "#F1E9D8",
    theme_color: "#1E4DB7",
    lang: "pt-BR",
    orientation: "portrait",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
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
