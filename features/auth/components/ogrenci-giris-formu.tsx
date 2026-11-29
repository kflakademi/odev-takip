"use client";

import { startTransition, useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMesaji } from "@/components/shared/form-mesaji";
import { SifreAlanlari } from "@/components/shared/sifre-alanlari";
import { TurnstileKutusu } from "@/components/shared/turnstile-kutusu";
import { YardimIpucu } from "@/components/shared/yardim-ipucu";
import { ogrenciGirisAction, type OgrenciGirisDurumu } from "../actions";

const BASLANGIC: OgrenciGirisDurumu = { adim: "okul-no", okulNo: "" };

export function OgrenciGirisFormu({ turnstile }: { turnstile: { acik: boolean; siteKey: string } }) {
  const [durum, eylem, bekliyor] = useActionState(ogrenciGirisAction, BASLANGIC);
  // Şifre belirleme adımında buton, kurallar sağlanıp şifreler eşleşince açılır.
  const [sifreHazir, setSifreHazir] = useState(false);
  // İlk girişte öğretmenin verdiği 6 haneli sınıf kodu (boşluklar sayılmaz).
  const [kod, setKod] = useState("");
  const kodHazir = kod.replace(/\s/g, "").length === 6;
  // Güvenlik kutusu yalnızca şifre adımlarında; onaylanana kadar düğme kapalıdır.
  const [dogrulandi, setDogrulandi] = useState(false);
  const kutuGerekli = turnstile.acik && durum.adim !== "okul-no";
  const butonKapali = bekliyor || (durum.adim === "sifre-belirle" && (!sifreHazir || !kodHazir)) || (kutuGerekli && !dogrulandi);

  return (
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
              setSifreHazir(false);
              setKod("");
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
              Şifreni unuttuysan öğretmenin veya okul idaresi şifreni sıfırlayabilir. Sıfırlandıktan sonra okul
              numaranla girip kendine yeni bir şifre belirlersin.
            </YardimIpucu>
          </div>
          <Input
            id="sifre"
            name="sifre"
            type="password"
            autoComplete="current-password"
            className="h-11 text-base"
            autoFocus
            required
          />
        </div>
      )}

      {durum.adim === "sifre-belirle" && (
        <>
          <p className="text-sm text-muted-foreground">
            İlk girişin. Öğretmeninin derste verdiği sınıf kodunu yaz, sonra kendine bir şifre belirle ve bu şifreyi
            unutma.
          </p>
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <Label htmlFor="kod">Öğretmen kodu</Label>
              <YardimIpucu etiket="Öğretmen kodu">
                Öğretmenin derste tahtaya 6 haneli bir kod yazar. Kod birkaç dakika geçerlidir; süresi dolduysa
                öğretmeninden yeni kod iste.
              </YardimIpucu>
            </div>
            <Input
              id="kod"
              name="kod"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              maxLength={7}
              value={kod}
              onChange={(e) => setKod(e.target.value.replace(/[^0-9\s]/g, ""))}
              className="h-11 text-center font-mono text-lg tracking-[0.3em]"
              autoFocus
              required
            />
          </div>
          <SifreAlanlari onHazir={setSifreHazir} />
        </>
      )}

      {kutuGerekli && (
        <TurnstileKutusu key={durum.adim} siteKey={turnstile.siteKey} sifirla={durum} onHazir={setDogrulandi} />
      )}

      <FormMesaji hata={durum.hata} />

      <Button type="submit" name="islem" value={durum.adim} className="h-11 w-full text-base" disabled={butonKapali}>
        {durum.adim === "okul-no" ? "Devam et" : durum.adim === "sifre" ? "Giriş yap" : "Şifreyi kaydet ve giriş yap"}
      </Button>
    </form>
  );
}
