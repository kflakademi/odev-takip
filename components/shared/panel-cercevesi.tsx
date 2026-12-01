import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CanliYenileme } from "./canli-yenileme";
import { MobilMenu, type MenuBaglantisi, type MenuEylemi } from "./mobil-menu";
import { TemaSecici } from "./tema-secici";

/**
 * Rol panellerinin ortak çerçevesi. Oturum okumaz; böylece statik kabuğa dahil edilebilir.
 * Bağlantılar geniş ekranda sağda yan yana; dar ekranda header'ın solundaki hamburger düğmesiyle
 * soldan açılan menüde gösterilir.
 */
export function PanelCercevesi({
  anaSayfa,
  rolEtiketi,
  baglantilar = [],
  eylem,
  ustEk,
  cikis,
  genis = false,
  kareli = false,
  children,
}: {
  anaSayfa: string;
  rolEtiketi: string;
  baglantilar?: MenuBaglantisi[];
  /** Menünün başındaki mavi ana eylem düğmesi. */
  eylem?: MenuEylemi;
  /** Menünün başına konan ek içerik (yatay menüde ve açılan menüde). */
  ustEk?: ReactNode;
  cikis: ReactNode;
  genis?: boolean;
  /** Arka planda giriş ekranlarındaki ince ızgara (üstte yoğun, aşağı doğru kaybolur). */
  kareli?: boolean;
  children: ReactNode;
}) {
  const kap = genis ? "max-w-5xl" : "max-w-2xl";
  // Menü kalabalıksa (ana eylem düğmesi dahil 4+ öğe) yatay menü ancak geniş ekranda sığar;
  // altında hamburger menü kullanılır.
  const kalabalik = baglantilar.length + (eylem ? 1 : 0) > 3;
  return (
    <div className="flex min-h-full flex-1 flex-col">
      {kareli && <div className="kareli-zemin kareli-zemin-panel" aria-hidden />}
      <CanliYenileme />
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
        {/* Header içerikten bağımsız olarak geniş: dar panellerde (öğrenci, öğretmen) de yatay menü sıkışmaz. */}
        <div className="relative mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
          <div className="flex shrink-0 items-center gap-1">
            {baglantilar.length > 0 && (
              <MobilMenu
                baglantilar={baglantilar}
                ek={cikis}
                eylem={eylem}
                ustEk={ustEk}
                anaSayfa={anaSayfa}
                rolEtiketi={rolEtiketi}
                className={kalabalik ? "lg:hidden" : "sm:hidden"}
              />
            )}
            {/* Başlık hiçbir genişlikte kısalmaz; çok dar ekranda (360px altı) yalnızca rol etiketi gizlenir,
                rol açılan menünün başında da yazar. */}
            <Link href={anaSayfa} className="flex items-center gap-2 font-semibold whitespace-nowrap">
              <Image src="/logo.png" alt="" width={20} height={20} className="size-5 shrink-0" priority />
              <span>KFL Ödev Takip</span>
              <span className="hidden text-sm font-normal text-muted-foreground min-[360px]:inline">{rolEtiketi}</span>
            </Link>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {baglantilar.length > 0 ? (
              <nav
                className={`hidden items-center gap-1 ${kalabalik ? "lg:flex" : "sm:flex"}`}
                aria-label="Panel menüsü"
              >
                {ustEk && <div className="mr-1 empty:hidden">{ustEk}</div>}
                {eylem && (
                  <Button asChild size="sm" className="mr-1">
                    <Link href={eylem.href}>
                      <Plus data-icon="inline-start" />
                      {eylem.etiket}
                    </Link>
                  </Button>
                )}
                {baglantilar.map((b) => (
                  <Button key={b.href} asChild variant="ghost" size="sm">
                    <Link href={b.href}>{b.etiket}</Link>
                  </Button>
                ))}
                {cikis}
              </nav>
            ) : (
              cikis
            )}
            <TemaSecici />
          </div>
        </div>
      </header>
      <main className={`mx-auto w-full flex-1 px-4 py-6 sm:py-10 ${kap}`}>{children}</main>
    </div>
  );
}
