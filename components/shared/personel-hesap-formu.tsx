"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { FormDurumu } from "@/lib/validations";
import { FormMesaji } from "./form-mesaji";
import { SifreAlanlari } from "./sifre-alanlari";

/** Personel hesabı (öğretmen veya idare) oluşturma formu: ad soyad, kullanıcı adı ve şifre kurallarına uyan ilk şifre. */
export function PersonelHesapFormu({
  eylem,
  idOnEki,
  gonderEtiketi,
  not,
}: {
  eylem: (onceki: FormDurumu, fd: FormData) => Promise<FormDurumu>;
  /** Aynı sayfada birden fazla form olursa alan kimlikleri çakışmasın. */
  idOnEki: string;
  gonderEtiketi: string;
  not: string;
}) {
  const [hazir, setHazir] = useState(false);
  // Başarıdan sonra şifre alanları (kontrollü) temizlensin diye yeniden oluşturulur.
  const [surum, setSurum] = useState(0);
  const [durum, gonder, bekliyor] = useActionState(async (onceki: FormDurumu, fd: FormData) => {
    const s = await eylem(onceki, fd);
    if (s?.tamam) {
      setSurum((v) => v + 1);
      setHazir(false);
    }
    return s;
  }, undefined);
  return (
    <form action={gonder} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={`${idOnEki}-ad`}>Ad soyad</Label>
        <Input id={`${idOnEki}-ad`} name="adSoyad" maxLength={100} required key={`ad-${surum}`} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idOnEki}-kadi`}>Kullanıcı adı</Label>
        <Input
          id={`${idOnEki}-kadi`}
          name="kullaniciAdi"
          autoCapitalize="none"
          autoComplete="off"
          maxLength={64}
          required
          key={`kadi-${surum}`}
        />
      </div>
      <SifreAlanlari key={surum} etiket="İlk şifre" onHazir={setHazir} />
      <p className="text-xs text-muted-foreground">{not}</p>
      <FormMesaji hata={durum?.hata} mesaj={durum?.mesaj} />
      <Button type="submit" disabled={bekliyor || !hazir}>
        {gonderEtiketi}
      </Button>
    </form>
  );
}
