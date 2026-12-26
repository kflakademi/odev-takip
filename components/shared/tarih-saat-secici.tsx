"use client";

import { useState } from "react";
import { tr } from "react-day-picker/locale";
import { CalendarIcon, ChevronDown, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const iki = (n: number) => String(n).padStart(2, "0");
const gunDegeri = (d: Date) => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;

function gunuOku(deger: string): Date {
  const [y, a, g] = deger.split("-").map(Number);
  return new Date(y, a - 1, g);
}

/**
 * shadcn takvim + saat alanı. Forma `datetime-local` biçiminde (2026-12-01T17:00) tek bir gizli
 * değer gönderir; sunucu bu değeri Türkiye saati olarak yorumlar.
 */
export function TarihSaatSecici({
  id,
  name,
  varsayilan,
  gecmisSecilemez = true,
}: {
  id: string;
  name: string;
  varsayilan: string;
  gecmisSecilemez?: boolean;
}) {
  const [baslangicGunu, baslangicSaati] = varsayilan.split("T");
  const [gun, setGun] = useState<Date>(() => gunuOku(baslangicGunu));
  const [saat, setSaat] = useState(baslangicSaati ?? "23:59");
  const [acik, setAcik] = useState(false);
  // "Bugün" render sırasında değil, takvim açılırken hesaplanır (önceden render edilen sayfada eskimesin).
  const [bugun, setBugun] = useState<Date | null>(null);

  function acKapat(v: boolean) {
    if (v) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      setBugun(d);
    }
    setAcik(v);
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <input type="hidden" name={name} value={`${gunDegeri(gun)}T${saat}`} />
      <Popover open={acik} onOpenChange={acKapat}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            className="h-11 min-w-0 justify-between text-base font-normal sm:flex-1 lg:h-9 lg:text-sm"
          >
            <span className="flex min-w-0 items-center gap-2">
              <CalendarIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="truncate">
                {gun.toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              </span>
            </span>
            <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto overflow-hidden p-0" align="start">
          <Calendar
            className="[--cell-size:--spacing(10)] lg:[--cell-size:--spacing(9)]"
            mode="single"
            locale={tr}
            selected={gun}
            defaultMonth={gun}
            captionLayout="dropdown"
            disabled={gecmisSecilemez && bugun ? { before: bugun } : undefined}
            onSelect={(d) => {
              if (d) setGun(d);
              setAcik(false);
            }}
          />
        </PopoverContent>
      </Popover>
      <div className="relative sm:w-36">
        <Clock
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="time"
          aria-label="Saat"
          value={saat}
          onChange={(e) => e.target.value && setSaat(e.target.value)}
          step={60}
          required
          className="h-11 appearance-none bg-background pl-8 text-base md:text-base lg:h-9 lg:text-sm [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
        />
      </div>
    </div>
  );
}
