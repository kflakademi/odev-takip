import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { SinifliAtamalar } from "@/features/yonetim/components/sinifli-atamalar";
import { OgretmenTablosu } from "@/features/yonetim/components/ogretmen-tablosu";
import { AtamaFormu, OgretmenFormu, SinifFormu } from "@/features/yonetim/components/yonetim-formlari";
import { yonetimVerisi } from "@/features/yonetim/service";
import { personelGerekli } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Yönetim" };

export default async function YonetimSayfasi() {
  await personelGerekli("idare");
  const veri = await yonetimVerisi();

  return (
    <>
      <SayfaBasligi
        baslik="Yönetim"
        aciklama="Sınıfları ve öğrencileri yönetin, öğretmen oluşturun, öğretmenlere sınıf ve ders atayın."
        geri={{ href: "/idare", etiket: "Genel bakış" }}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Sınıflar</CardTitle>
            <CardDescription>Öğrenci eklemek, düzenlemek veya sınıfı silmek için sınıfa tıklayın.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {veri.siniflar.length > 0 ? (
              <ul className="divide-y rounded-lg border">
                {veri.siniflar.map((s) => (
                  <li key={s.id}>
                    <Link
                      href={`/idare/yonetim/siniflar/${s.id}`}
                      className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm hover:bg-muted"
                    >
                      <span className="font-medium">{s.ad}</span>
                      <span className="flex items-center gap-1 text-muted-foreground">
                        {s.ogrenciSayisi} öğrenci
                        <ChevronRight className="size-4" aria-hidden />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Henüz sınıf yok.</p>
            )}
            <SinifFormu />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Öğretmen oluştur</CardTitle>
            <CardDescription>Öğretmen bu kullanıcı adı ve şifre ile giriş yapar.</CardDescription>
          </CardHeader>
          <CardContent>
            <OgretmenFormu />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ders ataması</CardTitle>
            <CardDescription>Öğretmen yalnızca atandığı sınıf ve derse ödev verebilir ve onları görebilir.</CardDescription>
          </CardHeader>
          <CardContent>
            <AtamaFormu
              ogretmenler={veri.ogretmenler}
              siniflar={veri.siniflar}
              dersler={veri.dersler.map((d) => d.ad)}
            />
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6 pb-0">
        <CardHeader>
          <CardTitle>Öğretmenler</CardTitle>
          <CardDescription>Şifresini unutan öğretmene yeni şifre verebilir veya hesabı silebilirsiniz.</CardDescription>
        </CardHeader>
        <OgretmenTablosu ogretmenler={veri.ogretmenler} />
      </Card>

      <Card className="mt-6 pb-0">
        <CardHeader>
          <CardTitle>Mevcut atamalar</CardTitle>
          <CardDescription>Bir sınıfın atamalarını görmek için sınıfı seçin.</CardDescription>
        </CardHeader>
        <SinifliAtamalar atamalar={veri.atamalar} siniflar={veri.siniflar} />
      </Card>
    </>
  );
}
