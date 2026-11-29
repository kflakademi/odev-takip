"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMesaji } from "@/components/shared/form-mesaji";
import { SifreAlanlari } from "@/components/shared/sifre-alanlari";
import type { FormDurumu } from "@/lib/validations";

/** Öğrenci ve personel için ortak şifre değiştirme formu; eylem sayfa tarafından verilir. */
export function SifreDegistirFormu({ eylem }: { eylem: (onceki: FormDurumu, fd: FormData) => Promise<FormDurumu> }) {
  const [hazir, setHazir] = useState(false);
  // Başarılı değişimden sonra alanlar temizlensin diye şifre alanları yeniden oluşturulur.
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
        <Label htmlFor="mevcutSifre">Mevcut şifre</Label>
        <Input
          id="mevcutSifre"
          name="mevcutSifre"
          type="password"
          autoComplete="current-password"
          className="h-11 text-base"
          required
        />
      </div>
      <SifreAlanlari key={surum} onHazir={setHazir} />
      <FormMesaji hata={durum?.hata} mesaj={durum?.mesaj} />
      <Button type="submit" className="h-11 w-full text-base sm:w-auto" disabled={bekliyor || !hazir}>
        Şifreyi değiştir
      </Button>
    </form>
  );
}
