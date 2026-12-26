import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Geliştirme sırasında ekranın köşesindeki Next.js rozetini gizler (hatalar yine gösterilir).
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: {
      // Ödev başına en fazla 10 sayfa x 1.5 MB (sıkıştırılmış fotoğraf genelde 300 KB altındadır); form alanları için pay bırakıldı.
      bodySizeLimit: "16mb",
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // Site başka sayfalarda çerçeve içine alınamaz (tıklama tuzağı koruması).
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
      {
        // Service worker her zaman güncel sürümüyle yüklensin; yalnızca kendi kaynağından betik çalıştırsın.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
