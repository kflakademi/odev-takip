import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { CircleCheck, CircleX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Ton = "iyi" | "uyari" | "kotu" | "notr";

const ROZET: Record<Ton, "default" | "secondary" | "destructive" | "outline"> = {
  iyi: "default",
  uyari: "secondary",
  kotu: "destructive",
  notr: "outline",
};

/** Üst sıradaki durum kartı: ikon, başlık, durum rozeti ve kısa açıklama. */
export function DurumKarti({
  ikon: Ikon,
  baslik,
  durum,
  ton,
  alt,
}: {
  ikon: LucideIcon;
  baslik: string;
  durum: string;
  ton: Ton;
  alt?: string;
}) {
  return (
    <Card className="h-full gap-3 px-4">
      <div className="flex items-center justify-between gap-2">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Ikon className="size-4" aria-hidden />
        </span>
        <Badge variant={ROZET[ton]}>{durum}</Badge>
      </div>
      <div className="space-y-0.5">
        <p className="font-medium">{baslik}</p>
        {alt && <p className="text-xs text-muted-foreground">{alt}</p>}
      </div>
    </Card>
  );
}

/** Kullanım sayısı kartı. */
export function SayiKarti({ etiket, sayi, alt }: { etiket: string; sayi: string | number; alt?: string }) {
  return (
    <Card className="h-full gap-1">
      <CardHeader className="gap-1">
        <CardDescription>{etiket}</CardDescription>
        <CardTitle className="text-2xl font-semibold tabular-nums">{sayi}</CardTitle>
        {alt && <p className="text-xs text-muted-foreground">{alt}</p>}
      </CardHeader>
    </Card>
  );
}

/** Etiket-değer satırı (yapılandırma ve güvenlik listeleri). */
export function BilgiSatiri({ etiket, children }: { etiket: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 text-sm">
      <span className="text-muted-foreground">{etiket}</span>
      <span className="text-right font-medium">{children}</span>
    </div>
  );
}

/** Var/yok göstergesi; değerin kendisi asla gösterilmez. */
export function VarYok({ var: varMi, varMetin = "Tanımlı", yokMetin = "Tanımlı değil" }: { var: boolean; varMetin?: string; yokMetin?: string }) {
  return varMi ? (
    <span className="inline-flex items-center gap-1.5 text-primary">
      <CircleCheck className="size-4" aria-hidden />
      {varMetin}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-destructive">
      <CircleX className="size-4" aria-hidden />
      {yokMetin}
    </span>
  );
}

/** Bayt değerini okunur biçimde yazar: 12,4 MB. */
export function boyutYaz(bayt: number): string {
  if (bayt < 1024) return `${bayt} B`;
  const birimler = ["KB", "MB", "GB"];
  let deger = bayt / 1024;
  let i = 0;
  while (deger >= 1024 && i < birimler.length - 1) {
    deger /= 1024;
    i += 1;
  }
  return `${deger.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} ${birimler[i]}`;
}
