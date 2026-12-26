import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { BosDurum } from "@/components/shared/bos-durum";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { AnaEkranIpucu } from "@/components/shared/ana-ekran-ipucu";
import { BildirimSeridi } from "@/features/bildirimler/components/bildirim-seridi";
import { DersKutulari } from "@/features/dersler/components/ders-kutulari";
import { ogrenciDersleri } from "@/features/dersler/service";
import { ogrenciGerekli } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Derslerim" };

export default async function OgrenciAnaSayfa() {
  const ogrenci = await ogrenciGerekli();
  const dersler = await ogrenciDersleri(ogrenci);

  return (
    <>
      <SayfaBasligi baslik={`Merhaba, ${ogrenci.ad}`} aciklama="Ödevlerini görmek için bir ders seç." />
      <AnaEkranIpucu />
      <BildirimSeridi rol="ogrenci" />
      {dersler.length === 0 ? (
        <BosDurum ikon={BookOpen} baslik="Henüz ders yok" aciklama="Sınıfına atanmış bir ders bulunmuyor." />
      ) : (
        <DersKutulari dersler={dersler} />
      )}
    </>
  );
}
