"use client";

import { useState } from "react";
import { ClipboardList } from "lucide-react";
import { BosDurum } from "@/components/shared/bos-durum";
import { cn } from "@/lib/utils";
import type { OgrenciOdevSatiri } from "@/lib/odev-durumu";
import { OdevAciliyetListesi } from "./odev-aciliyet-listesi";

const FILTRELER = [
  { deger: "tumu", etiket: "Tümü", bos: "Henüz ödev yok" },
  { deger: "duzeltilmeli", etiket: "Düzeltilmeli", bos: "Düzeltme istenen ödevin yok" },
  { deger: "bekliyor", etiket: "Bekliyor", bos: "Onay bekleyen ödevin yok" },
  { deger: "onaylandi", etiket: "Onaylandı", bos: "Henüz onaylanan ödevin yok" },
] as const;

type Filtre = (typeof FILTRELER)[number]["deger"];

const uyar = (s: OgrenciOdevSatiri, f: Filtre) => f === "tumu" || s.teslim?.durum === f;

/**
 * Öğrencinin ödev listesi ve teslim durumuna göre süzme: Tümü, Düzeltilmeli, Bekliyor (öğretmen onayı),
 * Onaylandı. Seçim anında uygulanır; her seçenekte o durumdaki ödev sayısı görünür.
 */
export function FiltreliOdevListesi({
  satirlar,
  dersGoster = false,
}: {
  satirlar: OgrenciOdevSatiri[];
  dersGoster?: boolean;
}) {
  const [filtre, setFiltre] = useState<Filtre>("tumu");
  const gorunen = satirlar.filter((s) => uyar(s, filtre));
  const secili = FILTRELER.find((f) => f.deger === filtre)!;

  return (
    <div className="space-y-4">
      <div role="group" aria-label="Teslim durumuna göre süz" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {FILTRELER.map((f) => {
          const sayi = satirlar.filter((s) => uyar(s, f.deger)).length;
          const aktif = f.deger === filtre;
          return (
            <button
              key={f.deger}
              type="button"
              aria-pressed={aktif}
              onClick={() => setFiltre(f.deger)}
              className={cn(
                "flex h-10 items-center justify-between gap-2 rounded-lg border px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:h-9 sm:justify-center",
                aktif
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card text-foreground hover:bg-accent/50",
              )}
            >
              {f.etiket}
              <span
                className={cn(
                  "min-w-6 rounded-full px-1.5 text-xs tabular-nums",
                  aktif ? "bg-primary-foreground/20" : "bg-muted text-muted-foreground",
                )}
              >
                {sayi}
              </span>
            </button>
          );
        })}
      </div>

      {gorunen.length === 0 ? (
        <BosDurum ikon={ClipboardList} baslik={secili.bos} />
      ) : (
        <OdevAciliyetListesi satirlar={gorunen} dersGoster={dersGoster} />
      )}
    </div>
  );
}
