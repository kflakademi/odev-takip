"use client";

import { useActionState, useState } from "react";
import { KeyRound, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormMesaji } from "@/components/shared/form-mesaji";
import { cn } from "@/lib/utils";
import { kodOlusturAction } from "../actions";
import { KOD_SURELERI, VARSAYILAN_KOD_SURESI, type KodSuresi } from "../sabitler";

const ALAN = "h-11 text-base lg:h-9 lg:text-sm";

/** Sınıf ve geçerlilik süresi seçilerek etkinleştirme kodu oluşturulur; sınıfın eski kodu kapanır. */
export function KodOlusturFormu({
  siniflar,
}: {
  siniflar: { id: string; ad: string; bekleyen: number; kodVar: boolean }[];
}) {
  const [sinifId, setSinifId] = useState(siniflar.find((s) => s.bekleyen > 0)?.id ?? siniflar[0]?.id ?? "");
  const [dakika, setDakika] = useState<KodSuresi>(VARSAYILAN_KOD_SURESI);
  const [durum, gonder, bekliyor] = useActionState(kodOlusturAction, undefined);
  const secili = siniflar.find((s) => s.id === sinifId);

  return (
    <form action={gonder} className="space-y-4">
      <input type="hidden" name="dakika" value={dakika} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="kod-sinif">Sınıf</Label>
          <Select name="sinifId" value={sinifId} onValueChange={setSinifId}>
            <SelectTrigger id="kod-sinif" className={`w-full ${ALAN}`}>
              <SelectValue placeholder="Sınıf seçin" />
            </SelectTrigger>
            <SelectContent>
              {siniflar.map((s) => (
                <SelectItem key={s.id} value={s.id} className="py-2.5 text-base lg:py-1.5 lg:text-sm">
                  {s.ad} · {s.bekleyen === 0 ? "herkes etkin" : `${s.bekleyen} öğrenci bekliyor`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <fieldset className="min-w-0 space-y-2">
          <legend className="mb-2 text-sm font-medium">Geçerlilik süresi</legend>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Geçerlilik süresi">
            {KOD_SURELERI.map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={d === dakika}
                onClick={() => setDakika(d)}
                className={cn(
                  "h-11 rounded-lg border text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:h-9",
                  d === dakika ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent/50",
                )}
              >
                {d} dk
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      {secili?.kodVar && (
        <p className="text-sm text-muted-foreground">
          {secili.ad} için geçerli bir kod var; yeni kod oluşturulursa eski kod hemen geçersiz olur.
        </p>
      )}
      <FormMesaji hata={durum?.hata} mesaj={durum?.mesaj} />
      <Button type="submit" className={`w-full sm:w-auto ${ALAN}`} disabled={bekliyor || !sinifId}>
        {bekliyor ? <LoaderCircle className="animate-spin" data-icon="inline-start" /> : <KeyRound data-icon="inline-start" />}
        Kod oluştur
      </Button>
    </form>
  );
}
