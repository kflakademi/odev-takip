"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { AtamaSatiri } from "../service";
import { AtamaTablosu } from "./atama-tablosu";

const TUMU = "tumu";

/**
 * Yönetim sayfasındaki "Mevcut atamalar": sınıf seçilerek o sınıfın atamaları kontrol edilir.
 * Her seçenekte atama sayısı görünür; atanmamış sınıflar da listelenir ki eksik atama fark edilsin.
 */
export function SinifliAtamalar({
  atamalar,
  siniflar,
}: {
  atamalar: AtamaSatiri[];
  siniflar: { id: string; ad: string }[];
}) {
  const [secili, setSecili] = useState(TUMU);
  const sayi = (id: string) => (id === TUMU ? atamalar.length : atamalar.filter((a) => a.sinifId === id).length);
  const gorunen = secili === TUMU ? atamalar : atamalar.filter((a) => a.sinifId === secili);
  const secenekler = [{ id: TUMU, ad: "Tümü" }, ...siniflar];

  return (
    <>
      <div
        role="group"
        aria-label="Atamaları sınıfa göre süz"
        className="grid grid-cols-3 gap-2 px-6 sm:flex sm:flex-wrap"
      >
        {secenekler.map((s) => {
          const aktif = s.id === secili;
          const n = sayi(s.id);
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={aktif}
              onClick={() => setSecili(s.id)}
              className={cn(
                "flex h-10 min-w-0 items-center justify-between gap-2 rounded-lg border px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:h-9 sm:justify-center",
                aktif ? "border-primary bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-accent/50",
              )}
            >
              <span className="truncate">{s.ad}</span>
              <span
                className={cn(
                  "min-w-6 shrink-0 rounded-full px-1.5 text-xs tabular-nums",
                  aktif
                    ? "bg-primary-foreground/20"
                    : n === 0
                      ? "bg-destructive/10 text-destructive"
                      : "bg-muted text-muted-foreground",
                )}
              >
                {n}
              </span>
            </button>
          );
        })}
      </div>
      <AtamaTablosu atamalar={gorunen} sinifGoster={secili === TUMU} />
    </>
  );
}
