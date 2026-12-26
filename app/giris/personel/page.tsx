import { Suspense } from "react";
import type { Metadata } from "next";
import { GirisFormuIskeleti, PersonelGirisAlani } from "@/features/auth/components/giris-alani";
import { GirisKarti } from "../giris-karti";

export const metadata: Metadata = { title: "Öğretmen / İdare girişi" };

export default function PersonelGirisSayfasi() {
  return (
    <GirisKarti baslik="Öğretmen / İdare girişi" aciklama="Size verilen kullanıcı adı ve şifre ile giriş yapın.">
      <Suspense fallback={<GirisFormuIskeleti />}>
        <PersonelGirisAlani />
      </Suspense>
    </GirisKarti>
  );
}
