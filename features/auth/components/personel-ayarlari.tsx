import { Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { OturumPersonel } from "@/lib/auth/guard";
import type { FormDurumu } from "@/lib/validations";
import { personelOturumlariKapatAction, personelSifreDegistirAction } from "../actions";
import { OturumGuvenligi } from "./oturum-guvenligi";
import { HesapBilgiFormu } from "./hesap-bilgi-formu";
import { SifreDegistirFormu } from "./sifre-degistir-formu";

const ROL_ADI = {
  ogretmen: "Öğretmen",
  idare: "İdare",
  sistem: "Sistem yöneticisi",
} as const;

/**
 * Personel Ayarlar içeriği: bilgiler, şifre değiştirme ve oturumlar. Öğretmen ve idarede bilgiler kilitlidir (okul yönetir);
 * `bilgiEylemi` verilirse (sistem yöneticisi) ad soyad ve kullanıcı adı mevcut şifre onayıyla değiştirilebilir.
 */
export function PersonelAyarlari({
  personel,
  bilgiEylemi,
}: {
  personel: OturumPersonel;
  bilgiEylemi?: (onceki: FormDurumu, fd: FormData) => Promise<FormDurumu>;
}) {
  const alanlar = [
    { id: "adSoyad", etiket: "Ad soyad", deger: personel.ad_soyad },
    { id: "kullaniciAdi", etiket: "Kullanıcı adı", deger: personel.kullanici_adi },
    { id: "rol", etiket: "Rol", deger: ROL_ADI[personel.rol] },
  ];

  return (
    <div className="space-y-4">
      {bilgiEylemi ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Bilgilerim</CardTitle>
              <Badge variant="secondary">{ROL_ADI[personel.rol]}</Badge>
            </div>
            <CardDescription>
              Ad soyad ve kullanıcı adınızı değiştirebilirsiniz. Şifreniz ve oturumunuz değişmez.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <HesapBilgiFormu adSoyad={personel.ad_soyad} kullaniciAdi={personel.kullanici_adi} eylem={bilgiEylemi} />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Bilgilerim</CardTitle>
            <CardDescription className="flex items-center gap-1.5">
              <Lock className="size-3.5" aria-hidden />
              Bu bilgiler okul yönetimi tarafından yönetilir, değiştirilemez.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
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
      )}

      <Card>
        <CardHeader>
          <CardTitle>Şifre değiştir</CardTitle>
          <CardDescription>Yeni şifreniz aşağıdaki kuralları sağlamalı.</CardDescription>
        </CardHeader>
        <CardContent>
          <SifreDegistirFormu eylem={personelSifreDegistirAction} />
        </CardContent>
      </Card>

      <OturumGuvenligi kullaniciId={personel.id} eylem={personelOturumlariKapatAction} />
    </div>
  );
}
