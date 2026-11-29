"use client";

import { useRef, useSyncExternalStore } from "react";
import { Switch as SwitchPrimitive } from "radix-ui";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { TEMA_ANAHTARI } from "@/lib/tema";

const KAYDIRMA_ESIGI = 12;

/** Sayfada şu an koyu tema uygulanıyor mu (head betiği ilk durumu kurar). */
function koyuMu(): boolean {
  return document.documentElement.classList.contains("dark");
}

function uygula(koyu: boolean) {
  document.documentElement.classList.toggle("dark", koyu);
  document.documentElement.style.colorScheme = koyu ? "dark" : "light";
}

/** Kayıtlı seçim yoksa cihaz ayarı izlenir; seçim yapılınca o kullanılır. */
function abone(bildir: () => void) {
  const medya = matchMedia("(prefers-color-scheme: dark)");
  const cihazDegisti = () => {
    try {
      if (!localStorage.getItem(TEMA_ANAHTARI)) uygula(medya.matches);
    } catch {
      uygula(medya.matches);
    }
  };
  // Aynı sayfadaki diğer seçicilerle ve başka sekmelerle eşitlenir.
  const gozlemci = new MutationObserver(bildir);
  gozlemci.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  const baskaSekme = (e: StorageEvent) => {
    if (e.key === TEMA_ANAHTARI) uygula(e.newValue === "koyu" || (e.newValue !== "acik" && medya.matches));
  };
  medya.addEventListener("change", cihazDegisti);
  window.addEventListener("storage", baskaSekme);
  return () => {
    gozlemci.disconnect();
    medya.removeEventListener("change", cihazDegisti);
    window.removeEventListener("storage", baskaSekme);
  };
}

function sec(koyu: boolean) {
  try {
    localStorage.setItem(TEMA_ANAHTARI, koyu ? "koyu" : "acik");
  } catch {
    // Gizli sekmede kayıt tutulamazsa yalnızca bu sayfada uygulanır.
  }
  uygula(koyu);
}

/**
 * Açık / koyu tema anahtarı (shadcn Switch tabanlı). Topuzda güneş veya ay görünür; dokunarak veya
 * sağa-sola kaydırarak değişir. Seçim bu cihazda saklanır; hiç seçim yapılmadıysa cihaz ayarı izlenir.
 */
export function TemaSecici({ className }: { className?: string }) {
  const koyu = useSyncExternalStore(abone, koyuMu, () => false);
  const baslangic = useRef<number | null>(null);
  const kaydirildi = useRef(false);

  return (
    <SwitchPrimitive.Root
      checked={koyu}
      onCheckedChange={(v) => {
        // Kaydırma hareketi zaten uygulandıysa ardından gelen tıklama yok sayılır.
        if (kaydirildi.current) {
          kaydirildi.current = false;
          return;
        }
        sec(v);
      }}
      onPointerDown={(e) => {
        baslangic.current = e.clientX;
        kaydirildi.current = false;
      }}
      onPointerUp={(e) => {
        if (baslangic.current === null) return;
        const fark = e.clientX - baslangic.current;
        baslangic.current = null;
        if (Math.abs(fark) >= KAYDIRMA_ESIGI) {
          kaydirildi.current = true;
          sec(fark > 0);
        }
      }}
      aria-label={koyu ? "Koyu tema açık. Açık temaya geç" : "Açık tema açık. Koyu temaya geç"}
      title={koyu ? "Açık temaya geç" : "Koyu temaya geç"}
      className={cn(
        "peer relative inline-flex h-7 w-12 shrink-0 cursor-pointer touch-none items-center rounded-full border border-transparent bg-input/80 p-0.5 transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=checked]:bg-primary/25",
        className,
      )}
    >
      {/* Yolun iki ucundaki silik simgeler: topuzun gideceği yönü gösterir. */}
      <Sun className="pointer-events-none absolute left-1.5 size-3.5 text-muted-foreground/60" aria-hidden />
      <Moon className="pointer-events-none absolute right-1.5 size-3.5 text-muted-foreground/60" aria-hidden />
      <SwitchPrimitive.Thumb className="pointer-events-none relative z-10 flex size-6 items-center justify-center rounded-full bg-background shadow-sm ring-0 transition-transform duration-200 ease-out data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0">
        {koyu ? (
          <Moon className="size-3.5 text-primary" aria-hidden />
        ) : (
          <Sun className="size-3.5 text-amber-500" aria-hidden />
        )}
      </SwitchPrimitive.Thumb>
    </SwitchPrimitive.Root>
  );
}
