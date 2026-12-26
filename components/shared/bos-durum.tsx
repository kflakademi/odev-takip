import type { LucideIcon } from "lucide-react";

export function BosDurum({ ikon: Ikon, baslik, aciklama }: { ikon: LucideIcon; baslik: string; aciklama?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-12 text-center">
      <Ikon className="size-8 text-muted-foreground" aria-hidden />
      <p className="font-medium">{baslik}</p>
      {aciklama && <p className="max-w-sm text-sm text-muted-foreground">{aciklama}</p>}
    </div>
  );
}
