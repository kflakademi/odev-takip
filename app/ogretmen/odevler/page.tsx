import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, ClipboardList, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BosDurum } from "@/components/shared/bos-durum";
import { FormMesaji } from "@/components/shared/form-mesaji";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { SeciliSinifSeridi } from "@/features/dersler/components/secili-sinif-seridi";
import { ogretmenAtamalari } from "@/features/dersler/service";
import { ogretmenOdevleri } from "@/features/odevler/service";
import { odevOranlari } from "@/features/raporlar/service";
import { personelGerekli } from "@/lib/auth/guard";
import { tarihYaz } from "@/lib/tarih";

export const metadata: Metadata = { title: "Ödevler" };

const tekDeger = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

export default async function OdevlerSayfasi(props: PageProps<"/ogretmen/odevler">) {
  const sp = await props.searchParams;
  const ogretmen = await personelGerekli("ogretmen");
  const atamalar = await ogretmenAtamalari(ogretmen.id);
  // Ana sayfadan bir sınıf seçildiyse yalnızca o sınıfın o dersteki ödevleri gösterilir.
  const secili = atamalar.find((a) => a.ders.id === tekDeger(sp.ders) && a.sinif.id === tekDeger(sp.sinif));
  const odevler = await ogretmenOdevleri(
    ogretmen.id,
    secili ? { dersId: secili.ders.id, sinifId: secili.sinif.id } : undefined,
  );
  const oranlar = await odevOranlari(odevler);
  const verildi = Number(tekDeger(sp.verildi));
  const dersAdi = new Map(atamalar.map((a) => [a.ders.id, a.ders.ad]));
  const sinifAdi = new Map(atamalar.map((a) => [a.sinif.id, a.sinif.ad]));

  return (
    <>
      {secili ? (
        <>
          <SayfaBasligi
            baslik={`${secili.sinif.ad} ödevleri`}
            aciklama={`${secili.ders.ad} dersinde bu sınıfa verdiğiniz ödevler. Teslimleri incelemek için bir ödev açın.`}
            geri={{ href: "/ogretmen", etiket: "Dersliklerim" }}
          />
          <SeciliSinifSeridi ders={secili.ders} sinif={secili.sinif} />
        </>
      ) : (
        <SayfaBasligi
          baslik="Ödevler"
          aciklama="Tüm sınıflarınıza verdiğiniz ödevler. Tek bir sınıfın ödevlerini görmek için Dersliklerim sayfasından sınıf seçin."
          geri={{ href: "/ogretmen", etiket: "Dersliklerim" }}
          eylem={
            <Button asChild>
              <Link href="/ogretmen/odevler/yeni">
                <Plus data-icon="inline-start" />
                Yeni ödev
              </Link>
            </Button>
          }
        />
      )}

      {Number.isInteger(verildi) && verildi > 1 && (
        <div className="mb-4">
          <FormMesaji
            mesaj={`Ödev ${verildi} sınıfa verildi. Her sınıfın teslimlerini aşağıdaki listeden ayrı ayrı izleyebilirsiniz.`}
          />
        </div>
      )}
      {odevler.length === 0 ? (
        <BosDurum
          ikon={ClipboardList}
          baslik={secili ? "Bu sınıfa henüz ödev vermediniz" : "Ödev bulunamadı"}
          aciklama={
            secili
              ? 'Yukarıdaki "Bu sınıfa ödev ver" düğmesiyle ilk ödevi oluşturun.'
              : "Yeni bir ödev oluşturarak başlayın."
          }
        />
      ) : (
        <Card className="py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ödev</TableHead>
                <TableHead className="hidden sm:table-cell">Son tarih</TableHead>
                <TableHead className="text-right">Teslim</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Oran</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">İşlem</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {odevler.map((o) => {
                const oran = oranlar.odev.get(o.id);
                return (
                  // Satırın tamamı ödev sayfasını açar (başlık bağlantısı satırı kaplar).
                  <TableRow key={o.id} className="relative cursor-pointer">
                    <TableCell className="max-w-64 whitespace-normal">
                      <Link
                        href={`/ogretmen/odevler/${o.id}`}
                        className="font-medium outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-3 focus-visible:after:ring-ring/50 hover:underline"
                      >
                        {o.baslik}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {secili ? (
                          <span className="sm:hidden">Son tarih: {tarihYaz(o.son_tarih)}</span>
                        ) : (
                          <>
                            {sinifAdi.get(o.sinif_id)} · {dersAdi.get(o.ders_id)}
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      {tarihYaz(o.son_tarih)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <div className="flex flex-col items-end gap-1 lg:flex-row lg:items-center lg:justify-end lg:gap-2">
                        <span>
                          {oran?.teslim ?? 0}/{oran?.beklenen ?? 0}
                          <span className="ml-1 text-xs text-muted-foreground sm:hidden">%{oran?.oran ?? 0}</span>
                        </span>
                        {!!oran?.bekleyen && <Badge variant="secondary">{oran.bekleyen} bekliyor</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">%{oran?.oran ?? 0}</TableCell>
                    <TableCell className="w-0 pl-0 text-right">
                      <ChevronRight className="ml-auto size-5 text-muted-foreground" aria-hidden />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </>
  );
}
