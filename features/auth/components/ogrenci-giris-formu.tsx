"use client";

import { startTransition, useActionState, useState } from "react";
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
            <div className="flex items-center gap-1.5">
              <Label htmlFor="sifre">Şifre</Label>
              <YardimIpucu etiket="Şifre">
                İlk girişte şifren: okul numaran, bir nokta ve TC kimlik numaranın son 4 hanesi. Örneğin okul no 999, TC
                son 4 hane 1111 ise şifre <span className="font-mono">999.1111</span>. Kendi şifreni belirlediysen onu yaz.
              </YardimIpucu>
            </div>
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
    </div>
  );
}

