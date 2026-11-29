"use client";

import { useActionState, useState, useTransition } from "react";
import { Check, Image as ImageIcon, MessageSquareWarning } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormMesaji } from "@/components/shared/form-mesaji";
import { FotoIskeleti } from "@/components/shared/iskeletler";
import type { TeslimDurumu } from "@/lib/db/types";
import { fotoUrlAction, kararAction } from "../actions";
import { FotoGorunumu } from "./foto-gorunumu";

/** Fotoğrafı açar (istek anında kısa süreli imzalı adres alınır) ve onay/düzeltme kararını gönderir. */
export function TeslimKarar({
  teslimId,
  ogrenciAdi,
  durum,
  not,
  puan,
  fotoSayisi,
}: {
  teslimId: string;
  ogrenciAdi: string;
  durum: TeslimDurumu;
  not: string | null;
  puan: number | null;
  fotoSayisi: number;
}) {
  const [acik, setAcik] = useState(false);
  // undefined: henüz alınmadı, null: alınamadı
  const [urller, setUrller] = useState<string[] | null | undefined>(undefined);
  const [yukleniyor, baslat] = useTransition();
  const [sonuc, eylem, gonderiliyor] = useActionState(kararAction, undefined);

  function ac(v: boolean) {
    setAcik(v);
    if (v && fotoSayisi > 0) baslat(async () => setUrller(await fotoUrlAction(teslimId)));
    if (!v) setUrller(undefined);
  }

  return (
    <Dialog open={acik} onOpenChange={ac}>
      <DialogTrigger asChild>
        <Button variant={durum === "bekliyor" ? "default" : "outline"} size="sm">
          <ImageIcon data-icon="inline-start" />
          {durum === "bekliyor" ? "İncele" : "Aç"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{ogrenciAdi}</DialogTitle>
          <DialogDescription>Fotoğrafı inceleyip onaylayın veya not yazarak düzeltme isteyin.</DialogDescription>
        </DialogHeader>

        {fotoSayisi === 0 ? (
          <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
            Fotoğraf saklama süresi dolduğu için silindi.
          </p>
        ) : urller === null || urller?.length === 0 ? (
          <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Fotoğraf açılamadı.</p>
        ) : yukleniyor || urller === undefined ? (
          <div role="status" aria-label="Fotoğraf yükleniyor">
            <FotoIskeleti className="h-80" />
          </div>
        ) : (
          <FotoGorunumu urller={urller} alt={`${ogrenciAdi} teslim fotoğrafı`} />
        )}

        <form action={eylem} className="space-y-3">
          <input type="hidden" name="teslimId" value={teslimId} />
          <div className="space-y-2">
            <Label htmlFor={`puan-${teslimId}`}>
              Puan{" "}
              <span className="font-normal text-muted-foreground">(isteğe bağlı, 0-100, onaylarken kaydedilir)</span>
            </Label>
            <Input
              id={`puan-${teslimId}`}
              name="puan"
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              step={1}
              defaultValue={puan ?? ""}
              placeholder="ör. 85"
              className="h-11 w-32 text-base lg:h-9 lg:text-sm"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`not-${teslimId}`}>Not (düzeltme için zorunlu)</Label>
            <Textarea id={`not-${teslimId}`} name="not" rows={3} maxLength={500} defaultValue={not ?? ""} />
          </div>
          <FormMesaji hata={sonuc?.hata} mesaj={sonuc?.mesaj} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Button type="submit" name="durum" value="onaylandi" disabled={gonderiliyor}>
              <Check data-icon="inline-start" />
              Onayla
            </Button>
            <Button type="submit" name="durum" value="duzeltilmeli" variant="destructive" disabled={gonderiliyor}>
              <MessageSquareWarning data-icon="inline-start" />
              Düzeltme iste
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
