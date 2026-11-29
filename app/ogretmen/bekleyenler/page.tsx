import type { Metadata } from "next";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { KaydirmaliInceleme } from "@/features/teslimler/components/kaydirmali-inceleme";
import { tumIncelemeKuyrugu } from "@/features/teslimler/service";
import { personelGerekli } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Onay bekleyen ödevler" };

/** Öğretmenin tüm ödevlerindeki bekleyen teslimler tek kuyrukta: sağa kaydır onayla, sola kaydır düzeltme iste. */
export default async function BekleyenlerSayfasi() {
  const ogretmen = await personelGerekli("ogretmen");
  const kartlar = await tumIncelemeKuyrugu(ogretmen);

  return (
    <>
      <SayfaBasligi
        baslik="Onay bekleyen ödevler"
        aciklama="Sağa kaydır: onayla · Sola kaydır: düzeltme iste. En eski gönderim önce gelir."
        geri={{ href: "/ogretmen", etiket: "Dersliklerim" }}
      />
      <KaydirmaliInceleme
        kartlar={kartlar}
        geriDon={{ href: "/ogretmen", etiket: "Dersliklerime dön" }}
        bosMetin="Şu an onay bekleyen teslim yok."
      />
    </>
  );
}
