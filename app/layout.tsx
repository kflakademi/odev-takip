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
        {/* Alt bilgi: içerik genişliğinde ince bir çizginin altında.
            Telefon ve tablette iki satır: üstte "telif · KVKK" solda, geliştirici sağda; altta KFL Akademi solda, tema sağda.
            md ve üstünde tek satır: telif · KFL Akademi · KVKK solda, geliştirici ve tema sağda (sıra `order` ile kurulur). */}
        <footer className="mt-auto">
          <div className="mx-auto max-w-5xl px-4 pb-6">
            <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 border-t border-border/60 pt-5 text-xs leading-5 text-muted-foreground max-[379px]:text-[11px] md:flex md:gap-3">
              <div className="flex min-w-0 items-center gap-2 md:contents">
                <span className="font-medium whitespace-nowrap text-foreground/80 md:order-1">© 2026 Keşan Fen Lisesi</span>
                <Nokta className="md:order-4" />
                <Link href="/gizlilik" aria-label="KVKK ve gizlilik" className={ALT_BAGLANTI + " whitespace-nowrap md:order-5 md:mr-auto"}>
                  KVKK<span className="hidden md:inline"> ve gizlilik</span>
                </Link>
              </div>
              <span className="justify-self-end whitespace-nowrap md:order-6">Software: egeoozzdemir</span>
              <div className="flex items-center md:contents">
                <Nokta className="hidden md:order-2 md:block" />
                <span className="whitespace-nowrap md:order-3">
                  Bir{" "}
                  <a href="https://kflakademi.vercel.app" target="_blank" rel="noopener" className={ALT_BAGLANTI + " font-medium text-foreground/80"}>
                    KFL Akademi
                  </a>{" "}
                  projesidir
                </span>
              </div>
              <TemaSecici className="justify-self-end md:order-7" />
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
