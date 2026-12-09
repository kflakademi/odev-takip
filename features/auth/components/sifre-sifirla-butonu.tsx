"use client";

import { useState, useTransition } from "react";
import { KeyRound } from "lucide-react";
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
import { FormMesaji } from "@/components/shared/form-mesaji";
import type { FormDurumu } from "@/lib/validations";
import { sifreSifirlaAction } from "../actions";

export function SifreSifirlaButonu({ ogrenciId, ogrenciAdi }: { ogrenciId: string; ogrenciAdi: string }) {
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
        <Button variant="outline" size="sm">
          <KeyRound data-icon="inline-start" />
          Şifre sıfırla
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Şifre sıfırlansın mı?</DialogTitle>
          <DialogDescription>
            {ogrenciAdi} adlı öğrencinin şifresi silinecek ve açık oturumları kapanacak. Öğrenci okul numarası ve TC
            kimlik numarasının son 4 hanesiyle (ör. 160.2820) girip yeni şifresini belirleyecek.
          </DialogDescription>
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
              onClick={() => baslat(async () => setSonuc(await sifreSifirlaAction(ogrenciId)))}
            >
              Sıfırla
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
