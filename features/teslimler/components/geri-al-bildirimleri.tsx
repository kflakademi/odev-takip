"use client";

import { useEffect, useRef, useState } from "react";
import { Check, MessageSquareWarning, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { IncelemeKarti } from "../service";

export interface GeriAlinabilir {
  kart: IncelemeKarti;
  durum: "onaylandi" | "duzeltilmeli";
  puan?: number | null;
}

/** Bu kadar yana kaydırılan bildirim kapanır. */
const KAPATMA_ESIGI = 80;
const GORUNEN_EN_FAZLA = 3;
const CIKIS_MS = 200;

/**
 * Kaydırmalı incelemede her karardan sonra ekranın altından çıkan geri alma bildirimleri. En yeni bildirim
 * öncekilerin önüne gelir; eskiler arkasında üst üste kenarlarından görünür (yığın tek bildirim yüksekliğinde
 * kalır, karar düğmelerini kapatmaz). Yığına dokununca veya fareyle üzerine gelince hepsi açılır.
 * Alttaki mavi çubuk öğrenciye bildirimin gideceği ana kadar boşalır; süre dolunca bildirim kendiliğinden
 * kapanır. Yana kaydırarak da kapatılabilir (karar geçerli kalır).
 */
export function GeriAlBildirimleri({
  liste,
  sureMs,
  onGeriAl,
  onKapat,
}: {
  liste: GeriAlinabilir[];
  sureMs: number;
  onGeriAl: (g: GeriAlinabilir) => void;
  onKapat: (g: GeriAlinabilir) => void;
}) {
  const [acikIstendi, setAcikIstendi] = useState(false);
  if (liste.length === 0) return null;
  const acik = acikIstendi && liste.length > 1;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      aria-live="polite"
    >
      <div
        className={
          acik
            ? "flex w-full max-w-md min-w-0 flex-col gap-2"
            : "grid w-full max-w-md grid-cols-[minmax(0,1fr)] [grid-template-areas:'yigin']"
        }
        onPointerEnter={(e) => e.pointerType === "mouse" && setAcikIstendi(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setAcikIstendi(false)}
      >
        {liste.map((g, sira) => {
          // Kapalı yığında: en yeni önde, her eski bildirim biraz yukarıda ve küçük; üçten fazlası görünmez.
          const arkada = !acik && sira > 0;
          return (
            <div
              key={g.kart.teslimId}
              className={acik ? undefined : "self-end [grid-area:yigin]"}
              style={
                acik
                  ? undefined
                  : {
                      zIndex: liste.length - sira,
                      transform: `translateY(${-sira * 10}px) scale(${1 - sira * 0.05})`,
                      transformOrigin: "top center",
                      opacity: sira < GORUNEN_EN_FAZLA ? 1 : 0,
                      transition: "transform 200ms ease-out, opacity 200ms ease-out",
                    }
              }
              // Arkadaki bildirimin görünen kenarına dokununca yığın açılır.
              onClickCapture={(e) => {
                if (!arkada) return;
                e.stopPropagation();
                e.preventDefault();
                setAcikIstendi(true);
              }}
            >
              <div className={arkada ? "pointer-events-auto [&_*]:pointer-events-none" : undefined}>
                <Bildirim
                  g={g}
                  sureMs={sureMs}
                  sayi={!acik && sira === 0 && liste.length > 1 ? liste.length : undefined}
                  onGeriAl={() => onGeriAl(g)}
                  onKapat={() => onKapat(g)}
                />
              </div>
            </div>
          );
        })}
        {acik && (
          <Button
            variant="secondary"
            size="sm"
            className="pointer-events-auto self-center shadow-sm"
            onClick={() => setAcikIstendi(false)}
          >
            Daralt
          </Button>
        )}
      </div>
    </div>
  );
}

function Bildirim({
  g,
  sureMs,
  sayi,
  onGeriAl,
  onKapat,
}: {
  g: GeriAlinabilir;
  sureMs: number;
  /** Kapalı yığının önündeki bildirimde toplam bildirim sayısı. */
  sayi?: number;
  onGeriAl: () => void;
  onKapat: () => void;
}) {
  const [dx, setDx] = useState(0);
  const [cikiyor, setCikiyor] = useState<number | null>(null);
  const [surukleniyor, setSurukleniyor] = useState(false);
  const baslangic = useRef<number | null>(null);
  // Bırakıldığında son kaydırma mesafesi okunur (durum güncellemesi henüz işlenmemiş olabilir).
  const mesafe = useRef(0);
  const onay = g.durum === "onaylandi";

  return (
    <div
      role="status"
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) return;
        baslangic.current = e.clientX;
        setSurukleniyor(true);
        try {
          // Parmak bildirimin dışına kaysa da hareket izlenir.
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Yakalama desteklenmiyorsa olaylar yine bildirimin üzerinden gelir.
        }
      }}
      onPointerMove={(e) => {
        if (baslangic.current === null) return;
        mesafe.current = e.clientX - baslangic.current;
        setDx(mesafe.current);
      }}
      onPointerUp={() => {
        if (baslangic.current === null) return;
        baslangic.current = null;
        setSurukleniyor(false);
        const son = mesafe.current;
        mesafe.current = 0;
        if (Math.abs(son) >= KAPATMA_ESIGI) {
          setCikiyor(son > 0 ? 1 : -1);
          // Kayarak çıkma bitince listeden kaldırılır.
          setTimeout(onKapat, CIKIS_MS);
        } else setDx(0);
      }}
      onPointerCancel={() => {
        baslangic.current = null;
        setSurukleniyor(false);
        setDx(0);
      }}
      className="pointer-events-auto w-full max-w-md touch-pan-y animate-in overflow-hidden rounded-xl border bg-popover text-sm text-popover-foreground shadow-lg duration-200 select-none fade-in slide-in-from-bottom-4"
      style={{
        transform: cikiyor !== null ? `translateX(${cikiyor * 120}%)` : `translateX(${dx}px)`,
        opacity: cikiyor !== null ? 0 : 1 - Math.min(0.6, Math.abs(dx) / 250),
        transition: surukleniyor ? "none" : `transform ${CIKIS_MS}ms ease-out, opacity ${CIKIS_MS}ms ease-out`,
      }}
    >
      <div className="flex items-center gap-3 py-2.5 pr-2.5 pl-3.5">
        {onay ? (
          <Check className="size-4 shrink-0 text-primary" aria-hidden />
        ) : (
          <MessageSquareWarning className="size-4 shrink-0 text-destructive" aria-hidden />
        )}
        <span className="min-w-0 flex-1 truncate">
          <span className="font-medium">{g.kart.ogrenciAdi}</span>{" "}
          {onay ? (g.puan != null ? `onaylandı · ${g.puan} puan` : "onaylandı") : "için düzeltme istendi"}
        </span>
        {sayi && (
          <span className="shrink-0 rounded-full bg-muted px-1.5 text-xs text-muted-foreground tabular-nums">
            +{sayi - 1}
          </span>
        )}
        <Button size="sm" variant="outline" className="shrink-0" onClick={onGeriAl}>
          <Undo2 data-icon="inline-start" />
          Geri al
        </Button>
      </div>
      {/* Öğrenciye bildirimin gideceği ana kadar boşalan süre çubuğu. */}
      <SureCubugu sureMs={sureMs} onBitti={onKapat} />
    </div>
  );
}

/** Soldan sağa boşalan süre çubuğu; süre dolunca `onBitti` çağrılır. */
function SureCubugu({ sureMs, onBitti }: { sureMs: number; onBitti: () => void }) {
  const cubuk = useRef<HTMLDivElement>(null);
  const bitti = useRef(onBitti);
  useEffect(() => {
    bitti.current = onBitti;
  });
  useEffect(() => {
    const el = cubuk.current;
    if (!el) return;
    const animasyon = el.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], {
      duration: sureMs,
      easing: "linear",
      fill: "forwards",
    });
    animasyon.onfinish = () => bitti.current();
    return () => animasyon.cancel();
  }, [sureMs]);
  return (
    <div className="h-1 bg-primary/15">
      <div ref={cubuk} className="h-full origin-left bg-primary" />
    </div>
  );
}
