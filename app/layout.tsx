import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import { TemaSecici } from "@/components/shared/tema-secici";
import { TEMA_BETIGI } from "@/lib/tema";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: "KFL Ödev Takip", template: "%s | KFL Ödev Takip" },
  description: "Keşan Fen Lisesi Ödev Takip Sistemi",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Tema sınıfı sayfa çizilmeden önce betikle eklenir; sunucu çıktısından farkı beklenen bir farktır.
    <html lang="tr" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEMA_BETIGI }} />
      </head>
      <body className={`${inter.className} flex min-h-full flex-col`}>
        {children}
        {/* Alt bilgi: kenardan kenara koyu şerit (iki temada da koyu), üstünde ince vurgu çizgisi. */}
        <footer className="relative mt-auto bg-[oklch(0.22_0.03_250)] text-xs text-white/60 dark:bg-[oklch(0.12_0.02_255)]">
          <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-primary/70 to-transparent" aria-hidden />
          <div className="mx-auto flex max-w-5xl flex-col items-center gap-3 px-4 py-5 sm:flex-row sm:justify-between sm:py-4">
            <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
              <span className="font-semibold text-white">Keşan Fen Lisesi</span>
              <span className="h-3 w-px bg-white/20" aria-hidden />
              <span>Ödev Takip Sistemi · © 2026</span>
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
              <Link href="/gizlilik" className="rounded-sm underline-offset-4 outline-none hover:text-white hover:underline focus-visible:ring-3 focus-visible:ring-primary/60">
                KVKK ve gizlilik
              </Link>
              <span className="h-3 w-px bg-white/20" aria-hidden />
              <span>Software: egeoozzdemir</span>
              <TemaSecici className="ml-1 bg-white/15 data-[state=checked]:bg-primary/35" />
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
