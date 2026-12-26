import { notFound } from "next/navigation";
import { ClipboardList } from "lucide-react";
import { BosDurum } from "@/components/shared/bos-durum";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { FiltreliOdevListesi } from "@/features/odevler/components/filtreli-odev-listesi";
import { ogrenciDersOdevleri } from "@/features/odevler/service";
import { ogrenciGerekli } from "@/lib/auth/guard";
import { uuidSchema } from "@/lib/validations";

export default async function DersOdevleriSayfasi(props: PageProps<"/ogrenci/dersler/[dersId]">) {
  const { dersId } = await props.params;
  const ogrenci = await ogrenciGerekli();
  const veri = uuidSchema.safeParse(dersId).success ? await ogrenciDersOdevleri(ogrenci, dersId) : null;
  if (!veri) notFound();

  return (
    <>
      <SayfaBasligi baslik={veri.ders.ad} aciklama="Ödevler" geri={{ href: "/ogrenci", etiket: "Derslerim" }} />
      {veri.odevler.length === 0 ? (
        <BosDurum ikon={ClipboardList} baslik="Bu derste henüz ödev yok" />
      ) : (
        <FiltreliOdevListesi satirlar={veri.odevler} />
      )}
    </>
  );
}
