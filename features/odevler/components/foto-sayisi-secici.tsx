"use client";

import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EN_FAZLA_FOTO, VARSAYILAN_FOTO } from "@/lib/storage/sinirlar";

const SECENEKLER = Array.from({ length: EN_FAZLA_FOTO }, (_, i) => i + 1);

/** Öğrencinin bu ödev için gönderebileceği en fazla fotoğraf (sayfa) sayısı; forma "maksFoto" olarak gider. */
export function FotoSayisiSecici({
  id,
  varsayilan = VARSAYILAN_FOTO,
  className = "",
}: {
  id: string;
  varsayilan?: number;
  /** Seçici kutusunun boyutu (formun diğer alanlarıyla aynı yükseklik için). */
  className?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>En fazla fotoğraf sayısı</Label>
      <Select name="maksFoto" defaultValue={String(varsayilan)}>
        <SelectTrigger id={id} className={`w-full ${className}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SECENEKLER.map((n) => (
            <SelectItem key={n} value={String(n)} className="py-2.5 text-base lg:py-1.5 lg:text-sm">
              {n === 1 ? "1 fotoğraf (tek sayfa)" : `${n} fotoğraf`}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground">
        Öğrenci bu ödev için en fazla bu kadar sayfa fotoğrafı gönderebilir.
      </p>
    </div>
  );
}
