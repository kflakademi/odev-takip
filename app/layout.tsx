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
        <footer className="space-y-1 py-6 text-center text-xs text-muted-foreground/60">
          <p>Keşan Fen Lisesi Ödev Takip Sistemi</p>
          <p className="flex flex-wrap items-center justify-center gap-x-1.5">
            <span>© 2026 Keşan Fen Lisesi</span>
            <span aria-hidden>·</span>
            <Link href="/gizlilik" className="underline-offset-4 hover:text-foreground hover:underline">
              KVKK ve gizlilik
            </Link>
          </p>
          <p>Software: egeoozzdemir</p>
          <div className="flex justify-center pt-1">
            <TemaSecici />
          </div>
        </footer>
      </body>
    </html>
  );
}
