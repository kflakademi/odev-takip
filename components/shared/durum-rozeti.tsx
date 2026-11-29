import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { TeslimDurumu } from "@/lib/db/types";

const ETIKET: Record<TeslimDurumu, string> = {
  bekliyor: "Bekliyor",
  onaylandi: "Onaylandı",
  duzeltilmeli: "Düzeltilmeli",
};

const RENK = {
  bekliyor: "secondary",
  onaylandi: "default",
  duzeltilmeli: "destructive",
} as const;

/**
 * Teslim durumu; onaylanan teslimde puan verildiyse yanında gösterilir ("Onaylandı · 85"). Son tarihten sonra
 * gönderilen teslimde ayrıca "Geç teslim" rozeti görünür.
 */
export function DurumRozeti({ durum, puan, gec }: { durum: TeslimDurumu | null; puan?: number | null; gec?: boolean }) {
  if (!durum) return <Badge variant="outline">Teslim edilmedi</Badge>;
  const rozet = (
    <Badge variant={RENK[durum]}>
      {ETIKET[durum]}
      {durum === "onaylandi" && puan != null && <span className="tabular-nums"> · {puan}</span>}
    </Badge>
  );
  if (!gec) return rozet;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {rozet}
      <GecRozeti />
    </span>
  );
}

/** Son tarihten sonra gönderilen teslim. */
export function GecRozeti() {
  return (
    <Badge variant="outline" className="border-amber-500/50 text-amber-700 dark:text-amber-400">
      <Clock aria-hidden />
      Geç teslim
    </Badge>
  );
}
