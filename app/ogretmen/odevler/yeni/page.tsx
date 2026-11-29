import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { BosDurum } from "@/components/shared/bos-durum";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { ogretmenAtamalari } from "@/features/dersler/service";
import { OdevFormu } from "@/features/odevler/components/odev-formu";
import { personelGerekli } from "@/lib/auth/guard";
import { varsayilanSonTarih } from "@/lib/tarih";

export const metadata: Metadata = { title: "Yeni ödev" };

export default async function YeniOdevSayfasi(props: PageProps<"/ogretmen/odevler/yeni">) {
  const sp = await props.searchParams;
  const ogretmen = await personelGerekli("ogretmen");
  const atamalar = await ogretmenAtamalari(ogretmen.id);
  const secenekler = atamalar.map((a) => ({ deger: `${a.ders.id}|${a.sinif.id}`, sinifAdi: a.sinif.ad, dersAdi: a.ders.ad }));
  const istenen = typeof sp.atama === "string" ? sp.atama : undefined;
  const varsayilan = secenekler.some((s) => s.deger === istenen) ? istenen : undefined;

  return (
    // Form tek sütunda ve ortada: telefon, tablet ve masaüstünde aynı okuma genişliği.
    <div className="mx-auto w-full max-w-xl">
      <SayfaBasligi
        baslik="Yeni ödev"
        aciklama="Adım adım ödev oluşturun; en sonda özeti kontrol edip yayınlayın."
        geri={{ href: "/ogretmen/odevler", etiket: "Ödevler" }}
      />
      {secenekler.length === 0 ? (
        <BosDurum ikon={BookOpen} baslik="Atanmış ders yok" aciklama="Ödev verebilmek için ders ataması gerekir." />
      ) : (
        <Card>
          <CardContent>
            <OdevFormu atamalar={secenekler} varsayilanAtama={varsayilan} varsayilanSonTarih={varsayilanSonTarih()} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
