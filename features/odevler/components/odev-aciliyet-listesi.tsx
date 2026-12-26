import Link from "next/link";
import { ChevronRight, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DurumRozeti } from "@/components/shared/durum-rozeti";
import { tarihYaz } from "@/lib/tarih";
import type { OdevAciliyeti, OgrenciOdevSatiri } from "@/lib/odev-durumu";

function kalanSure(saat: number): string {
  if (saat < 1) return "1 saatten az kaldı";
  if (saat < 24) return `${Math.ceil(saat)} saat kaldı`;
  return `${Math.ceil(saat / 24)} gün kaldı`;
}

const KART: Record<OdevAciliyeti, string> = {
  yaklasan: "bg-destructive/5 ring-destructive/40",
  yapilacak: "",
  gecikti: "opacity-60",
  bekliyor: "",
  tamamlandi: "opacity-60",
};

/**
 * Öğrencinin ödev listesi (ders sayfası ve Tüm ödevler sayfası). Satırlar serviste aciliyete göre
 * sıralanmış gelir: yaklaşanlar uyarıyla en üstte, onaylananlar ve süresi geçenler silik en altta.
 */
export function OdevAciliyetListesi({
  satirlar,
  dersGoster = false,
}: {
  satirlar: OgrenciOdevSatiri[];
  dersGoster?: boolean;
}) {
  return (
    <ul className="grid gap-3">
      {satirlar.map(({ odev, ders, teslim, aciliyet, kalanSaat }) => (
        <li key={odev.id}>
          <Link href={`/ogrenci/odevler/${odev.id}`} className="group block rounded-xl">
            <Card
              className={`transition-colors group-hover:bg-accent/40 ${
                // Süresi geçmiş ama hâlâ geç teslim edilebilen ödev silik gösterilmez.
                aciliyet === "gecikti" && odev.gec_teslim ? "" : KART[aciliyet]
              }`}
            >
              <CardHeader className="flex flex-row items-center gap-3">
                {aciliyet === "yaklasan" && (
                  <TriangleAlert className="size-5 shrink-0 text-destructive" aria-label="Son tarihi yaklaşıyor" />
                )}
                <div className="min-w-0 flex-1 space-y-1.5">
                  {dersGoster && <p className="text-xs font-medium text-muted-foreground">{ders.ad}</p>}
                  <CardTitle className={`truncate ${aciliyet === "yaklasan" ? "font-semibold" : ""}`}>
                    {odev.baslik}
                  </CardTitle>
                  <CardDescription className={aciliyet === "yaklasan" ? "text-foreground/80" : undefined}>
                    Son tarih: {tarihYaz(odev.son_tarih)}
                  </CardDescription>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <DurumRozeti durum={teslim?.durum ?? null} puan={teslim?.puan} gec={teslim?.gec} />
                    {aciliyet === "yaklasan" && <Badge variant="destructive">{kalanSure(kalanSaat)}</Badge>}
                    {aciliyet === "gecikti" &&
                      (odev.gec_teslim ? (
                        <Badge variant="outline" className="border-amber-500/50 text-amber-700 dark:text-amber-400">
                          Süre doldu · geç teslim açık
                        </Badge>
                      ) : (
                        <Badge variant="destructive">Süre doldu</Badge>
                      ))}
                    {odev.asilSonTarih && <Badge variant="outline">Süre uzatıldı</Badge>}
                  </div>
                </div>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </CardHeader>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}
