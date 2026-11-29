import type { Metadata } from "next";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { PersonelAyarlari } from "@/features/auth/components/personel-ayarlari";
import { BildirimAyari } from "@/features/bildirimler/components/bildirim-ayari";
import { personelGerekli } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Ayarlar" };

export default async function OgretmenAyarlarSayfasi() {
  const personel = await personelGerekli("ogretmen");
  return (
    <>
      <SayfaBasligi baslik="Ayarlar" geri={{ href: "/ogretmen", etiket: "Dersliklerim" }} />
      <div className="space-y-4">
        <PersonelAyarlari personel={personel} />
        <BildirimAyari rol="ogretmen" />
      </div>
    </>
  );
}
