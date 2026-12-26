"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { FormDurumu } from "@/lib/validations";
import { FormMesaji } from "./form-mesaji";

/** Geri alınması zor işlemler (silme gibi) için onay penceresi açan buton. */
export function OnayliIslemButonu({
  etiket,
  ikon,
  baslik,
  aciklama,
  onayEtiketi,
  eylem,
}: {
  etiket: string;
  ikon?: ReactNode;
  baslik: string;
  aciklama: string;
  onayEtiketi: string;
  eylem: () => Promise<FormDurumu>;
}) {
  const [acik, setAcik] = useState(false);
  const [sonuc, setSonuc] = useState<FormDurumu>();
  const [bekliyor, baslat] = useTransition();

  return (
    <Dialog
      open={acik}
      onOpenChange={(v) => {
        setAcik(v);
        if (v) setSonuc(undefined);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
          {ikon}
          {etiket}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{baslik}</DialogTitle>
          <DialogDescription>{aciklama}</DialogDescription>
        </DialogHeader>
        <FormMesaji hata={sonuc?.hata} mesaj={sonuc?.mesaj} />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{sonuc?.tamam ? "Kapat" : "Vazgeç"}</Button>
          </DialogClose>
          {!sonuc?.tamam && (
            <Button
              variant="destructive"
              disabled={bekliyor}
              onClick={() =>
                baslat(async () => {
                  const s = await eylem();
                  setSonuc(s);
                  if (s?.tamam) setAcik(false);
                })
              }
            >
              {onayEtiketi}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
