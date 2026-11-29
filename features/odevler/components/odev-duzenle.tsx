"use client";

import { useActionState, useState } from "react";
import { Pencil } from "lucide-react";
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
import { TarihSaatSecici } from "@/components/shared/tarih-saat-secici";
import type { FormDurumu } from "@/lib/validations";
import { FotoSayisiSecici } from "./foto-sayisi-secici";
import { GecTeslimAnahtari } from "./gec-teslim-anahtari";

/** Ödevin başlık, açıklama, fotoğraf sınırı ve son tarihini düzenler. Eylem sunucu bileşeninde ödev kimliğiyle bağlanır. */
export function OdevDuzenleButonu({
  baslik,
  aciklama,
  sonTarih,
  maksFoto,
  gecTeslim,
  eylem,
}: {
  baslik: string;
  aciklama: string;
  maksFoto: number;
  gecTeslim: boolean;
  /** `datetime-local` biçiminde, Türkiye saati. */
  sonTarih: string;
  eylem: (onceki: FormDurumu, fd: FormData) => Promise<FormDurumu>;
}) {
  const [acik, setAcik] = useState(false);
  const [durum, gonder, bekliyor] = useActionState(async (onceki: FormDurumu, fd: FormData) => {
    const s = await eylem(onceki, fd);
    if (s?.tamam) setAcik(false);
    return s;
  }, undefined);

  return (
    <Dialog open={acik} onOpenChange={setAcik}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Pencil data-icon="inline-start" />
          Düzenle
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Ödevi düzenle</DialogTitle>
          <DialogDescription>
            Değişiklikler öğrencilere hemen yansır. Süresi dolmuş ödeve ileri bir son tarih verirseniz öğrenciler
            yeniden teslim edebilir.
          </DialogDescription>
        </DialogHeader>
        {/* Pencere her açılışta güncel değerlerle yeniden oluşturulur. */}
        {acik && (
          <form action={gonder} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="duzenle-baslik">Başlık</Label>
              <Input id="duzenle-baslik" name="baslik" defaultValue={baslik} maxLength={200} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="duzenle-aciklama">Açıklama</Label>
              <Textarea id="duzenle-aciklama" name="aciklama" defaultValue={aciklama} rows={4} maxLength={2000} />
            </div>
            <FotoSayisiSecici id="duzenle-maks-foto" varsayilan={maksFoto} />
            <div className="space-y-2">
              <Label htmlFor="duzenle-son-tarih">Son tarih</Label>
              <TarihSaatSecici id="duzenle-son-tarih" name="sonTarih" varsayilan={sonTarih} />
            </div>
            <GecTeslimAnahtari id="duzenle-gec-teslim" varsayilan={gecTeslim} />
            <FormMesaji hata={durum?.hata} />
            <Button type="submit" disabled={bekliyor}>
              Kaydet
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
