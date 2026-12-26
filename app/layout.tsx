import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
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
    // Site yalnızca açık temada çalışır.
    <html lang="tr" className="h-full antialiased" style={{ colorScheme: "light" }}>
      <body className={`${inter.className} flex min-h-full flex-col`}>
        {children}
        {/* Alt bilgi: içerik genişliğinde ince bir çizginin altında tek satır; telif ve gizlilik. */}
        <footer className="mt-auto">
          <div className="mx-auto max-w-5xl px-4 pb-6">
            <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-5 text-xs leading-5 text-muted-foreground">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2">
                <span className="font-medium text-foreground/80">© 2026 Keşan Fen Lisesi</span>
                <span className="size-1 shrink-0 rounded-full bg-border" aria-hidden />
                <Link href="/gizlilik" className="rounded-sm underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                  KVKK ve gizlilik
                </Link>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
