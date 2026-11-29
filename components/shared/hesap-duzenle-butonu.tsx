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
import { FormMesaji } from "./form-mesaji";
import type { FormDurumu } from "@/lib/validations";

/** Hesabın ad soyad ve kullanıcı adını düzenler. Eylem sunucu bileşeninde hesap kimliğiyle bağlanır. */
export function HesapDuzenleButonu({
  adSoyad,
  kullaniciAdi,
  eylem,
}: {
  adSoyad: string;
  kullaniciAdi: string;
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
        <Button variant="ghost" size="sm">
          <Pencil data-icon="inline-start" />
          Düzenle
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hesabı düzenle</DialogTitle>
          <DialogDescription>
            Kullanıcı adı değişirse kişi bundan sonra yeni kullanıcı adıyla giriş yapar; şifresi değişmez.
          </DialogDescription>
        </DialogHeader>
        {/* Pencere her açılışta güncel değerlerle yeniden oluşturulur. */}
        {acik && (
          <form action={gonder} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="hesap-duzenle-ad">Ad soyad</Label>
              <Input id="hesap-duzenle-ad" name="adSoyad" defaultValue={adSoyad} maxLength={100} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hesap-duzenle-kadi">Kullanıcı adı</Label>
              <Input
                id="hesap-duzenle-kadi"
                name="kullaniciAdi"
                defaultValue={kullaniciAdi}
                autoCapitalize="none"
                autoComplete="off"
                maxLength={64}
                required
              />
            </div>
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
