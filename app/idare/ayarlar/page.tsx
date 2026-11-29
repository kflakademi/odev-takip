import type { Metadata } from "next";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { PersonelAyarlari } from "@/features/auth/components/personel-ayarlari";
import { personelGerekli } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Ayarlar" };

export default async function IdareAyarlarSayfasi() {
  const personel = await personelGerekli("idare");
  return (
    <>
      <SayfaBasligi baslik="Ayarlar" geri={{ href: "/idare", etiket: "Genel bakış" }} />
      <PersonelAyarlari personel={personel} />
    </>
  );
}
