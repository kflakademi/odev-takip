import { Suspense } from "react";
import type { Metadata } from "next";
import { GirisFormuIskeleti, OgrenciGirisAlani } from "@/features/auth/components/giris-alani";
import { GirisKarti } from "../giris-karti";

export const metadata: Metadata = { title: "Öğrenci girişi" };

export default function OgrenciGirisSayfasi() {
  return (
    <GirisKarti baslik="Öğrenci girişi" aciklama="Okul numaranı gir. İlk girişte kendi şifreni belirleyeceksin.">
      <Suspense fallback={<GirisFormuIskeleti alan={1} />}>
        <OgrenciGirisAlani />
      </Suspense>
    </GirisKarti>
  );
}
