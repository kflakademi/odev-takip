"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

export interface SinifSecenegi {
  /** "dersId|sinifId" */
  deger: string;
  sinifAdi: string;
  dersAdi: string;
}

/**
 * Ödevin verileceği sınıfları kutucuklarla seçtirir; aynı ödev birden fazla sınıfa verilebilir.
 * Öğretmen birden fazla ders veriyorsa sınıflar ders başlıkları altında gruplanır.
 * Seçimler forma her biri ayrı "atama" alanı olarak gider.
 */
export function SinifSecici({
  secenekler,
  secili,
  onDegis,
}: {
  secenekler: SinifSecenegi[];
  secili: Set<string>;
  onDegis: (yeni: Set<string>) => void;
}) {
  // Map.groupBy eski iOS sürümlerinde olmadığı için elle gruplanır.
  const grupMap = new Map<string, SinifSecenegi[]>();
  for (const s of secenekler) grupMap.set(s.dersAdi, [...(grupMap.get(s.dersAdi) ?? []), s]);
  const gruplar = [...grupMap];
  const cokDers = gruplar.length > 1;

  function degistir(degerler: string[], sec: boolean) {
    const yeni = new Set(secili);
    for (const d of degerler) {
      if (sec) yeni.add(d);
      else yeni.delete(d);
    }
    onDegis(yeni);
  }

  return (
    <div className="space-y-4">
      {[...secili].map((d) => (
        <input key={d} type="hidden" name="atama" value={d} />
      ))}
      {gruplar.map(([dersAdi, liste]) => {
        const degerler = liste.map((s) => s.deger);
        const hepsi = degerler.every((d) => secili.has(d));
        return (
          <div key={dersAdi} className="space-y-2">
            <div className="flex min-h-9 items-center justify-between gap-2">
              <span className="min-w-0 truncate text-xs font-medium text-muted-foreground" title={dersAdi}>
                {cokDers ? dersAdi : `${dersAdi} dersi`}
              </span>
              {liste.length > 1 && (
                // Görünüşte küçük bağlantı, dokunma alanı parmak için yeterince büyük (36 px).
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="-mr-2 h-9 shrink-0 px-2 text-xs"
                  onClick={() => degistir(degerler, !hepsi)}
                >
                  {hepsi ? "Seçimi temizle" : "Tümünü seç"}
                </Button>
              )}
            </div>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {liste.map((s) => {
                const id = `sinif-${s.deger}`;
                return (
                  <li key={s.deger}>
                    <label
                      htmlFor={id}
                      className="flex h-full min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 transition-colors select-none hover:bg-muted/60 has-[[aria-checked=true]]:border-primary has-[[aria-checked=true]]:bg-primary/5 lg:min-h-10"
                    >
                      <Checkbox
                        id={id}
                        checked={secili.has(s.deger)}
                        onCheckedChange={(v) => degistir([s.deger], v === true)}
                        aria-label={`${s.sinifAdi} ${s.dersAdi}`}
                      />
                      {/* Uzun sınıf adı kesilmez, en fazla iki satıra iner. */}
                      <span className="line-clamp-2 leading-snug font-medium break-words">{s.sinifAdi}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
