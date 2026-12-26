"use client";

import { useActionState, useState } from "react";
import { SifreGirdisi } from "@/components/shared/sifre-girdisi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMesaji } from "@/components/shared/form-mesaji";
import type { FormDurumu } from "@/lib/validations";

/** Kendi ad soyad ve kullanıcı adını değiştirme formu; onay için mevcut şifre istenir. */
export function HesapBilgiFormu({
  adSoyad,
  kullaniciAdi,
  eylem,
}: {
  adSoyad: string;
  kullaniciAdi: string;
  eylem: (onceki: FormDurumu, fd: FormData) => Promise<FormDurumu>;
}) {
  // Başarılı kayıttan sonra şifre alanı temizlensin diye yeniden oluşturulur.
  const [surum, setSurum] = useState(0);
  // Kontrollü alanlar: React gönderimden sonra formu sıfırlar; hata olunca (ör. yanlış şifre) yazılanlar kaybolmasın.
  const [ad, setAd] = useState(adSoyad);
  const [kadi, setKadi] = useState(kullaniciAdi);
  const [durum, gonder, bekliyor] = useActionState(async (onceki: FormDurumu, fd: FormData) => {
    const s = await eylem(onceki, fd);
    if (s?.tamam) setSurum((v) => v + 1);
    return s;
  }, undefined);

  return (
    <form action={gonder} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="bilgi-ad">Ad soyad</Label>
          <Input
            id="bilgi-ad"
            name="adSoyad"
            value={ad}
            onChange={(e) => setAd(e.target.value)}
            maxLength={100}
            className="h-11 text-base"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bilgi-kadi">Kullanıcı adı</Label>
          <Input
            id="bilgi-kadi"
            name="kullaniciAdi"
            value={kadi}
            onChange={(e) => setKadi(e.target.value)}
            autoCapitalize="none"
            autoComplete="username"
            maxLength={64}
            className="h-11 text-base"
            required
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="bilgi-sifre">Mevcut şifre</Label>
        <SifreGirdisi
          key={surum}
          id="bilgi-sifre"
          name="mevcutSifre"
          autoComplete="current-password"
          className="h-11 text-base"
          required
        />
        <p className="text-xs text-muted-foreground">Değişikliği onaylamak için mevcut şifrenizi girin.</p>
      </div>
      <FormMesaji hata={durum?.hata} mesaj={durum?.mesaj} />
      <Button type="submit" className="h-11 w-full text-base sm:w-auto" disabled={bekliyor}>
        Bilgilerimi kaydet
      </Button>
    </form>
  );
}
