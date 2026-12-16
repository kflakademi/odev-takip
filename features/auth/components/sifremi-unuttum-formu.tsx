"use client";

import { startTransition, useActionState, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMesaji } from "@/components/shared/form-mesaji";
import { SifreAlanlari } from "@/components/shared/sifre-alanlari";
import { TurnstileKutusu } from "@/components/shared/turnstile-kutusu";
import { sifreSifirlamaAction, type SifreSifirlamaDurumu } from "../actions";

/** Şifremi unuttum: okul numarası -> e-postaya gelen kod + yeni şifre. */
export function SifremiUnuttumFormu({
  okulNo,
  turnstile,
}: {
  okulNo: string;
  turnstile: { acik: boolean; siteKey: string };
}) {
  const [durum, eylem, bekliyor] = useActionState(sifreSifirlamaAction, { adim: "okul-no", okulNo });
  const [dogrulandi, setDogrulandi] = useState(false);
  const [sifreHazir, setSifreHazir] = useState(false);
  const kutuGerekli = turnstile.acik && durum.adim === "okul-no";

  const islem = (ad: string) => {
    const fd = new FormData();
    fd.set("islem", ad);
    startTransition(() => eylem(fd));
  };

  return (
    <div className="space-y-5">
      <form action={eylem} className="space-y-5" noValidate>
        {durum.adim === "okul-no" ? (
          <>
            <p className="text-sm text-muted-foreground">
              Hesabına eklediğin e-posta adresine bir kod göndereceğiz. Kodla yeni şifreni belirleyebilirsin.
            </p>
            <div className="space-y-2">
              <Label htmlFor="okulNo">Okul numarası</Label>
              <Input
                id="okulNo"
                name="okulNo"
                inputMode="numeric"
                autoComplete="username"
                defaultValue={durum.okulNo}
                className="h-11 text-base"
                autoFocus
                required
              />
            </div>
          </>
        ) : (
          <KodAdimi durum={durum} bekliyor={bekliyor} islem={islem} onSifreHazir={setSifreHazir} />
        )}

        {kutuGerekli && (
          <TurnstileKutusu key={durum.adim} siteKey={turnstile.siteKey} sifirla={durum} onHazir={setDogrulandi} />
        )}

        <FormMesaji hata={durum.hata} mesaj={durum.mesaj} />

        <Button
          type="submit"
          name="islem"
          value={durum.adim}
          className="h-11 w-full text-base"
          disabled={bekliyor || (kutuGerekli && !dogrulandi) || (durum.adim === "kod" && !sifreHazir)}
        >
          {durum.adim === "okul-no" ? "Kod gönder" : "Şifreyi değiştir ve giriş yap"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        E-posta eklemediysen şifreni öğretmenin sıfırlayabilir.{" "}
        <Link href="/giris/ogrenci" className="font-medium text-foreground underline-offset-4 hover:underline">
          Girişe dön
        </Link>
      </p>
    </div>
  );
}

function KodAdimi({
  durum,
  bekliyor,
  islem,
  onSifreHazir,
}: {
  durum: SifreSifirlamaDurumu;
  bekliyor: boolean;
  islem: (ad: string) => void;
  onSifreHazir: (hazir: boolean) => void;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2 text-sm">
        <span>
          Okul numarası: <span className="font-medium">{durum.okulNo}</span>
        </span>
        {/* type="button": Enter ile gönderimde ilk submit butonu olarak seçilmesin. */}
        <Button type="button" variant="link" size="sm" disabled={bekliyor} onClick={() => islem("geri")}>
          Değiştir
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Kodu <span className="font-medium text-foreground">{durum.maske}</span> adresine gönderdik. Gelen kutunda
        yoksa gereksiz (spam) klasörüne de bak.
      </p>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="kod">E-postadaki kod</Label>
          <Button type="button" variant="link" size="sm" className="h-auto p-0" disabled={bekliyor} onClick={() => islem("tekrar")}>
            Kodu tekrar gönder
          </Button>
        </div>
        <Input
          id="kod"
          name="kod"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          placeholder="6 haneli kod"
          className="h-11 text-base tracking-widest tabular-nums"
          autoFocus
          required
        />
      </div>
      <SifreAlanlari onHazir={onSifreHazir} />
    </>
  );
}
