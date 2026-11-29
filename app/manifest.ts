import type { MetadataRoute } from "next";

/** Telefonda "Ana ekrana ekle" ile uygulama gibi açılır; iPhone'da bildirimler için bu gereklidir. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KFL Ödev Takip",
    short_name: "KFL Ödev",
    description: "Keşan Fen Lisesi Ödev Takip Sistemi",
    lang: "tr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#f8fafc",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      // Telefon ikonu daire veya yuvarlak kare kırpar; logo ortadaki güvenli alanda kalsın diye ayrı, boşluklu dosya.
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
