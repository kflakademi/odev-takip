import { Suspense } from "react";
import type { MenuBaglantisi } from "@/components/shared/mobil-menu";
import { PanelCercevesi } from "@/components/shared/panel-cercevesi";
import { CikisButonu } from "@/features/auth/components/cikis-butonu";
import { SistemPaneliBaglantisi } from "@/features/sistem/components/sistem-paneli-baglantisi";

const BAGLANTILAR: MenuBaglantisi[] = [
  { href: "/idare", etiket: "Genel bakış", ikon: "ev" },
  { href: "/idare/ogrenciler", etiket: "Öğrenciler", ikon: "ogrenciler" },
  { href: "/idare/yonetim", etiket: "Yönetim", ikon: "yonetim" },
  { href: "/idare/gecmis", etiket: "İşlem geçmişi", ikon: "gecmis" },
  { href: "/idare/ayarlar", etiket: "Ayarlar", ikon: "ayarlar" },
];

export default function IdareLayout({ children }: LayoutProps<"/idare">) {
  return (
    <PanelCercevesi
      anaSayfa="/idare"
      rolEtiketi="İdare"
      baglantilar={BAGLANTILAR}
      // Sistem yöneticisi idare panelindeyken kendi paneline dönebilsin; diğerlerine görünmez.
      ustEk={
        <Suspense fallback={null}>
          <SistemPaneliBaglantisi />
        </Suspense>
      }
      cikis={<CikisButonu />}
      genis
    >
      {children}
    </PanelCercevesi>
  );
}
