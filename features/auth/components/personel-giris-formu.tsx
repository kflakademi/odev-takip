"use client";

import { useActionState, useState } from "react";
import { SifreGirdisi } from "@/components/shared/sifre-girdisi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMesaji } from "@/components/shared/form-mesaji";
import { TurnstileKutusu } from "@/components/shared/turnstile-kutusu";
import { personelGirisAction } from "../actions";

export function PersonelGirisFormu({ turnstile }: { turnstile: { acik: boolean; siteKey: string } }) {
  const [durum, eylem, bekliyor] = useActionState(personelGirisAction, undefined);
  // Turnstile açıksa kutu onaylanana kadar giriş düğmesi kapalıdır.
  const [dogrulandi, setDogrulandi] = useState(false);

  return (
    <form action={eylem} className="space-y-5" noValidate>
      <div className="space-y-2">
        <Label htmlFor="kullaniciAdi">Kullanıcı adı</Label>
        <Input
          id="kullaniciAdi"
          name="kullaniciAdi"
          autoComplete="username"
          autoCapitalize="none"
          defaultValue={durum?.kullaniciAdi}
          className="h-11 text-base"
          autoFocus
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="sifre">Şifre</Label>
        <SifreGirdisi
          id="sifre"
          name="sifre"
          autoComplete="current-password"
          className="h-11 text-base"
          required
        />
      </div>
      {turnstile.acik && <TurnstileKutusu siteKey={turnstile.siteKey} sifirla={durum} onHazir={setDogrulandi} />}
      <FormMesaji hata={durum?.hata} />
      <Button type="submit" className="h-11 w-full text-base" disabled={bekliyor || (turnstile.acik && !dogrulandi)}>
        Giriş yap
      </Button>
    </form>
  );
}
