"use client";

import { useActionState, useState, useTransition } from "react";
import { CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { FormMesaji } from "@/components/shared/form-mesaji";
import { TarihSaatSecici } from "@/components/shared/tarih-saat-secici";
import type { FormDurumu } from "@/lib/validations";

/** Öğretmen: tek öğrencinin son tarihini uzatır veya var olan uzatmayı kaldırır. */
export function SureUzatButonu({
  ogrenciAdi,
  odevSonTarihi,
  varsayilan,
  uzatildi,
  eylem,
  kaldir,
}: {
  ogrenciAdi: string;
  /** Ödevin herkes için geçerli son tarihi (okunur metin). */
  odevSonTarihi: string;
  /** Pencere açıldığında seçili gelecek tarih (`datetime-local`, Türkiye saati). */
  varsayilan: string;
  uzatildi: boolean;
  eylem: (onceki: FormDurumu, fd: FormData) => Promise<FormDurumu>;
  kaldir: () => Promise<FormDurumu>;
}) {
  const [acik, setAcik] = useState(false);
  const [kaldirSonucu, setKaldirSonucu] = useState<FormDurumu>();
  const [kaldiriliyor, kaldirBaslat] = useTransition();
  const [durum, gonder, bekliyor] = useActionState(async (onceki: FormDurumu, fd: FormData) => {
    const s = await eylem(onceki, fd);
    if (s?.tamam) setAcik(false);
    return s;
  }, undefined);

  return (
    <Dialog
      open={acik}
      onOpenChange={(v) => {
        setAcik(v);
        if (v) setKaldirSonucu(undefined);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" aria-label={`${ogrenciAdi} için süre uzat`}>
          <CalendarClock data-icon="inline-start" />
          <span className="hidden sm:inline">{uzatildi ? "Süreyi değiştir" : "Süre uzat"}</span>
          <span className="sm:hidden">Süre</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Süre uzat</DialogTitle>
          <DialogDescription>
            {ogrenciAdi} için yeni son tarih. Ödevin son tarihi ({odevSonTarihi}) diğer öğrenciler için değişmez.
          </DialogDescription>
        </DialogHeader>
        {acik && (
          <form action={gonder} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="uzatma-tarihi">Yeni son tarih</Label>
              <TarihSaatSecici id="uzatma-tarihi" name="sonTarih" varsayilan={varsayilan} />
            </div>
            <FormMesaji hata={durum?.hata ?? kaldirSonucu?.hata} />
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
              {uzatildi ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  disabled={kaldiriliyor || bekliyor}
                  onClick={() =>
                    kaldirBaslat(async () => {
                      const s = await kaldir();
                      setKaldirSonucu(s);
                      if (s?.tamam) setAcik(false);
                    })
                  }
                >
                  Uzatmayı kaldır
                </Button>
              ) : (
                <span />
              )}
              <Button type="submit" disabled={bekliyor || kaldiriliyor}>
                Kaydet
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
