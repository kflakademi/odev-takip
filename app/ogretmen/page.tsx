import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BosDurum } from "@/components/shared/bos-durum";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { AnaEkranIpucu } from "@/components/shared/ana-ekran-ipucu";
import { BildirimSeridi } from "@/features/bildirimler/components/bildirim-seridi";
import { AtamaKartlari } from "@/features/dersler/components/atama-kartlari";
import { ogretmenAtamalari } from "@/features/dersler/service";
import { ogretmenOdevleri } from "@/features/odevler/service";
import { odevOranlari } from "@/features/raporlar/service";
import { BekleyenListesi } from "@/features/teslimler/components/bekleyen-listesi";
import { ogretmenBekleyenTeslimleri } from "@/features/teslimler/service";
import { personelGerekli } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Dersliklerim" };

export default async function OgretmenAnaSayfa() {
  const ogretmen = await personelGerekli("ogretmen");
  const [atamalar, odevler, bekleyenler] = await Promise.all([
    ogretmenAtamalari(ogretmen.id),
    ogretmenOdevleri(ogretmen.id),
    ogretmenBekleyenTeslimleri(ogretmen),
  ]);

  const kartlar = await Promise.all(
    atamalar.map(async (a) => {
      const liste = odevler.filter((o) => o.ders_id === a.ders.id && o.sinif_id === a.sinif.id);
      return { ...a, oran: (await odevOranlari(liste)).toplam };
    }),
  );

  return (
    <>
      <SayfaBasligi
        baslik={`Merhaba, ${ogretmen.ad_soyad}`}
        aciklama="Derslerinizi ve sınıflarınızı buradan yönetin."
        eylem={
          <Button asChild>
            <Link href="/ogretmen/odevler/yeni">
              <Plus data-icon="inline-start" />
              Yeni ödev
            </Link>
          </Button>
        }
      />
      <AnaEkranIpucu />
      <BildirimSeridi rol="ogretmen" />
      {kartlar.length > 0 && <BekleyenListesi teslimler={bekleyenler} />}
      {kartlar.length === 0 ? (
        <BosDurum ikon={BookOpen} baslik="Atanmış ders yok" aciklama="İdareden ders ve sınıf ataması isteyin." />
      ) : (
        <AtamaKartlari kartlar={kartlar} />
      )}
    </>
  );
}
