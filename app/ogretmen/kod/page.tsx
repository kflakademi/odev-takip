import type { Metadata } from "next";
import { KeyRound } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BosDurum } from "@/components/shared/bos-durum";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { KodKarti } from "@/features/sinif-kodlari/components/kod-karti";
import { KodOlusturFormu } from "@/features/sinif-kodlari/components/kod-olustur-formu";
import { etkinlesmeDurumu } from "@/features/sinif-kodlari/service";
import { personelGerekli } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Kod oluştur" };

export default async function KodOlusturSayfasi() {
  const ogretmen = await personelGerekli("ogretmen");
  const durum = await etkinlesmeDurumu(ogretmen.id);
  const aktif = durum.filter((d): d is typeof d & { kod: NonNullable<typeof d.kod> } => d.kod !== null);

  return (
    <>
      <SayfaBasligi
        baslik="Kod oluştur"
        aciklama="Şifresini henüz belirlememiş öğrenciler ilk girişte bu kodu girer. Kodu derste tahtaya yazın; süresi dolunca kendiliğinden geçersiz olur."
        geri={{ href: "/ogretmen", etiket: "Dersliklerim" }}
      />
      {durum.length === 0 ? (
        <BosDurum ikon={KeyRound} baslik="Henüz sınıfınız yok" aciklama="İdare size ders atadığında sınıflarınız burada görünür." />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Yeni kod</CardTitle>
              <CardDescription>Kod yalnızca seçilen sınıftaki öğrenciler için geçerlidir.</CardDescription>
            </CardHeader>
            <CardContent>
              <KodOlusturFormu
                siniflar={durum.map((d) => ({
                  id: d.sinif.id,
                  ad: d.sinif.ad,
                  bekleyen: d.bekleyenler.length,
                  kodVar: d.kod !== null,
                }))}
              />
            </CardContent>
          </Card>
          {aktif.length > 0 && (
            <section className="space-y-3" aria-label="Geçerli kodlar">
              <h2 className="text-sm font-medium text-muted-foreground">Geçerli kodlar</h2>
              <div className="grid gap-4 lg:grid-cols-2">
                {aktif.map((d) => (
                  <KodKarti key={d.kod.id} veri={d} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}
