import Link from "next/link";
import { ChevronRight, Plus, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { OranCubugu } from "@/components/shared/oran-cubugu";
import type { Ders, Sinif } from "@/lib/db/types";

export interface AtamaKarti {
  ders: Ders;
  sinif: Sinif;
  oran: { odevSayisi: number; bekleyen: number; oran: number };
}

/**
 * Öğretmen ana sayfasındaki sınıf-ders kartları. Başlık sınıftır, ders altında yazar.
 * Kartın tamamı ödev listesine götürür; içindeki düğmeler kartın üstünde kendi işlerini yapar.
 */
export function AtamaKartlari({ kartlar }: { kartlar: AtamaKarti[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {kartlar.map(({ ders, sinif, oran }) => {
        const odevler = `/ogretmen/odevler?ders=${ders.id}&sinif=${sinif.id}`;
        return (
          <li key={`${ders.id}-${sinif.id}`}>
            <Card className="group relative h-full transition-colors has-[a[data-kart]:hover]:bg-accent/40 has-[a[data-kart]:focus-visible]:ring-3 has-[a[data-kart]:focus-visible]:ring-ring/50">
              {/* Kartın tamamını kaplayan bağlantı; düğmeler bunun üstünde (z-10) durur. */}
              <Link
                href={odevler}
                data-kart
                className="absolute inset-0 z-0 rounded-xl outline-none"
                aria-label={`${sinif.ad} ${ders.ad} ödevleri`}
              />
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <CardTitle className="text-lg font-semibold">{sinif.ad}</CardTitle>
                    <CardDescription>
                      {ders.ad} · {oran.odevSayisi} ödev
                    </CardDescription>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {oran.bekleyen > 0 && <Badge variant="secondary">{oran.bekleyen} bekliyor</Badge>}
                    <ChevronRight
                      className="size-5 text-muted-foreground transition-transform group-has-[a[data-kart]:hover]:translate-x-0.5"
                      aria-hidden
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <OranCubugu oran={oran.oran} />
              </CardContent>
              {/* Satırın boş yerleri karta tıklamış sayılır; yalnızca düğmeler kendi işini yapar. */}
              <CardFooter className="pointer-events-none relative z-10 flex flex-wrap gap-2 *:pointer-events-auto">
                <Button asChild size="sm" variant="outline">
                  <Link href={odevler}>Ödevler</Link>
                </Button>
                <Button asChild size="sm" variant="ghost">
                  <Link href={`/ogretmen/siniflar/${sinif.id}`}>
                    <Users data-icon="inline-start" />
                    Öğrenciler
                  </Link>
                </Button>
                <Button asChild size="sm" variant="ghost">
                  <Link href={`/ogretmen/odevler/yeni?atama=${ders.id}|${sinif.id}`}>
                    <Plus data-icon="inline-start" />
                    Ödev ver
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
