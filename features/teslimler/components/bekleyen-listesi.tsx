import Link from "next/link";
import { CheckCheck, ChevronRight, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { BekleyenTeslim } from "../service";

/**
 * Öğretmen ana sayfasındaki küçük "Onay bekleyen ödevler" kutusu. Öğrenciler tek tek listelenmez;
 * kutuya dokununca tüm bekleyen teslimler kaydırmalı incelemede açılır.
 */
export function BekleyenListesi({ teslimler }: { teslimler: BekleyenTeslim[] }) {
  if (teslimler.length === 0) {
    return (
      <Card className="mb-6 py-4">
        <CardHeader className="flex flex-row items-center gap-3 px-4">
          <div className="rounded-lg bg-muted p-2 text-muted-foreground">
            <CheckCheck className="size-5" aria-hidden />
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <CardTitle className="text-base">Onay bekleyen ödevler</CardTitle>
            <CardDescription>Şu an onay bekleyen teslim yok.</CardDescription>
          </div>
        </CardHeader>
      </Card>
    );
  }

  const odevSayisi = new Set(teslimler.map((t) => t.odevId)).size;
  const gecSayisi = teslimler.filter((t) => t.gec).length;
  return (
    <Link
      href="/ogretmen/bekleyenler"
      className="group mb-6 block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      aria-label={`Onay bekleyen ${teslimler.length} teslimi kaydırarak incele`}
    >
      <Card className="py-4 ring-primary/40 transition-colors group-hover:bg-accent/40">
        <CardHeader className="flex flex-row items-center gap-3 px-4">
          <div className="rounded-lg bg-primary/15 p-2 text-primary">
            <Layers className="size-5" aria-hidden />
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base">Onay bekleyen ödevler</CardTitle>
              <Badge className="tabular-nums">{teslimler.length}</Badge>
              {gecSayisi > 0 && (
                <Badge
                  variant="outline"
                  className="border-amber-500/50 text-amber-700 tabular-nums dark:text-amber-400"
                >
                  {gecSayisi} geç teslim
                </Badge>
              )}
            </div>
            <CardDescription>
              {odevSayisi > 1 ? `${odevSayisi} ödevde ${teslimler.length} teslim` : `${teslimler.length} teslim`} ·
              Kaydırarak onayla veya düzeltme iste
            </CardDescription>
          </div>
          <ChevronRight
            className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </CardHeader>
      </Card>
    </Link>
  );
}
