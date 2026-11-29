import type { Metadata } from "next";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { sistemBilgiDegistirAction } from "@/features/auth/actions";
import { PersonelAyarlari } from "@/features/auth/components/personel-ayarlari";
import { personelGerekli } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Hesabım" };

export default async function SistemHesapSayfasi() {
  const personel = await personelGerekli("sistem");
  return (
    <>
      <SayfaBasligi baslik="Hesabım" geri={{ href: "/sistem", etiket: "Sistem durumu" }} />
      <PersonelAyarlari personel={personel} bilgiEylemi={sistemBilgiDegistirAction} />
    </>
  );
}
