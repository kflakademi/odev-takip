"use client";

import { Clock } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

/**
 * Ödevin geç teslim ayarı: açıkken son tarihten sonra da teslim alınır, o teslimler "geç" işaretlenir.
 * Forma "gecTeslim" olarak gider (açıkken "on").
 */
export function GecTeslimAnahtari({
  id,
  acik,
  onDegis,
  varsayilan,
}: {
  id: string;
  /** Kontrollü kullanım (adım adım form). */
  acik?: boolean;
  onDegis?: (acik: boolean) => void;
  /** Kontrolsüz kullanım (düzenleme penceresi). */
  varsayilan?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
      <div className="flex min-w-0 gap-3">
        <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
        <div className="space-y-1">
          <Label htmlFor={id} className="leading-snug">
            Geç teslim edilebilir
          </Label>
          <p className="text-xs text-muted-foreground">
            Açıksa öğrenciler son tarihten sonra da gönderebilir; bu teslimler size ve öğrenciye &quot;geç teslim&quot;
            olarak görünür.
          </p>
        </div>
      </div>
      <Switch
        id={id}
        name="gecTeslim"
        checked={acik}
        defaultChecked={varsayilan}
        onCheckedChange={onDegis}
        className="mt-0.5"
      />
    </div>
  );
}
