import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { KeyRound } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { IlkSifreFormu } from "@/features/auth/components/ilk-sifre-formu";
import { GirisFormuIskeleti } from "@/features/auth/components/giris-alani";
import { mevcutOgrenci, mevcutPersonel } from "@/lib/auth/guard";
import { rolAnasayfasi } from "@/lib/auth/token";

export const metadata: Metadata = { title: "Şifreni belirle" };

async function Icerik() {
  const ogrenci = await mevcutOgrenci();
  if (ogrenci) {
    if (!ogrenci.sifre_degismeli) redirect("/ogrenci");
    return (
      <>
        <CardHeader>
          <Simge />
          <CardTitle className="text-xl">Kendi şifreni belirle</CardTitle>
          <CardDescription>
            İlk şifrenle giriş yaptın. Devam etmek için yalnızca senin bildiğin yeni bir şifre belirle. Bundan sonra
            bu şifreyle gireceksin.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <IlkSifreFormu hesap={`${ogrenci.ad} ${ogrenci.soyad} (${ogrenci.okul_no})`} cikis="ogrenci" />
        </CardContent>
      </>
    );
  }
  const personel = await mevcutPersonel();
  if (!personel) redirect("/cikis");
  if (!personel.sifre_degismeli) redirect(rolAnasayfasi(personel.rol));
  return (
    <>
      <CardHeader>
        <Simge />
        <CardTitle className="text-xl">Kendi şifrenizi belirleyin</CardTitle>
        <CardDescription>
          Size verilen ilk şifreyle giriş yaptınız. Güvenliğiniz için devam etmeden önce yalnızca sizin bildiğiniz bir
          şifre belirleyin.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <IlkSifreFormu hesap={personel.ad_soyad} cikis="personel" />
      </CardContent>
    </>
  );
}

function Simge() {
  return (
    <span className="mb-1 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
      <KeyRound className="size-5" aria-hidden />
    </span>
  );
}

/** İlk şifreyle giren öğrenci veya personel burada kendi şifresini belirler. */
export default function IlkSifreSayfasi() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 px-4 py-12">
      <Card>
        <Suspense
          fallback={
            <CardContent>
              <GirisFormuIskeleti />
            </CardContent>
          }
        >
          <Icerik />
        </Suspense>
      </Card>
    </main>
  );
}
