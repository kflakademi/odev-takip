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
        {/* Alt bilgi: sayfanın altında yüzen ince bir kart; telefonda ortalanmış iki satır, geniş ekranda tek satır. */}
        <footer className="mt-auto px-4 pt-10 pb-4">
          <div className="mx-auto flex max-w-5xl flex-col items-center gap-3 rounded-2xl border border-border/70 bg-card/70 px-4 py-3.5 text-xs text-muted-foreground shadow-xs backdrop-blur-sm sm:flex-row sm:justify-between sm:py-2 sm:pr-2 sm:pl-5">
            <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
              <span className="font-medium text-foreground">KFL Ödev Takip</span>
              <span className="h-3 w-px bg-border" aria-hidden />
              <span>© 2026 Keşan Fen Lisesi</span>
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
              <Link href="/gizlilik" className="rounded-sm underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                KVKK ve gizlilik
              </Link>
              <span className="h-3 w-px bg-border" aria-hidden />
              <span>Software: egeoozzdemir</span>
              <TemaSecici className="ml-1" />
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
