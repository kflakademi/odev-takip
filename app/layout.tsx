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
        {/* Alt bilgi: içerik genişliğinde ince bir çizgi; solda telif, KFL Akademi ve gizlilik, sağda geliştirici ve tema.
            Telefonda iki satır: üstte telif ve KFL Akademi iki uçta, altta gizlilik solda / geliştirici ve tema sağda. */}
        <footer className="mt-auto">
          <div className="mx-auto max-w-5xl px-4 pb-6">
            <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 border-t border-border/60 pt-5 text-xs text-muted-foreground sm:flex">
              <div className="col-span-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 sm:contents">
                <span className="font-medium whitespace-nowrap text-foreground/80">© 2026 Keşan Fen Lisesi</span>
                <span className="hidden size-1 rounded-full bg-border sm:block" aria-hidden />
                <span className="whitespace-nowrap">
                  Bir{" "}
                  <a
                    href="https://kflakademi.vercel.app"
                    target="_blank"
                    rel="noopener"
                    className="rounded-sm font-medium text-foreground/80 underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    KFL Akademi
                  </a>{" "}
                  projesidir
                </span>
              </div>
              <span className="hidden size-1 rounded-full bg-border sm:block" aria-hidden />
              <Link href="/gizlilik" className="justify-self-start rounded-sm underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 sm:mr-auto">
                KVKK ve gizlilik
              </Link>
              <div className="flex items-center gap-3">
                <span className="whitespace-nowrap">Software: egeoozzdemir</span>
                <TemaSecici />
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
