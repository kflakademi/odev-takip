import { notFound } from "next/navigation";
import { Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { BosDurum } from "@/components/shared/bos-durum";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { SifreSifirlaButonu } from "@/features/auth/components/sifre-sifirla-butonu";
import { ogretmenSinifi } from "@/features/siniflar/service";
import { OgrenciTablosu } from "@/features/siniflar/components/ogrenci-tablosu";
import { personelGerekli } from "@/lib/auth/guard";
import { uuidSchema } from "@/lib/validations";

export default async function SinifSayfasi(props: PageProps<"/ogretmen/siniflar/[sinifId]">) {
  const { sinifId } = await props.params;
  const ogretmen = await personelGerekli("ogretmen");
  const veri = uuidSchema.safeParse(sinifId).success ? await ogretmenSinifi(ogretmen, sinifId) : null;
  if (!veri) notFound();

  return (
    <>
      <SayfaBasligi
        baslik={`${veri.sinif.ad} öğrencileri`}
        aciklama={`${veri.ogrenciler.length} öğrenci`}
        geri={{ href: "/ogretmen", etiket: "Dersliklerim" }}
      />
      {veri.ogrenciler.length === 0 ? (
        <BosDurum ikon={Users} baslik="Bu sınıfta öğrenci yok" />
      ) : (
        <Card className="py-0">
          <OgrenciTablosu
            ogrenciler={veri.ogrenciler}
            islem={(o) => <SifreSifirlaButonu ogrenciId={o.id} ogrenciAdi={`${o.ad} ${o.soyad}`} />}
          />
        </Card>
      )}
    </>
  );
}
