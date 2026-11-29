"use client";

import { useId, useState } from "react";
import { Check, Circle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SIFRE_KURALLARI } from "@/lib/validations";

/**
 * Yeni şifre + tekrar alanları ve canlı kural listesi. Kurallar sağlandıkça tikler dolar;
 * tüm kurallar sağlanıp şifreler eşleşince `onHazir(true)` çağrılır (form butonu buna göre açılır).
 * Kurallar sunucu doğrulamasıyla aynı kaynaktan (SIFRE_KURALLARI) gelir.
 */
export function SifreAlanlari({
  etiket = "Yeni şifre",
  ad = "sifre",
  tekrarAd = "sifreTekrar",
  onHazir,
  otomatikOdak = false,
}: {
  etiket?: string;
  ad?: string;
  tekrarAd?: string;
  onHazir: (hazir: boolean) => void;
  otomatikOdak?: boolean;
}) {
  const id = useId();
  const [sifre, setSifre] = useState("");
  const [tekrar, setTekrar] = useState("");

  const kurallar = SIFRE_KURALLARI.map((k) => ({ ...k, tamam: k.test(sifre) }));
  const eslesiyor = tekrar.length > 0 && sifre === tekrar;

  function guncelle(yeniSifre: string, yeniTekrar: string) {
    setSifre(yeniSifre);
    setTekrar(yeniTekrar);
    onHazir(SIFRE_KURALLARI.every((k) => k.test(yeniSifre)) && yeniTekrar.length > 0 && yeniSifre === yeniTekrar);
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={`${id}-sifre`}>{etiket}</Label>
        <Input
          id={`${id}-sifre`}
          name={ad}
          type="password"
          autoComplete="new-password"
          value={sifre}
          onChange={(e) => guncelle(e.target.value, tekrar)}
          aria-describedby={`${id}-kurallar`}
          className="h-11 text-base"
          autoFocus={otomatikOdak}
          required
        />
      </div>
      <ul id={`${id}-kurallar`} className="grid gap-1.5 text-sm sm:grid-cols-2" aria-label="Şifre kuralları">
        {kurallar.map((k) => (
          <KuralSatiri key={k.id} tamam={k.tamam} etiket={k.etiket} />
        ))}
      </ul>
      <div className="space-y-2">
        <Label htmlFor={`${id}-tekrar`}>{etiket} (tekrar)</Label>
        <Input
          id={`${id}-tekrar`}
          name={tekrarAd}
          type="password"
          autoComplete="new-password"
          value={tekrar}
          onChange={(e) => guncelle(sifre, e.target.value)}
          className="h-11 text-base"
          required
        />
        {tekrar.length > 0 && (
          <ul aria-live="polite" className="text-sm">
            <KuralSatiri tamam={eslesiyor} etiket={eslesiyor ? "Şifreler eşleşiyor" : "Şifreler eşleşmiyor"} />
          </ul>
        )}
      </div>
    </div>
  );
}

function KuralSatiri({ tamam, etiket }: { tamam: boolean; etiket: string }) {
  return (
    <li className={`flex items-center gap-2 transition-colors ${tamam ? "text-foreground" : "text-muted-foreground"}`}>
      {tamam ? (
        <span className="flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Check className="size-3" strokeWidth={3} aria-hidden />
        </span>
      ) : (
        <Circle className="size-4" aria-hidden />
      )}
      <span>
        {etiket}
        <span className="sr-only">{tamam ? ": sağlandı" : ": sağlanmadı"}</span>
      </span>
    </li>
  );
}
