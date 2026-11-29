import type { Metadata } from "next";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { OdevTakvimi } from "@/features/odevler/components/odev-takvimi";
import { ogrenciTumOdevleri } from "@/features/odevler/service";
import { ogrenciGerekli } from "@/lib/auth/guard";
import { bugununAnahtari, gunAnahtari } from "@/lib/tarih";

export const metadata: Metadata = { title: "Takvim" };

export default async function TakvimSayfasi() {
  const ogrenci = await ogrenciGerekli();
  const satirlar = await ogrenciTumOdevleri(ogrenci);
  // Günler Türkiye saatine göre sunucuda belirlenir (telefonun saat dilimi farklı olsa da aynı gün görünür).
  const takvim = satirlar.map((s) => ({ ...s, gun: gunAnahtari(s.odev.son_tarih) }));

  return (
    <>
      <SayfaBasligi baslik="Takvim" aciklama="Ödevlerinin son tarihleri. Bir güne dokunarak o günün ödevlerini gör." />
      <OdevTakvimi satirlar={takvim} bugun={bugununAnahtari()} />
    </>
  );
}
