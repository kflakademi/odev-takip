"use client";

import { useActionState, useState, useTransition } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { FormMesaji } from "@/components/shared/form-mesaji";
import type { FormDurumu } from "@/lib/validations";
import { anahtarAyarlaAction, bakimAyarlaAction, saklamaAyarlaAction } from "../actions";

/** Bakım modu: anahtar ve ziyaretçilere gösterilecek isteğe bağlı mesaj; "Kaydet" ile uygulanır. */
export function BakimFormu({ acik, mesaj, varsayilanMesaj }: { acik: boolean; mesaj: string; varsayilanMesaj: string }) {
  const [durum, eylem, bekliyor] = useActionState(bakimAyarlaAction, undefined);
  const [secili, setSecili] = useState(acik);

  return (
    <form action={eylem} className="space-y-4">
      <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
        <div className="space-y-0.5">
          <Label htmlFor="bakim-acik" className="text-sm">
            Bakım modu
          </Label>
          <p className="text-xs text-muted-foreground">
            Açıkken siz hariç herkes bakım ekranını görür. Ödev, teslim ve hesaplar etkilenmez.
          </p>
        </div>
        <Switch id="bakim-acik" name="acik" checked={secili} onCheckedChange={setSecili} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="bakim-mesaj">Bakım ekranındaki mesaj</Label>
        <Textarea
          id="bakim-mesaj"
          name="mesaj"
          defaultValue={mesaj}
          rows={3}
          maxLength={500}
          placeholder={varsayilanMesaj}
          className="text-base md:text-sm"
        />
        <p className="text-xs text-muted-foreground">Boş bırakılırsa yer tutucudaki varsayılan mesaj gösterilir.</p>
      </div>
      <FormMesaji hata={durum?.hata} mesaj={durum?.mesaj} />
      <Button type="submit" disabled={bekliyor} className="h-11 w-full text-base sm:h-9 sm:w-auto sm:text-sm">
        {bekliyor && <LoaderCircle className="animate-spin" data-icon="inline-start" />}
        Kaydet
      </Button>
    </form>
  );
}

/** Açık/kapalı ayarı: anahtara dokununca hemen kaydedilir; hata olursa eski konumuna döner. */
export function AnahtarAyari({
  anahtar,
  acik,
  etiket,
  aciklama,
}: {
  anahtar: "ilk_giris" | "bildirimler";
  acik: boolean;
  etiket: string;
  aciklama: string;
}) {
  const [secili, setSecili] = useState(acik);
  const [sonuc, setSonuc] = useState<FormDurumu>();
  const [bekliyor, baslat] = useTransition();
  const id = `ayar-${anahtar}`;

  function degistir(yeni: boolean) {
    setSecili(yeni);
    setSonuc(undefined);
    baslat(async () => {
      const s = await anahtarAyarlaAction(anahtar, yeni).catch(() => ({ hata: "Bağlantı hatası, kaydedilemedi." }));
      if (s?.hata) setSecili(!yeni);
      setSonuc(s);
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
        <div className="space-y-0.5">
          <Label htmlFor={id} className="text-sm">
            {etiket}
          </Label>
          <p className="text-xs text-muted-foreground">{aciklama}</p>
        </div>
        <div className="flex items-center gap-2">
          {bekliyor && <LoaderCircle className="size-4 animate-spin text-muted-foreground" aria-label="Kaydediliyor" />}
          <Switch id={id} checked={secili} onCheckedChange={degistir} disabled={bekliyor} />
        </div>
      </div>
      <FormMesaji hata={sonuc?.hata} />
    </div>
  );
}

/** Fotoğraf saklama süresi: seçilince hemen kaydedilir. */
export function SaklamaAyari({ gun, secenekler }: { gun: number; secenekler: readonly number[] }) {
  const [secili, setSecili] = useState(String(gun));
  const [sonuc, setSonuc] = useState<FormDurumu>();
  const [bekliyor, baslat] = useTransition();
  // Ortam değişkeninden gelen ve listede olmayan bir değer de seçili görünsün.
  const liste = secenekler.includes(gun) ? secenekler : [...secenekler, gun].sort((a, b) => a - b);

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="saklama-gun">Saklama süresi</Label>
        <div className="flex items-center gap-2">
          <Select
            value={secili}
            onValueChange={(v) => {
              const eski = secili;
              setSecili(v);
              setSonuc(undefined);
              baslat(async () => {
                const s = await saklamaAyarlaAction(Number(v)).catch(() => ({ hata: "Bağlantı hatası, kaydedilemedi." }));
                if (s?.hata) setSecili(eski);
                setSonuc(s);
              });
            }}
            disabled={bekliyor}
          >
            <SelectTrigger id="saklama-gun" className="w-full text-base data-[size=default]:h-11 sm:w-56 sm:text-sm sm:data-[size=default]:h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {liste.map((g) => (
                <SelectItem key={g} value={String(g)} className="py-2.5 text-base sm:py-1.5 sm:text-sm">
                  {g} gün
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {bekliyor && <LoaderCircle className="size-4 animate-spin text-muted-foreground" aria-label="Kaydediliyor" />}
        </div>
      </div>
      <FormMesaji hata={sonuc?.hata} mesaj={sonuc?.mesaj} />
    </div>
  );
}
