"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormMesaji } from "@/components/shared/form-mesaji";
import { PersonelHesapFormu } from "@/components/shared/personel-hesap-formu";
import { atamaEkleAction, ogretmenOlusturAction, sinifOlusturAction } from "../actions";

export function SinifFormu() {
  const [durum, eylem, bekliyor] = useActionState(sinifOlusturAction, undefined);
  return (
    <form action={eylem} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="sinif-ad">Sınıf adı</Label>
        <Input id="sinif-ad" name="ad" placeholder="ör. 11-B" maxLength={20} required />
      </div>
      <FormMesaji hata={durum?.hata} mesaj={durum?.mesaj} />
      <Button type="submit" disabled={bekliyor}>
        Sınıf oluştur
      </Button>
    </form>
  );
}

export function OgretmenFormu() {
  return (
    <PersonelHesapFormu
      eylem={ogretmenOlusturAction}
      idOnEki="ogretmen"
      gonderEtiketi="Öğretmen oluştur"
      not="Bu ilk şifreyi öğretmene siz iletirsiniz. Öğretmen bu şifreyle ilk girişte kendi şifresini belirler."
    />
  );
}

export function AtamaFormu({
  ogretmenler,
  siniflar,
  dersler,
}: {
  ogretmenler: { id: string; ad_soyad: string }[];
  siniflar: { id: string; ad: string }[];
  dersler: string[];
}) {
  const [durum, eylem, bekliyor] = useActionState(atamaEkleAction, undefined);
  if (ogretmenler.length === 0 || siniflar.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">Atama yapabilmek için önce en az bir öğretmen ve bir sınıf oluşturun.</p>
    );
  }
  return (
    <form action={eylem} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="atama-ogretmen">Öğretmen</Label>
        <Select name="ogretmenId" required>
          <SelectTrigger id="atama-ogretmen" className="w-full">
            <SelectValue placeholder="Seçin" />
          </SelectTrigger>
          <SelectContent>
            {ogretmenler.map((o) => (
              <SelectItem key={o.id} value={o.id}>
                {o.ad_soyad}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="atama-sinif">Sınıf</Label>
        <Select name="sinifId" required>
          <SelectTrigger id="atama-sinif" className="w-full">
            <SelectValue placeholder="Seçin" />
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
        <Label htmlFor="atama-ders">Ders</Label>
        <Input id="atama-ders" name="dersAdi" list="ders-listesi" placeholder="ör. Biyoloji" maxLength={60} required />
        <datalist id="ders-listesi">
          {dersler.map((d) => (
            <option key={d} value={d} />
          ))}
        </datalist>
        <p className="text-xs text-muted-foreground">Listede olmayan bir ders yazarsanız yeni ders olarak eklenir.</p>
      </div>
      <FormMesaji hata={durum?.hata} mesaj={durum?.mesaj} />
      <Button type="submit" disabled={bekliyor}>
        Atama ekle
      </Button>
    </form>
  );
}
