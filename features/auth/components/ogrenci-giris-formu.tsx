"use client";

import { startTransition, useActionState, useState } from "react";
import Link from "next/link";
import { SifreGirdisi } from "@/components/shared/sifre-girdisi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMesaji } from "@/components/shared/form-mesaji";
import { TurnstileKutusu } from "@/components/shared/turnstile-kutusu";
import { YardimIpucu } from "@/components/shared/yardim-ipucu";
import { ogrenciGirisAction, type OgrenciGirisDurumu } from "../actions";

const BASLANGIC: OgrenciGirisDurumu = { adim: "okul-no", okulNo: "" };

export function OgrenciGirisFormu({ turnstile }: { turnstile: { acik: boolean; siteKey: string } }) {
  const [durum, eylem, bekliyor] = useActionState(ogrenciGirisAction, BASLANGIC);
  // Güvenlik kutusu yalnızca şifre adımında; onaylanana kadar düğme kapalıdır.
  const [dogrulandi, setDogrulandi] = useState(false);
  const kutuGerekli = turnstile.acik && durum.adim === "sifre";
  const butonKapali = bekliyor || (kutuGerekli && !dogrulandi);

  return (
    <div className="space-y-5">
      <form action={eylem} className="space-y-5" noValidate>
        {durum.adim === "okul-no" ? (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <Label htmlFor="okulNo">Okul numarası</Label>
              <YardimIpucu etiket="Okul numarası">
                Okulun sana verdiği öğrenci numarasını yaz. Numaranı bilmiyorsan sınıf öğretmenine sorabilirsin.
              </YardimIpucu>
            </div>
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
        ) : (
          <div className="flex items-center justify-between rounded-lg bg-muted px-3 py-2 text-sm">
            <span>
              Okul numarası: <span className="font-medium">{durum.okulNo}</span>
            </span>
            {/* type="button": Enter ile gönderimde ilk submit butonu olarak seçilmesin. */}
            <Button
              type="button"
              variant="link"
              size="sm"
              disabled={bekliyor}
              onClick={() => {
                const fd = new FormData();
                fd.set("islem", "geri");
                startTransition(() => eylem(fd));
              }}
            >
              Değiştir
            </Button>
          </div>
        )}

        {durum.adim === "sifre" && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="sifre">Şifre</Label>
              <Link
                href={`/giris/ogrenci/sifremi-unuttum?no=${encodeURIComponent(durum.okulNo)}`}
                className="text-sm font-medium underline-offset-4 hover:underline"
              >
                Şifremi unuttum
              </Link>
            </div>
            {/* Tarayıcının şifre yöneticisi şifreyi okul numarasıyla birlikte kaydedebilsin; name yok, gönderilmez. */}
            <input type="text" autoComplete="username" value={durum.okulNo} readOnly hidden />
            <SifreGirdisi
              id="sifre"
              name="sifre"
              autoComplete="current-password"
              className="h-11 text-base"
              autoFocus
              required
            />
          </div>
        )}

        {kutuGerekli && (
          <TurnstileKutusu key={durum.adim} siteKey={turnstile.siteKey} sifirla={durum} onHazir={setDogrulandi} />
        )}

        <FormMesaji hata={durum.hata} />

        <Button type="submit" name="islem" value={durum.adim} className="h-11 w-full text-base" disabled={butonKapali}>
          {durum.adim === "okul-no" ? "Devam et" : "Giriş yap"}
        </Button>
      </form>

      {/* İlk şifre bilgisi yalnızca şifre adımında, formun altında gösterilir. */}
      {durum.adim === "sifre" && <SifreIpucu />}
    </div>
  );
}

/** Şifre adımında: ilk şifrenin nasıl oluştuğunu örnekle anlatır. */
function SifreIpucu() {
  return (
    <section aria-labelledby="sifre-ipucu-baslik" className="space-y-2 rounded-lg border bg-muted/40 p-4 text-sm">
      <h2 id="sifre-ipucu-baslik" className="font-medium">
        Şifre ipucu
      </h2>
      <p className="text-muted-foreground">
        İlk girişte şifren okul numaran, bir nokta ve TC kimlik numaranın son 4 hanesinden oluşur.
      </p>
      <p className="rounded-md bg-background px-3 py-2">
        Okul no <span className="font-medium tabular-nums">999</span>, TC son 4 hane{" "}
        <span className="font-medium tabular-nums">1111</span> ise şifre:{" "}
        <span className="font-mono font-medium">999.1111</span>
      </p>
      <p className="text-muted-foreground">
        Kendi şifreni belirlediysen onu yaz. Unuttuysan &quot;Şifremi unuttum&quot;a bas; hesabına e-posta eklemediysen
        öğretmenin sıfırlayabilir.
      </p>
    </section>
  );
}
