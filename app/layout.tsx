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

const ALT_BAGLANTI =
  "rounded-sm underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50";

function Nokta({ className }: { className?: string }) {
  return <span className={`size-1 shrink-0 rounded-full bg-border ${className ?? ""}`} aria-hidden />;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Tema sınıfı sayfa çizilmeden önce betikle eklenir; sunucu çıktısından farkı beklenen bir farktır.
    <html lang="tr" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEMA_BETIGI }} />
      </head>
      <body className={`${inter.className} flex min-h-full flex-col`}>
        {children}
        {/* Alt bilgi: içerik genişliğinde ince bir çizgi altında sola hizalı bilgiler, sağda tema anahtarı.
            Telefon ve tablette bilgiler alt alta üç satır (geliştirici gizlilikle aynı satırda); md ve üstünde tek satır,
            geliştirici adı sağda tema anahtarının yanında. */}
        <footer className="mt-auto">
          <div className="mx-auto max-w-5xl px-4 pb-6">
            <div className="flex items-start justify-between gap-4 border-t border-border/60 pt-5 text-xs leading-5 text-muted-foreground md:items-center">
              <div className="flex min-w-0 flex-col gap-1 md:flex-row md:items-center md:gap-3">
                <span className="font-medium text-foreground/80">© 2026 Keşan Fen Lisesi</span>
                <Nokta className="hidden md:block" />
                <span>
                  Bir{" "}
                  <a href="https://kflakademi.vercel.app" target="_blank" rel="noopener" className={ALT_BAGLANTI + " font-medium text-foreground/80"}>
                    KFL Akademi
                  </a>{" "}
                  projesidir
                </span>
                <Nokta className="hidden md:block" />
                <span className="flex flex-wrap items-center gap-x-3">
                  <Link href="/gizlilik" className={ALT_BAGLANTI}>
                    KVKK ve gizlilik
                  </Link>
                  <Nokta className="md:hidden" />
                  <span className="md:hidden">Software: egeoozzdemir</span>
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="hidden md:inline">Software: egeoozzdemir</span>
                <TemaSecici />
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
