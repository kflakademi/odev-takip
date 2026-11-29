"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import { FotoGalerisi } from "@/components/shared/foto-galerisi";

/**
 * İmzalı (kısa süreli) adreslerden teslim sayfalarını gösterir; dokununca büyür, dosya yoksa bilgi verir.
 * Sayfa canlı yenilendikçe sunucu her seferinde yeni imzalı adres üretir; `surum` (teslim zamanı)
 * değişmedikçe ilk adresler korunur ki fotoğraflar tekrar tekrar indirilmesin.
 */
export function FotoGorunumu({ urller, alt, surum }: { urller: string[]; alt: string; surum?: string }) {
  const [sabit, setSabit] = useState({ urller, surum });
  const [hatali, setHatali] = useState(false);
  if (surum !== sabit.surum) {
    setSabit({ urller, surum });
    setHatali(false);
  }

  if (hatali) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
        <ImageOff className="size-4" aria-hidden />
        Fotoğraf yüklenemedi. Sayfayı yenileyip tekrar deneyin.
      </div>
    );
  }
  return <FotoGalerisi fotolar={sabit.urller} alt={alt} onError={() => setHatali(true)} className="max-h-[32rem]" />;
}
