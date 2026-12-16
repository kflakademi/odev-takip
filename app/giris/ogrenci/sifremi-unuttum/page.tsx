import { Suspense } from "react";
import type { Metadata } from "next";
import { GirisFormuIskeleti, SifremiUnuttumAlani } from "@/features/auth/components/giris-alani";
import { GirisKarti } from "../../giris-karti";

export const metadata: Metadata = { title: "Şifremi unuttum" };

export default function SifremiUnuttumSayfasi(props: PageProps<"/giris/ogrenci/sifremi-unuttum">) {
  return (
    <GirisKarti baslik="Şifremi unuttum" aciklama="Şifreni e-postana gelen kodla yenile.">
      <Suspense fallback={<GirisFormuIskeleti alan={1} />}>
        <SifremiUnuttumAlani searchParams={props.searchParams} />
      </Suspense>
    </GirisKarti>
  );
}
