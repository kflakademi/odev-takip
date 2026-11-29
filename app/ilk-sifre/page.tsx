import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { KeyRound } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { IlkSifreFormu } from "@/features/auth/components/ilk-sifre-formu";
import { GirisFormuIskeleti } from "@/features/auth/components/giris-alani";
import { mevcutPersonel } from "@/lib/auth/guard";
import { rolAnasayfasi } from "@/lib/auth/token";

export const metadata: Metadata = { title: "Şifrenizi belirleyin" };

async function Icerik() {
  const personel = await mevcutPersonel();
  if (!personel) redirect("/cikis?hedef=personel");
  if (!personel.sifre_degismeli) redirect(rolAnasayfasi(personel.rol));
  return <IlkSifreFormu adSoyad={personel.ad_soyad} />;
}

/** İdare veya sistem yöneticisinin verdiği ilk şifreyle giren personel burada kendi şifresini belirler. */
export default function IlkSifreSayfasi() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 px-4 py-12">
      <Card>
        <CardHeader>
          <span className="mb-1 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <KeyRound className="size-5" aria-hidden />
          </span>
          <CardTitle className="text-xl">Kendi şifrenizi belirleyin</CardTitle>
          <CardDescription>
            Size verilen ilk şifreyle giriş yaptınız. Güvenliğiniz için devam etmeden önce yalnızca sizin bildiğiniz bir
            şifre belirleyin.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<GirisFormuIskeleti />}>
            <Icerik />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
