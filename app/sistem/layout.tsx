import Link from "next/link";
import { School } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MenuBaglantisi } from "@/components/shared/mobil-menu";
import { PanelCercevesi } from "@/components/shared/panel-cercevesi";
import { CikisButonu } from "@/features/auth/components/cikis-butonu";

const BAGLANTILAR: MenuBaglantisi[] = [
  { href: "/sistem", etiket: "Sistem durumu", ikon: "durum" },
  { href: "/sistem/ayarlar", etiket: "Sistem ayarları", ikon: "ayarlar" },
  { href: "/sistem/idare", etiket: "İdare hesapları", ikon: "hesaplar" },
  { href: "/sistem/gecmis", etiket: "Geçmiş", ikon: "gecmis" },
  { href: "/sistem/hesap", etiket: "Hesabım", ikon: "hesap" },
];

export default function SistemLayout({ children }: LayoutProps<"/sistem">) {
  return (
    <PanelCercevesi
      anaSayfa="/sistem"
      rolEtiketi="Sistem"
      baglantilar={BAGLANTILAR}
      // İdare panelindeki "Sistem paneli" düğmesinin karşılığı: aynı görünümle idare paneline geçiş.
      ustEk={
        <Button asChild size="sm">
          <Link href="/idare">
            <School data-icon="inline-start" />
            İdare paneli
          </Link>
        </Button>
      }
      cikis={<CikisButonu />}
      genis
    >
      {children}
    </PanelCercevesi>
  );
}
