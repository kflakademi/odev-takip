import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

export function SayfaBasligi({
  baslik,
  aciklama,
  geri,
  eylem,
}: {
  baslik: string;
  aciklama?: ReactNode;
  geri?: { href: string; etiket: string };
  eylem?: ReactNode;
}) {
  return (
    <div className="mb-6 space-y-3">
      {geri && (
        <Link
          href={geri.href}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
          {geri.etiket}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{baslik}</h1>
          {aciklama && <p className="text-sm text-muted-foreground">{aciklama}</p>}
        </div>
        {eylem}
      </div>
    </div>
  );
}
