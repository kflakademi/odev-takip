import Link from "next/link";
import { notFound } from "next/navigation";
import { Layers, Trash2, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BosDurum } from "@/components/shared/bos-durum";
import { DurumRozeti } from "@/components/shared/durum-rozeti";
import { OnayliIslemButonu } from "@/components/shared/onayli-islem-butonu";
import { OranCubugu } from "@/components/shared/oran-cubugu";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { OdevEkleri } from "@/components/shared/odev-ekleri";
import {
  ekEkleAction,
  ekSilAction,
  odevGuncelleAction,
  odevSilAction,
  sureUzatAction,
  uzatmaKaldirAction,
} from "@/features/odevler/actions";
import { SureUzatButonu } from "@/features/odevler/components/sure-uzat";
import { odevUzatmaHaritasi } from "@/features/odevler/uzatma";
import { EkEkleButonu, EkKaldirButonu } from "@/features/odevler/components/ek-yonetimi";
import { ekAdresi } from "@/features/odevler/ekler";
import { EN_FAZLA_EK } from "@/lib/storage/sinirlar";
import { OdevDuzenleButonu } from "@/features/odevler/components/odev-duzenle";
import { ogretmenOdevi } from "@/features/odevler/service";
import { odevTeslimSatirlari } from "@/features/teslimler/service";
import { TeslimKarar } from "@/features/teslimler/components/teslim-karar";
import { personelGerekli } from "@/lib/auth/guard";
import { isoYerelTarihe, suresiGectiMi, tarihYaz, uzatmaOnerisi, yuzde } from "@/lib/tarih";
import { uuidSchema } from "@/lib/validations";

const FILTRELER = [
  { deger: undefined, etiket: "Tümü" },
  { deger: "bekliyor", etiket: "Bekliyor" },
  { deger: "onaylandi", etiket: "Onaylandı" },
  { deger: "duzeltilmeli", etiket: "Düzeltilmeli" },
  { deger: "yok", etiket: "Teslim etmeyen" },
] as const;

