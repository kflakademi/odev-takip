"use client";

import { useActionState, useState } from "react";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { FormDurumu } from "@/lib/validations";
import { FormMesaji } from "./form-mesaji";
import { SifreAlanlari } from "./sifre-alanlari";

/**
 * Bir personel hesabına (öğretmen, idare) yeni geçici şifre verir. Eylem sunucu bileşeninde hesap kimliğiyle
 * bağlanır; eski şifre geçersiz olur ve hesabın açık oturumları kapanır.
 */
export function SifreBelirleButonu({
  hesapAdi,
  eylem,
}: {
  hesapAdi: string;
  eylem: (onceki: FormDurumu, fd: FormData) => Promise<FormDurumu>;
}) {
  const [acik, setAcik] = useState(false);
  const [hazir, setHazir] = useState(false);
  const [durum, gonder, bekliyor] = useActionState(eylem, undefined);

  return (
    <Dialog
      open={acik}
      onOpenChange={(v) => {
        setAcik(v);
        setHazir(false);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <KeyRound data-icon="inline-start" />
          Şifre sıfırla
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{hesapAdi} için yeni şifre</DialogTitle>
          <DialogDescription>
            Eski şifre geçersiz olur ve hesabın açık oturumları kapanır. Bu şifreyi kişiye siz iletin; kişi bu şifreyle
            giriş yapınca devam etmeden önce kendi şifresini belirler.
          </DialogDescription>
        </DialogHeader>
        {durum?.tamam ? (
          <FormMesaji mesaj={durum.mesaj} />
        ) : (
          <form action={gonder} className="space-y-4">
            <SifreAlanlari etiket="Yeni şifre" onHazir={setHazir} />
            <FormMesaji hata={durum?.hata} />
            <Button type="submit" disabled={bekliyor || !hazir}>
              Şifreyi kaydet
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
