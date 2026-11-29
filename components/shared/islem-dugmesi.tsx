"use client";

import { useState, useTransition, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormMesaji } from "@/components/shared/form-mesaji";
import type { FormDurumu } from "@/lib/validations";

/** Tek seferlik işlem düğmesi (temizliği çalıştır, diğer oturumları kapat gibi); sonucu altında gösterir. */
export function IslemDugmesi({
  etiket,
  ikon,
  eylem,
}: {
  etiket: string;
  ikon?: ReactNode;
  eylem: () => Promise<FormDurumu>;
}) {
  const [sonuc, setSonuc] = useState<FormDurumu>();
  const [bekliyor, baslat] = useTransition();

  return (
    <div className="space-y-3">
      <Button
        variant="outline"
        className="h-11 w-full text-base sm:h-9 sm:w-auto sm:text-sm"
        disabled={bekliyor}
        onClick={() => {
          setSonuc(undefined);
          baslat(async () => setSonuc(await eylem().catch(() => ({ hata: "Bağlantı hatası. Tekrar deneyin." }))));
        }}
      >
        {bekliyor ? <LoaderCircle className="animate-spin" data-icon="inline-start" /> : ikon}
        {etiket}
      </Button>
      <FormMesaji hata={sonuc?.hata} mesaj={sonuc?.mesaj} />
    </div>
  );
}