export default async function OdevTeslimleriSayfasi(props: PageProps<"/ogretmen/odevler/[odevId]">) {
  const [{ odevId }, sp] = await Promise.all([props.params, props.searchParams]);
  const ogretmen = await personelGerekli("ogretmen");
  const baglam = uuidSchema.safeParse(odevId).success ? await ogretmenOdevi(ogretmen, odevId) : null;
  if (!baglam) notFound();
  const { odev, ders, sinif } = baglam;

  const [satirlar, uzatmalar] = await Promise.all([
    odevTeslimSatirlari(odev.id, sinif.id),
    odevUzatmaHaritasi(odev.id, odev.son_tarih),
  ]);
  const onerilenUzatma = uzatmaOnerisi(odev.son_tarih);
  const filtre = FILTRELER.find((f) => f.deger === sp.durum)?.deger;
  const gorunen = satirlar.filter((s) => (!filtre ? true : filtre === "yok" ? !s.teslim : s.teslim?.durum === filtre));
  const teslimEden = satirlar.filter((s) => s.teslim).length;
  const sayi = (d: string) => satirlar.filter((s) => (d === "yok" ? !s.teslim : s.teslim?.durum === d)).length;
  const suresiDoldu = suresiGectiMi(odev.son_tarih);
  const bekleyen = sayi("bekliyor");

  return (
    <>
      <SayfaBasligi
        baslik={odev.baslik}
        aciklama={
          <>
            {sinif.ad} · {ders.ad} · Son tarih: {tarihYaz(odev.son_tarih)} · En fazla {odev.maks_foto} fotoğraf
            {suresiDoldu && (
              <Badge variant="destructive" className="ml-2 align-middle">
                Süre doldu
              </Badge>
            )}
          </>
        }
        geri={{ href: `/ogretmen/odevler?ders=${ders.id}&sinif=${sinif.id}`, etiket: "Ödevler" }}
        eylem={
          <div className="flex flex-wrap gap-2">
            {bekleyen > 0 && (
              <Button asChild>
                <Link href={`/ogretmen/odevler/${odev.id}/incele`}>
                  <Layers data-icon="inline-start" />
                  Kaydırarak incele ({bekleyen})
                </Link>
              </Button>
            )}
            <OdevDuzenleButonu
              baslik={odev.baslik}
              aciklama={odev.aciklama}
              sonTarih={isoYerelTarihe(odev.son_tarih)}
              maksFoto={odev.maks_foto}
              gecTeslim={odev.gec_teslim}
              eylem={odevGuncelleAction.bind(null, odev.id)}
            />
            <Button asChild variant="outline">
              <Link href={`/ogretmen/siniflar/${sinif.id}`}>
                <Users data-icon="inline-start" />
                Sınıf listesi
              </Link>
            </Button>
            <OnayliIslemButonu
              etiket="Sil"
              ikon={<Trash2 data-icon="inline-start" />}
              baslik="Ödev silinsin mi?"
              aciklama={`"${odev.baslik}" ödevi, eklenen dosyalar, bu ödeve yapılan tüm teslimler ve teslim fotoğrafları kalıcı olarak silinir. Bu işlem geri alınamaz.`}
              onayEtiketi="Kalıcı olarak sil"
              eylem={odevSilAction.bind(null, odev.id)}
            />
          </div>
        }
      />

      <div className="space-y-4">
        <Card>
          <CardContent className="space-y-4">
            {odev.aciklama && <p className="text-sm whitespace-pre-line text-muted-foreground">{odev.aciklama}</p>}
            <OranCubugu
              oran={yuzde(teslimEden, satirlar.length)}
              etiket={`Teslim oranı (${teslimEden}/${satirlar.length})`}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Dosyalar</CardTitle>
            <CardDescription>
              {odev.ekler.length === 0
                ? `Öğrencilerin göreceği yönerge fotoğrafı veya PDF ekleyebilirsiniz (en fazla ${EN_FAZLA_EK}).`
                : `Öğrenciler bu dosyaları ödev sayfasında görür. ${odev.ekler.length}/${EN_FAZLA_EK} dosya.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <OdevEkleri
              ekler={odev.ekler.map((k) => ({
                adres: ekAdresi(odev.id, k),
                ad: k.ad,
                tur: k.tur,
                bayt: k.bayt,
                kaldir: <EkKaldirButonu ad={k.ad} eylem={ekSilAction.bind(null, odev.id, k.yol)} />,
              }))}
            />
            {odev.ekler.length < EN_FAZLA_EK && (
              <EkEkleButonu kalan={EN_FAZLA_EK - odev.ekler.length} eylem={ekEkleAction.bind(null, odev.id)} />
            )}
          </CardContent>
        </Card>

        <nav className="flex flex-wrap gap-2" aria-label="Durum filtresi">
          {FILTRELER.map((f) => (
            <Button key={f.etiket} asChild size="sm" variant={filtre === f.deger ? "secondary" : "ghost"}>
              <Link href={f.deger ? `?durum=${f.deger}` : `/ogretmen/odevler/${odev.id}`}>
                {f.etiket}
                {f.deger && <span className="text-muted-foreground tabular-nums">{sayi(f.deger)}</span>}
              </Link>
            </Button>
          ))}
        </nav>

        {gorunen.length === 0 ? (
          <BosDurum ikon={Users} baslik="Bu filtrede öğrenci yok" />
        ) : (
          <Card className="py-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Öğrenci</TableHead>
                  <TableHead className="hidden sm:table-cell">Durum</TableHead>
                  <TableHead className="hidden md:table-cell">Gönderim</TableHead>
                  <TableHead className="text-right">İşlem</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {gorunen.map(({ ogrenci, teslim }) => {
                  const ad = `${ogrenci.ad} ${ogrenci.soyad}`;
                  return (
                    <TableRow key={ogrenci.id}>
                      <TableCell className="whitespace-normal">
                        <div className="font-medium">{ad}</div>
                        {/* Telefonda durum sütunu gizlenir; rozet adın altında görünür. */}
                        <div className="my-1 sm:hidden">
                          <DurumRozeti durum={teslim?.durum ?? null} puan={teslim?.puan} gec={teslim?.gec} />
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {ogrenci.okul_no}
                          {teslim && teslim.fotoSayisi > 1 && ` · ${teslim.fotoSayisi} sayfa`}
                        </div>
                        {uzatmalar.has(ogrenci.id) && (
                          <Badge variant="outline" className="mt-1">
                            Süre: {tarihYaz(uzatmalar.get(ogrenci.id)!)}
                          </Badge>
                        )}
                        {teslim?.not && (
                          <div className="mt-1 max-w-72 text-xs text-muted-foreground">Not: {teslim.not}</div>
                        )}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <DurumRozeti durum={teslim?.durum ?? null} puan={teslim?.puan} gec={teslim?.gec} />
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground md:table-cell">
                        {teslim ? tarihYaz(teslim.created_at) : "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          {teslim?.durum !== "onaylandi" && (
                            <SureUzatButonu
                              ogrenciAdi={ad}
                              odevSonTarihi={tarihYaz(odev.son_tarih)}
                              varsayilan={
                                uzatmalar.has(ogrenci.id) ? isoYerelTarihe(uzatmalar.get(ogrenci.id)!) : onerilenUzatma
                              }
                              uzatildi={uzatmalar.has(ogrenci.id)}
                              eylem={sureUzatAction.bind(null, odev.id, ogrenci.id)}
                              kaldir={uzatmaKaldirAction.bind(null, odev.id, ogrenci.id)}
                            />
                          )}
                          {teslim && (
                            <TeslimKarar
                              teslimId={teslim.id}
                              ogrenciAdi={ad}
                              durum={teslim.durum}
                              not={teslim.not}
                              puan={teslim.puan}
                              fotoSayisi={teslim.fotoSayisi}
                            />
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        )}
      </div>
    </>
  );
}
