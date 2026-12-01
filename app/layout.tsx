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
        {/* Alt bilgi: içerik genişliğinde ince bir çizgi; solda bilgiler (telefonda iki satır), sağda tema anahtarı. */}
        <footer className="mt-auto">
          <div className="mx-auto max-w-5xl px-4 pb-6">
            <div className="flex items-center justify-between gap-4 border-t border-border/60 pt-5 text-xs text-muted-foreground">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                <span className="font-medium text-foreground/80">© 2026 Keşan Fen Lisesi – KFL Akademi</span>
                <span className="hidden size-1 rounded-full bg-border sm:block" aria-hidden />
                <span className="flex items-center gap-3">
                  <Link href="/gizlilik" className="rounded-sm underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                    KVKK ve gizlilik
                  </Link>
                  <span className="size-1 rounded-full bg-border" aria-hidden />
                  <span>Software: egeoozzdemir</span>
                </span>
              </div>
              <TemaSecici />
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
