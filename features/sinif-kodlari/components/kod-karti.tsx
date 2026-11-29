"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Timer, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IslemDugmesi } from "@/components/shared/islem-dugmesi";
import { OranCubugu } from "@/components/shared/oran-cubugu";
import { kodSonlandirAction } from "../actions";
import type { SinifEtkinlesme } from "../service";

const ikiHane = (n: number) => String(n).padStart(2, "0");

/** Bitişe kalan süre (dk:sn); süre dolunca sayfa yenilenir ve kod kartı kalkar. */
function KalanSure({ bitis }: { bitis: string }) {
  const router = useRouter();
  const [simdi, setSimdi] = useState<number | null>(null);
  useEffect(() => {
    const guncelle = () => setSimdi(Date.now());
    guncelle();
    const z = window.setInterval(guncelle, 1000);
    return () => window.clearInterval(z);
  }, []);
  const kalan = simdi === null ? null : Math.max(0, Math.floor((Date.parse(bitis) - simdi) / 1000));
  useEffect(() => {
    if (kalan === 0) router.refresh();
  }, [kalan, router]);
  return (
    <span className="inline-flex items-center gap-1.5 tabular-nums" aria-live="off">
      <Timer className="size-4" aria-hidden />
      {kalan === null ? "--:--" : `${ikiHane(Math.floor(kalan / 60))}:${ikiHane(kalan % 60)}`} kaldı
    </span>
  );
}

/**
 * Sınıfın geçerli kodu: tahtaya yazılacak kadar büyük rakamlar, kalan süre, kaç öğrencinin etkinleştirdiği
 * ve henüz etkinleştirmeyenlerin listesi. Liste canlı yenilemeyle güncellenir.
 */
export function KodKarti({ veri }: { veri: SinifEtkinlesme & { kod: NonNullable<SinifEtkinlesme["kod"]> } }) {
  const { sinif, toplam, bekleyenler, kod } = veri;
  const etkin = toplam - bekleyenler.length;
  const oran = toplam === 0 ? 100 : Math.round((etkin / toplam) * 100);

  return (
    <Card className="ring-primary/40">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="text-lg">{sinif.ad}</CardTitle>
        <Badge variant="secondary" className="text-sm">
          <KalanSure bitis={kod.bitis} />
        </Badge>
      </CardHeader>
      <CardContent className="space-y-5">
        <p
          className="rounded-xl bg-muted py-5 text-center font-mono text-5xl font-semibold tracking-[0.2em] tabular-nums sm:text-6xl"
          aria-label={`Kod: ${kod.kod.split("").join(" ")}`}
        >
          {kod.kod.slice(0, 3)}
          <span className="inline-block w-3 sm:w-4" aria-hidden />
          {kod.kod.slice(3)}
        </p>
        <OranCubugu oran={oran} etiket={`${etkin} / ${toplam} öğrenci etkinleştirdi`} />
        {bekleyenler.length > 0 ? (
          <details className="group rounded-lg border">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium select-none">
              Henüz etkinleştirmeyenler ({bekleyenler.length})
              <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <ul className="max-h-64 divide-y overflow-y-auto border-t text-sm">
              {bekleyenler.map((o) => (
                <li key={o.id} className="flex items-center gap-3 px-3 py-2">
                  <span className="w-14 shrink-0 text-muted-foreground tabular-nums">{o.okulNo}</span>
                  <span className="min-w-0 truncate">{o.adSoyad}</span>
                </li>
              ))}
            </ul>
          </details>
        ) : (
          <p className="text-sm text-muted-foreground">Sınıftaki herkes hesabını etkinleştirdi.</p>
        )}
        <IslemDugmesi
          etiket="Kodu kapat"
          ikon={<X data-icon="inline-start" />}
          eylem={kodSonlandirAction.bind(null, kod.id, sinif.id)}
        />
      </CardContent>
    </Card>
  );
}
