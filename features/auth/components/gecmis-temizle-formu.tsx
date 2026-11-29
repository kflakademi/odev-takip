"use client";

import { useActionState, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FormMesaji } from "@/components/shared/form-mesaji";
import type { FormDurumu } from "@/lib/validations";
import { islemGecmisiniTemizleAction } from "../actions";
import {
  GECMIS_TEMIZLEME_SECENEKLERI,
  GECMIS_TURLERI,
  type GecmisTemizlemeKapsami,
  type GecmisTemizlemeSayilari,
  type GecmisTuru,
} from "../gecmis-temizleme";

const ALAN = "h-11 text-base lg:h-9 lg:text-sm";

/**
 * Sistem ayarları: geçmiş temizleme. İşlem geçmişi, giriş geçmişi veya ikisi birden seçilir; her seçenekte kaç
 * kaydın silineceği görünür. İşlem mevcut şifreyle onaylanır.
 */
export function GecmisTemizleFormu({
  sayilar,
}: {
  sayilar: GecmisTemizlemeSayilari;
}) {
  const [kapsam, setKapsam] = useState<GecmisTemizlemeKapsami>("180");
  const [turler, setTurler] = useState<GecmisTuru[]>(["islem"]);
  const [sifre, setSifre] = useState("");
  const [durum, gonder, bekliyor] = useActionState(
    async (onceki: FormDurumu, fd: FormData) => {
      const s = await islemGecmisiniTemizleAction(onceki, fd);
      if (s?.tamam) setSifre("");
      return s;
    },
    undefined,
  );
  const toplam = (k: GecmisTemizlemeKapsami) =>
    turler.reduce((a, t) => a + sayilar[t][k], 0);
  const silinecek = toplam(kapsam);
  const sec = (t: GecmisTuru, acik: boolean) =>
    setTurler((o) =>
      acik
        ? GECMIS_TURLERI.map((g) => g.deger).filter(
            (g) => g === t || o.includes(g),
          )
        : o.filter((g) => g !== t),
    );

  return (
    <form action={gonder} className="space-y-4">
      <fieldset className="min-w-0 space-y-2">
        <legend className="mb-2 text-sm font-medium">
          Temizlenecek geçmiş
        </legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {GECMIS_TURLERI.map((t) => {
            const id = `gecmis-tur-${t.deger}`;
            return (
              <label
                key={t.deger}
                htmlFor={id}
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 transition-colors select-none hover:bg-muted/60 has-[[aria-checked=true]]:border-primary has-[[aria-checked=true]]:bg-primary/5 lg:min-h-10"
              >
                <Checkbox
                  id={id}
                  name="tur"
                  value={t.deger}
                  checked={turler.includes(t.deger)}
                  onCheckedChange={(v) => sec(t.deger, v === true)}
                />
                <span className="flex-1 font-medium">{t.etiket}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {sayilar[t.deger].tumu.toLocaleString("tr-TR")} kayıt
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="gecmis-kapsam">Silinecek kayıtlar</Label>
          <Select
            name="kapsam"
            value={kapsam}
            onValueChange={(v) => setKapsam(v as GecmisTemizlemeKapsami)}
          >
            <SelectTrigger id="gecmis-kapsam" className={`w-full ${ALAN}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {GECMIS_TEMIZLEME_SECENEKLERI.map((s) => (
                <SelectItem
                  key={s.deger}
                  value={s.deger}
                  className="py-2.5 text-base lg:py-1.5 lg:text-sm"
                >
                  {s.etiket} ({toplam(s.deger).toLocaleString("tr-TR")})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="gecmis-sifre">Mevcut şifreniz (onay)</Label>
          <Input
            id="gecmis-sifre"
            name="mevcutSifre"
            type="password"
            autoComplete="current-password"
            value={sifre}
            onChange={(e) => setSifre(e.target.value)}
            className={ALAN}
            required
          />
        </div>
      </div>
      <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
        {turler.length === 0 ? (
          "Temizlenecek geçmişi seçin."
        ) : silinecek === 0 ? (
          "Bu seçimde silinecek kayıt yok."
        ) : (
          <>
            <span className="font-medium text-foreground">
              {silinecek.toLocaleString("tr-TR")} kayıt
            </span>{" "}
            kalıcı olarak silinecek. Bu işlem geri alınamaz; temizlemeyi kimin
            yaptığı yeni bir kayıt olarak yazılır.
          </>
        )}
      </p>
      <FormMesaji hata={durum?.hata} mesaj={durum?.mesaj} />
      <Button
        type="submit"
        variant="destructive"
        className={`w-full sm:w-auto ${ALAN}`}
        disabled={bekliyor || silinecek === 0 || !sifre}
      >
        <Trash2 data-icon="inline-start" />
        {bekliyor
          ? "Siliniyor..."
          : turler.length === 2
            ? "Geçmişleri temizle"
            : "Geçmişi temizle"}
      </Button>
    </form>
  );
}
