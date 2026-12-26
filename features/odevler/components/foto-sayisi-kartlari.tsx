"use client";

import { Image as ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { EN_FAZLA_FOTO } from "@/lib/storage/sinirlar";

const SECENEKLER = Array.from({ length: EN_FAZLA_FOTO }, (_, i) => i + 1);

/** Sayı kadar üst üste binen sayfa çizimi (en fazla 4 katman görünür). */
function SayfaYigini({ adet, secili }: { adet: number; secili: boolean }) {
  const katman = Math.min(adet, 4);
  return (
    <span className="relative block h-10 w-9" aria-hidden>
      {Array.from({ length: katman }, (_, i) => {
        const ust = i === katman - 1;
        const kayma = (katman - 1 - i) * 3;
        return (
          <span
            key={i}
            className={cn(
              "absolute flex h-8 w-6 items-center justify-center rounded-[4px] border bg-card transition-colors",
              ust && secili && "border-primary bg-primary/10",
            )}
            style={{ left: kayma + 3, top: 6 - kayma / 1.5 }}
          >
            {ust && <ImageIcon className={cn("size-3", secili ? "text-primary" : "text-muted-foreground")} />}
          </span>
        );
      })}
    </span>
  );
}

/**
 * Öğrencinin gönderebileceği en fazla fotoğraf (sayfa) sayısı: her seçenek sayfa yığını çizimiyle gösterilir.
 * Forma "maksFoto" olarak gider.
 */
export function FotoSayisiKartlari({ deger, onDegis }: { deger: number; onDegis: (n: number) => void }) {
  return (
    <div role="radiogroup" aria-label="En fazla fotoğraf sayısı" className="grid grid-cols-5 gap-2">
      <input type="hidden" name="maksFoto" value={deger} />
      {SECENEKLER.map((n) => {
        const secili = n === deger;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={secili}
            aria-label={`${n} fotoğraf`}
            onClick={() => onDegis(n)}
            onKeyDown={(e) => {
              // Ok tuşlarıyla seçenekler arasında gezilir.
              const fark = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!fark) return;
              e.preventDefault();
              const yeni = Math.min(EN_FAZLA_FOTO, Math.max(1, n + fark));
              onDegis(yeni);
              (
                e.currentTarget.parentElement?.querySelectorAll("button")[yeni - 1] as HTMLButtonElement | undefined
              )?.focus();
            }}
            tabIndex={secili ? 0 : -1}
            className={cn(
              "flex flex-col items-center gap-1 rounded-lg border px-1 py-2.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              secili ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary" : "hover:bg-accent/50",
            )}
          >
            <SayfaYigini adet={n} secili={secili} />
            <span className={cn("text-base font-semibold tabular-nums", secili && "text-primary")}>{n}</span>
            <span className="text-[0.7rem] leading-none text-muted-foreground">sayfa</span>
          </button>
        );
      })}
    </div>
  );
}
