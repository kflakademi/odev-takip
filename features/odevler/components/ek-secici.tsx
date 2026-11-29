"use client";

import { useRef, useState, useTransition } from "react";
import { FileText, Image as ImageIcon, LoaderCircle, Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EN_FAZLA_EK, MAKS_EK_BAYT } from "@/lib/storage/sinirlar";
import { boyutYaz } from "@/lib/utils";
import { EK_KABUL, ekHazirla, toplamBayt, type HazirEk } from "./ek-hazirla";

export type SeciliEk = HazirEk & { id: number };

/** Yeni ödev formunda isteğe bağlı yönerge dosyaları (fotoğraf veya PDF); seçimler forma gönderilirken eklenir. */
export function EkSecici({
  ekler,
  onDegis,
  baslikGizli = false,
}: {
  ekler: SeciliEk[];
  onDegis: (ekler: SeciliEk[]) => void;
  /** Başlık sayfada zaten yazıyorsa (adım adım formda) yalnızca ekran okuyuculara söylenir. */
  baslikGizli?: boolean;
}) {
  const girdi = useRef<HTMLInputElement>(null);
  const sayac = useRef(0);
  const [hata, setHata] = useState<string>();
  const [isleniyor, baslat] = useTransition();
  const kalan = EN_FAZLA_EK - ekler.length;

  function sec(e: React.ChangeEvent<HTMLInputElement>) {
    const dosyalar = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (dosyalar.length === 0) return;
    setHata(undefined);
    baslat(async () => {
      const yeni: SeciliEk[] = [];
      for (const d of dosyalar.slice(0, kalan)) {
        try {
          yeni.push({ ...(await ekHazirla(d)), id: ++sayac.current });
        } catch (h) {
          setHata(h instanceof Error ? h.message : "Dosya eklenemedi.");
        }
      }
      if (dosyalar.length > kalan) setHata(`Bir ödeve en fazla ${EN_FAZLA_EK} dosya eklenebilir.`);
      const sonuc = [...ekler, ...yeni];
      if (toplamBayt(sonuc) > MAKS_EK_BAYT) {
        setHata("Dosyaların toplamı 4 MB'ı geçemez. Daha küçük bir dosya seçin.");
        return;
      }
      onDegis(sonuc);
    });
  }

  return (
    // min-w-0: fieldset varsayılan olarak içeriği kadar genişler; uzun dosya adı kutuyu ekrandan taşırmasın.
    <fieldset className="min-w-0 space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <legend className={baslikGizli ? "sr-only" : "text-sm font-medium"}>Dosyalar</legend>
        <span className="text-xs text-muted-foreground">İsteğe bağlı · fotoğraf veya PDF, en fazla {EN_FAZLA_EK}</span>
      </div>
      {ekler.length > 0 && (
        <ul className="divide-y rounded-lg border">
          {ekler.map((e) => (
            <li key={e.id} className="flex items-center gap-3 py-1.5 pr-1.5 pl-3">
              {e.tur === "pdf" ? (
                <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              ) : (
                <ImageIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              )}
              <span className="min-w-0 flex-1 truncate text-sm" title={e.ad}>
                {e.ad}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{boyutYaz(e.blob.size)}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 shrink-0"
                aria-label={`${e.ad} dosyasını çıkar`}
                onClick={() => onDegis(ekler.filter((k) => k.id !== e.id))}
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <input ref={girdi} type="file" accept={EK_KABUL} multiple hidden onChange={sec} />
      <Button
        type="button"
        variant="outline"
        className="h-11 w-full text-base sm:w-auto lg:h-9 lg:text-sm"
        disabled={isleniyor || kalan <= 0}
        onClick={() => girdi.current?.click()}
      >
        {isleniyor ? (
          <LoaderCircle className="animate-spin" data-icon="inline-start" />
        ) : (
          <Paperclip data-icon="inline-start" />
        )}
        Dosya ekle
      </Button>
      {hata && (
        <p className="text-sm text-destructive" role="alert">
          {hata}
        </p>
      )}
    </fieldset>
  );
}
