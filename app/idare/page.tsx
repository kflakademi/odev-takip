import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { OranCubugu } from "@/components/shared/oran-cubugu";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { OzetTablosu } from "@/features/raporlar/components/ozet-tablosu";
import { idareOzeti } from "@/features/raporlar/service";
import { personelGerekli } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Genel bakış" };

export default async function IdareSayfasi() {
  await personelGerekli("idare");
  const ozet = await idareOzeti();
  const { genel } = ozet;

  const kartlar = [
    { etiket: "Öğrenci", deger: genel.ogrenciSayisi },
    { etiket: "Öğretmen", deger: genel.ogretmenSayisi },
    { etiket: "Sınıf", deger: genel.sinifSayisi },
    { etiket: "Ödev", deger: genel.odevSayisi },
  ];

  return (
    <>
      <SayfaBasligi baslik="Genel bakış" aciklama="Tüm sınıf ve öğretmenler için teslim özeti." />
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {kartlar.map((k) => (
            <Card key={k.etiket} className="gap-1">
              <CardHeader>
                <CardDescription>{k.etiket}</CardDescription>
                <CardTitle className="text-2xl tabular-nums">{k.deger}</CardTitle>
              </CardHeader>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Genel teslim oranı</CardTitle>
            <CardDescription>
              {genel.teslim} teslim / {genel.beklenen} beklenen · {genel.onaylanan} onaylı · {genel.bekleyen} onay
              bekliyor
            </CardDescription>
          </CardHeader>
          <CardContent>
            <OranCubugu oran={genel.oran} />
          </CardContent>
        </Card>

        <OzetTablosu baslik="Öğretmen bazında" sutun="Öğretmen" satirlar={ozet.ogretmenler} />
        <OzetTablosu baslik="Sınıf bazında" sutun="Sınıf" satirlar={ozet.siniflar} />
      </div>
    </>
  );
}
