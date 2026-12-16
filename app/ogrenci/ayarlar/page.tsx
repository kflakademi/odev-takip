import type { Metadata } from "next";
import { Lock } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { ogrenciOturumlariKapatAction, sifreDegistirAction } from "@/features/auth/actions";
import { OturumGuvenligi } from "@/features/auth/components/oturum-guvenligi";
import { BildirimAyari } from "@/features/bildirimler/components/bildirim-ayari";
import { SifreDegistirFormu } from "@/features/auth/components/sifre-degistir-formu";
import { ogrenciProfili } from "@/features/auth/service";
import { ogrenciEpostasi } from "@/features/auth/eposta";
import { EpostaAyari } from "@/features/auth/components/eposta-ayari";
import { ogrenciGerekli } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Ayarlar" };

export default async function OgrenciAyarlarSayfasi() {
  const ogrenci = await ogrenciGerekli();
  const [profil, eposta] = await Promise.all([ogrenciProfili(ogrenci), ogrenciEpostasi(ogrenci.id)]);
  const alanlar = [
    { id: "ad", etiket: "Ad", deger: profil.ad },
    { id: "soyad", etiket: "Soyad", deger: profil.soyad },
    { id: "okulNo", etiket: "Okul numarası", deger: profil.okulNo },
    { id: "sinif", etiket: "Sınıf", deger: profil.sinifAdi },
  ];

  return (
    <>
      <SayfaBasligi baslik="Ayarlar" geri={{ href: "/ogrenci", etiket: "Derslerim" }} />
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Bilgilerim</CardTitle>
            <CardDescription className="flex items-center gap-1.5">
              <Lock className="size-3.5" aria-hidden />
              Bu bilgiler okul tarafından yönetilir, değiştirilemez.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {alanlar.map((a) => (
              <div key={a.id} className="space-y-2">
                <Label htmlFor={`profil-${a.id}`} className="text-muted-foreground">
                  {a.etiket}
                </Label>
                <div className="relative">
                  <Input
                    id={`profil-${a.id}`}
                    value={a.deger}
                    readOnly
                    disabled
                    className="h-11 bg-muted pr-9 text-base disabled:opacity-70"
                  />
                  <Lock
                    className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <BildirimAyari rol="ogrenci" />

        <EpostaAyari eposta={eposta} />

        <Card>
          <CardHeader>
            <CardTitle>Şifre değiştir</CardTitle>
            <CardDescription>Yeni şifren aşağıdaki kuralları sağlamalı.</CardDescription>
          </CardHeader>
          <CardContent>
            <SifreDegistirFormu eylem={sifreDegistirAction} />
          </CardContent>
        </Card>

        <OturumGuvenligi kullaniciId={ogrenci.id} eylem={ogrenciOturumlariKapatAction} hitap="sen" />
      </div>
    </>
  );
}
