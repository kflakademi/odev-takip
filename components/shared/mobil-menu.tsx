"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Activity,
  CalendarDays,
  ClipboardList,
  History,
  House,
  KeyRound,
  LogIn,
  Menu,
  Plus,
  School,
  Settings,
  ShieldUser,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

/** Sunucu layout'larından ikon bileşeni geçirilemediği için ikon adla seçilir. */
const IKONLAR = {
  ev: House,
  odevler: ClipboardList,
  ogrenciler: Users,
  yonetim: School,
  gecmis: History,
  ayarlar: Settings,
  durum: Activity,
  hesap: UserCog,
  hesaplar: ShieldUser,
  girisler: LogIn,
  takvim: CalendarDays,
  anahtar: KeyRound,
};

export type MenuIkonu = keyof typeof IKONLAR;

export interface MenuBaglantisi {
  href: string;
  etiket: string;
  ikon: MenuIkonu;
}

/** Menünün en üstünde mavi düğme olarak gösterilen ana eylem (ör. öğretmen için "Ödev ver"). */
export interface MenuEylemi {
  href: string;
  etiket: string;
}

/** Menü açıkken render edilir; böylece adres okuması sayfanın statik kabuğuna girmez. */
function Baglantilar({
  baglantilar,
  anaSayfa,
  eylem,
  ustEk,
}: {
  baglantilar: MenuBaglantisi[];
  anaSayfa: string;
  eylem?: MenuEylemi;
  ustEk?: ReactNode;
}) {
  const yol = usePathname();
  return (
    <nav aria-label="Panel menüsü" className="flex-1 overflow-y-auto p-3">
      {ustEk && <div className="mb-3 empty:hidden [&_a]:h-11 [&_a]:w-full [&_a]:text-base">{ustEk}</div>}
      {eylem && (
        <SheetClose asChild>
          <Button asChild className="mb-3 h-11 w-full text-base">
            <Link href={eylem.href}>
              <Plus data-icon="inline-start" />
              {eylem.etiket}
            </Link>
          </Button>
        </SheetClose>
      )}
      <ul className="space-y-1">
        {baglantilar.map((b) => {
          const Ikon = IKONLAR[b.ikon];
          const aktif = yol === b.href || (b.href !== anaSayfa && yol.startsWith(`${b.href}/`));
          return (
            <li key={b.href}>
              <SheetClose asChild>
                <Link
                  href={b.href}
                  aria-current={aktif ? "page" : undefined}
                  className={`flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
                    aktif ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted"
                  }`}
                >
                  <Ikon className="size-4 shrink-0" aria-hidden />
                  {b.etiket}
                </Link>
              </SheetClose>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Dar ekranlarda header'ın solundaki hamburger düğmesi; menü soldan kayarak açılır.
 * Bağlantıya dokununca, dışarı dokununca veya Esc ile kapanır.
 */
export function MobilMenu({
  baglantilar,
  ek,
  eylem,
  ustEk,
  anaSayfa,
  rolEtiketi,
  className = "sm:hidden",
}: {
  baglantilar: MenuBaglantisi[];
  ek: ReactNode;
  eylem?: MenuEylemi;
  /** Menünün en üstüne konan, sunucuda karar verilen ek içerik (ör. yalnızca sistem yöneticisine bağlantı). */
  ustEk?: ReactNode;
  anaSayfa: string;
  rolEtiketi: string;
  /** Düğmenin gizlendiği genişlik; çerçevedeki yatay menünün göründüğü genişlikle eşleşmelidir. */
  className?: string;
}) {
  const [acik, setAcik] = useState(false);

  return (
    <Sheet open={acik} onOpenChange={setAcik}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-lg" className={`-ml-2 shrink-0 ${className}`} aria-label="Menüyü aç">
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" showCloseButton={false} className="w-72 max-w-[85vw] gap-0 p-0">
        <SheetHeader className="flex-row items-center justify-between gap-2 border-b px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Image src="/logo.png" alt="" width={28} height={28} className="size-7 shrink-0" />
            <div className="min-w-0">
              <SheetTitle className="truncate text-base">KFL Ödev Takip</SheetTitle>
              <SheetDescription className="text-xs">{rolEtiketi} paneli</SheetDescription>
            </div>
          </div>
          <SheetClose asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Menüyü kapat">
              <X />
            </Button>
          </SheetClose>
        </SheetHeader>
        <Baglantilar baglantilar={baglantilar} anaSayfa={anaSayfa} eylem={eylem} ustEk={ustEk} />
        <div className="border-t p-3 [&_button]:h-11 [&_button]:w-full [&_button]:justify-start [&_button]:gap-3 [&_button]:px-3">
          {ek}
        </div>
      </SheetContent>
    </Sheet>
  );
}
