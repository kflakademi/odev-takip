"use client";

import { useState, type ReactNode } from "react";
import { ExternalLink, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { boyutYaz } from "@/lib/utils";
import { BuyutecIsareti, FotoGoruntuleyici } from "./foto-galerisi";

export interface GorunenEk {
  adres: string;
  ad: string;
  tur: "foto" | "pdf";
  bayt: number;
  /** Öğretmen sayfasında her ekin yanında kaldırma düğmesi. */
  kaldir?: ReactNode;
}

/**
 * Ödevin yönerge ekleri: fotoğraflar küçük resim olarak (dokununca tam ekran), PDF'ler satır olarak
 * (yeni sekmede açılır). Adresler sunucuda erişimi denetleyip süreli depo adresine yönlendirir.
 */
export function OdevEkleri({ ekler }: { ekler: GorunenEk[] }) {
  const [acik, setAcik] = useState<number | null>(null);
  const fotolar = ekler.filter((e) => e.tur === "foto");
  const pdfler = ekler.filter((e) => e.tur === "pdf");
  if (ekler.length === 0) return null;

  return (
    <div className="space-y-3">
      {fotolar.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {fotolar.map((e, i) => (
            <li key={e.adres} className="relative">
              <button
                type="button"
                onClick={() => setAcik(i)}
                className="group relative block aspect-square w-full overflow-hidden rounded-lg border bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                aria-label={`${e.ad} fotoğrafını büyüt`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- erişim denetimli yönlendirme adresi */}
                <img src={e.adres} alt={e.ad} className="size-full object-cover" />
                <BuyutecIsareti kucuk />
              </button>
              {e.kaldir && <div className="absolute top-1 right-1">{e.kaldir}</div>}
            </li>
          ))}
        </ul>
      )}
      {pdfler.length > 0 && (
        <ul className="divide-y rounded-lg border">
          {pdfler.map((e) => (
            <li key={e.adres} className="flex items-center gap-3 px-3 py-2">
              <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium" title={e.ad}>
                  {e.ad}
                </div>
                <div className="text-xs text-muted-foreground">PDF · {boyutYaz(e.bayt)}</div>
              </div>
              <Button asChild variant="outline" size="sm" className="shrink-0">
                <a href={e.adres} target="_blank" rel="noopener noreferrer">
                  <ExternalLink data-icon="inline-start" />
                  Aç
                </a>
              </Button>
              {e.kaldir}
            </li>
          ))}
        </ul>
      )}
      <FotoGoruntuleyici
        fotolar={fotolar.map((e) => e.adres)}
        alt="Ödev eki"
        acikSayfa={acik}
        onKapat={() => setAcik(null)}
      />
    </div>
  );
}
