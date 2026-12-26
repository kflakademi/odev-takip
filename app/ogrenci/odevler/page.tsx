import type { Metadata } from "next";
import { ClipboardList } from "lucide-react";
import { BosDurum } from "@/components/shared/bos-durum";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { FiltreliOdevListesi } from "@/features/odevler/components/filtreli-odev-listesi";
import { ogrenciTumOdevleri } from "@/features/odevler/service";
import { ogrenciGerekli } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Tüm ödevler" };

export default async function TumOdevlerSayfasi() {
  const ogrenci = await ogrenciGerekli();
  const satirlar = await ogrenciTumOdevleri(ogrenci);

  return (
    <>
      <SayfaBasligi baslik="Tüm ödevler" aciklama="Bütün derslerdeki ödevlerin, en acil olan en üstte." />
      {satirlar.length === 0 ? (
        <BosDurum ikon={ClipboardList} baslik="Henüz ödev yok" />
      ) : (
        <FiltreliOdevListesi satirlar={satirlar} dersGoster />
      )}
    </>
  );
}
