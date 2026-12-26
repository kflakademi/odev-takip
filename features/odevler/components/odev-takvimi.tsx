"use client";

import { useMemo, useState } from "react";
import { tr } from "react-day-picker/locale";
import { CalendarCheck } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import type { OgrenciOdevSatiri } from "@/lib/odev-durumu";
import { OdevAciliyetListesi } from "./odev-aciliyet-listesi";

export type TakvimSatiri = OgrenciOdevSatiri & { gun: string };

const iki = (n: number) => String(n).padStart(2, "0");
const anahtar = (d: Date) => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
function tarih(gun: string): Date {
  const [y, a, g] = gun.split("-").map(Number);
  return new Date(y, a - 1, g);
}

const YAPILACAK = new Set(["yaklasan", "yapilacak"]);

/**
 * Öğrencinin ödev takvimi: son tarihi olan günler işaretlidir (kırmızı: yapılacak ödev var, gri: hepsi
 * gönderildi veya süresi geçti). Bir güne dokununca o günün ödevleri listelenir.
 */
export function OdevTakvimi({ satirlar, bugun }: { satirlar: TakvimSatiri[]; bugun: string }) {
  const [secili, setSecili] = useState<Date>(() => tarih(bugun));
  const gunler = useMemo(() => {
    const m = new Map<string, TakvimSatiri[]>();
    for (const s of satirlar) m.set(s.gun, [...(m.get(s.gun) ?? []), s]);
    return m;
  }, [satirlar]);

  const yapilacakGunler: Date[] = [];
  const digerGunler: Date[] = [];
  for (const [gun, liste] of gunler) {
    (liste.some((s) => YAPILACAK.has(s.aciliyet)) ? yapilacakGunler : digerGunler).push(tarih(gun));
  }
  const gununOdevleri = gunler.get(anahtar(secili)) ?? [];
  const baslik = secili.toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="grid gap-4 lg:grid-cols-[22rem_1fr] lg:items-start">
      <Card className="py-3">
        <CardContent className="px-2 sm:px-4">
          <Calendar
            mode="single"
            required
            locale={tr}
            selected={secili}
            onSelect={setSecili}
            defaultMonth={secili}
            className="mx-auto w-full max-w-sm p-0 [--cell-size:--spacing(10)]"
            classNames={{ root: "w-full" }}
            modifiers={{ yapilacak: yapilacakGunler, diger: digerGunler }}
            modifiersClassNames={{
              yapilacak:
                "after:pointer-events-none after:absolute after:bottom-1 after:left-1/2 after:size-1.5 after:-translate-x-1/2 after:rounded-full after:bg-destructive",
              diger:
                "after:pointer-events-none after:absolute after:bottom-1 after:left-1/2 after:size-1.5 after:-translate-x-1/2 after:rounded-full after:bg-muted-foreground/50",
            }}
          />
          <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-destructive" aria-hidden />
              Yapılacak ödev
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-muted-foreground/50" aria-hidden />
              Gönderildi veya süresi geçti
            </span>
          </div>
        </CardContent>
      </Card>

      <section className="space-y-3" aria-live="polite">
        <h2 className="text-base font-semibold first-letter:uppercase">{baslik}</h2>
        {gununOdevleri.length === 0 ? (
          <Card className="items-center gap-2 py-8 text-center text-sm text-muted-foreground">
            <CalendarCheck className="size-6" aria-hidden />
            Bu gün son tarihi olan ödev yok.
          </Card>
        ) : (
          <OdevAciliyetListesi satirlar={gununOdevleri} dersGoster />
        )}
      </section>
    </div>
  );
}
