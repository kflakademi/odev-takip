import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { ogretmenOdevi } from "@/features/odevler/service";
import { KaydirmaliInceleme } from "@/features/teslimler/components/kaydirmali-inceleme";
import { incelemeKuyrugu } from "@/features/teslimler/service";
import { personelGerekli } from "@/lib/auth/guard";
import { uuidSchema } from "@/lib/validations";

export const metadata: Metadata = { title: "Kaydırarak incele" };

export default async function KaydirmaliIncelemeSayfasi(props: PageProps<"/ogretmen/odevler/[odevId]/incele">) {
  const { odevId } = await props.params;
  const ogretmen = await personelGerekli("ogretmen");
  const baglam = uuidSchema.safeParse(odevId).success ? await ogretmenOdevi(ogretmen, odevId) : null;
  if (!baglam) notFound();
  const { odev, ders, sinif } = baglam;
  const kartlar = await incelemeKuyrugu(odev.id, sinif.id);

  return (
    <>
      <SayfaBasligi
        baslik="Kaydırarak incele"
        aciklama={`${odev.baslik} · ${sinif.ad} · ${ders.ad}`}
        geri={{ href: `/ogretmen/odevler/${odev.id}`, etiket: "Ödev" }}
      />
      <KaydirmaliInceleme kartlar={kartlar} geriDon={{ href: `/ogretmen/odevler/${odev.id}`, etiket: "Ödeve dön" }} />
    </>
  );
}
