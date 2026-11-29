import type { Metadata } from "next";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { GecmisIcerigi } from "@/features/gecmis/components/gecmis-icerigi";
import { personelGerekli } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "İşlem geçmişi" };

export default async function IslemGecmisiSayfasi(props: PageProps<"/idare/gecmis">) {
  const sp = await props.searchParams;
  await personelGerekli("idare");
  return (
    <>
      <SayfaBasligi
        baslik="İşlem geçmişi"
        aciklama="Şifre işlemleri, öğrenci, öğretmen, sınıf, atama ve ödev değişiklikleri, ödev gönderimleri ve öğretmen kararları: kimin ne zaman yaptığı. Kayıtlar bir yıl saklanır."
        geri={{ href: "/idare", etiket: "Genel bakış" }}
      />
      <GecmisIcerigi taban="/idare/gecmis" sp={sp} />
    </>
  );
}
