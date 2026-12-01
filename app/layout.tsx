import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Image from "next/image";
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
        {/* Alt bilgi: üstte marka ve tema anahtarı, altta ince şerit (telif, gizlilik, geliştirici). */}
        <footer className="mt-auto border-t border-border/60 bg-background/70 backdrop-blur-sm">
          <div className="mx-auto max-w-5xl px-4">
            <div className="flex items-center justify-between gap-4 py-5">
              <div className="flex min-w-0 items-center gap-3">
                <Image src="/logo.png" alt="" width={32} height={32} className="size-8 shrink-0" />
                <div className="min-w-0 leading-tight">
                  <p className="text-sm font-semibold">KFL Ödev Takip</p>
                  <p className="text-xs text-muted-foreground">Keşan Fen Lisesi</p>
                </div>
              </div>
              <TemaSecici />
            </div>
            <div className="flex flex-col gap-1.5 border-t border-border/60 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <p className="flex flex-wrap items-center gap-x-1.5">
                <span>© 2026 Keşan Fen Lisesi</span>
                <span aria-hidden>·</span>
                <Link href="/gizlilik" className="rounded-sm underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                  KVKK ve gizlilik
                </Link>
              </p>
              <p>Software: egeoozzdemir</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
