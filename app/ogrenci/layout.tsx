import type { MenuBaglantisi } from "@/components/shared/mobil-menu";
import { PanelCercevesi } from "@/components/shared/panel-cercevesi";
import { CikisButonu } from "@/features/auth/components/cikis-butonu";

const BAGLANTILAR: MenuBaglantisi[] = [
  { href: "/ogrenci", etiket: "Derslerim", ikon: "ev" },
  { href: "/ogrenci/odevler", etiket: "Tüm ödevler", ikon: "odevler" },
  { href: "/ogrenci/takvim", etiket: "Takvim", ikon: "takvim" },
  { href: "/ogrenci/ayarlar", etiket: "Ayarlar", ikon: "ayarlar" },
];

export default function OgrenciLayout({ children }: LayoutProps<"/ogrenci">) {
  return (
    <PanelCercevesi anaSayfa="/ogrenci" rolEtiketi="Öğrenci" baglantilar={BAGLANTILAR} cikis={<CikisButonu />} kareli>
      {children}
    </PanelCercevesi>
  );
}
