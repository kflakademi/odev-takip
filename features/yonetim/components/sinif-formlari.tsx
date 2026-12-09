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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormMesaji } from "@/components/shared/form-mesaji";
import type { FormDurumu } from "@/lib/validations";

type FormEylemi = (onceki: FormDurumu, fd: FormData) => Promise<FormDurumu>;

/** Eylemler sunucu bileşeninde ilgili kimlikle bağlanıp (bind) verilir. */

export function SinifAdiFormu({ ad, eylem }: { ad: string; eylem: FormEylemi }) {
  const [durum, gonder, bekliyor] = useActionState(eylem, undefined);
  return (
    <form action={gonder} className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="sinif-yeni-ad">Sınıf adı</Label>
        <div className="flex gap-2">
          <Input id="sinif-yeni-ad" name="ad" defaultValue={ad} maxLength={20} required />
          <Button type="submit" variant="outline" disabled={bekliyor}>
            Kaydet
          </Button>
        </div>
      </div>
      <FormMesaji hata={durum?.hata} mesaj={durum?.mesaj} />
    </form>
  );
}

export function OgrenciEkleFormu({ eylem }: { eylem: FormEylemi }) {
  const [durum, gonder, bekliyor] = useActionState(eylem, undefined);
  return (
    <form action={gonder} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="yeni-okul-no">Okul no</Label>
          <Input id="yeni-okul-no" name="okulNo" inputMode="numeric" maxLength={20} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="yeni-tc-son4">TC son 4 hane</Label>
          <Input
            id="yeni-tc-son4"
            name="tcSon4"
            inputMode="numeric"
            autoComplete="off"
            pattern="[0-9]{4}"
            maxLength={4}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="yeni-ad">Ad</Label>
          <Input id="yeni-ad" name="ad" maxLength={60} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="yeni-soyad">Soyad</Label>
          <Input id="yeni-soyad" name="soyad" maxLength={60} required />
        </div>
      </div>
      <FormMesaji hata={durum?.hata} mesaj={durum?.mesaj} />
      <Button type="submit" disabled={bekliyor}>
        Öğrenci ekle
      </Button>
      <p className="text-xs text-muted-foreground">
        İlk şifre okul no ve TC son 4 haneden oluşur (ör. 160.2820). Öğrenci bununla girip kendi şifresini belirler. TC
        haneleri saklanmaz.
      </p>
    </form>
  );
}

export function OgrenciDuzenleButonu({
  ogrenci,
  siniflar,
  sinifId,
  eylem,
}: {
  ogrenci: { ad: string; soyad: string; okul_no: string };
  siniflar: { id: string; ad: string }[];
  sinifId: string;
  eylem: FormEylemi;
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
          <DialogTitle>Öğrenciyi düzenle</DialogTitle>
          <DialogDescription>Okul no: {ogrenci.okul_no}. Sınıfı değiştirerek öğrenciyi başka sınıfa taşıyabilirsiniz.</DialogDescription>
        </DialogHeader>
        <form action={gonder} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="duzenle-ad">Ad</Label>
              <Input id="duzenle-ad" name="ad" defaultValue={ogrenci.ad} maxLength={60} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="duzenle-soyad">Soyad</Label>
              <Input id="duzenle-soyad" name="soyad" defaultValue={ogrenci.soyad} maxLength={60} required />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="duzenle-sinif">Sınıf</Label>
            <Select name="sinifId" defaultValue={sinifId} required>
              <SelectTrigger id="duzenle-sinif" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {siniflar.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.ad}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="duzenle-tc-son4">TC son 4 hane</Label>
            <Input
              id="duzenle-tc-son4"
              name="tcSon4"
              inputMode="numeric"
              autoComplete="off"
              pattern="[0-9]{4}"
              maxLength={4}
              placeholder="Değiştirmeyecekseniz boş bırakın"
            />
            <p className="text-xs text-muted-foreground">
              Yalnızca ilk şifreyi (okul no.TC son 4) değiştirir. Öğrencinin kendi belirlediği şifre etkilenmez.
            </p>
          </div>
          <FormMesaji hata={durum?.hata} />
          <Button type="submit" disabled={bekliyor}>
            Kaydet
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
