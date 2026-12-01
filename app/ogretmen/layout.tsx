import type { MenuBaglantisi } from "@/components/shared/mobil-menu";
import { PanelCercevesi } from "@/components/shared/panel-cercevesi";
import { CikisButonu } from "@/features/auth/components/cikis-butonu";

const BAGLANTILAR: MenuBaglantisi[] = [
  { href: "/ogretmen", etiket: "Dersliklerim", ikon: "ev" },
  { href: "/ogretmen/odevler", etiket: "Ödevler", ikon: "odevler" },
  { href: "/ogretmen/kod", etiket: "Kod oluştur", ikon: "anahtar" },
  { href: "/ogretmen/ayarlar", etiket: "Ayarlar", ikon: "ayarlar" },
];

export default function OgretmenLayout({ children }: LayoutProps<"/ogretmen">) {
  return (
    <PanelCercevesi
      anaSayfa="/ogretmen"
      rolEtiketi="Öğretmen"
      baglantilar={BAGLANTILAR}
      eylem={{ href: "/ogretmen/odevler/yeni", etiket: "Ödev ver" }}
      cikis={<CikisButonu />}
      genis
      kareli
    >
      {children}
    </PanelCercevesi>
  );
}
