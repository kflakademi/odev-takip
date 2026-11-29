import Link from "next/link";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OnayliIslemButonu } from "@/components/shared/onayli-islem-butonu";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { SifreSifirlaButonu } from "@/features/auth/components/sifre-sifirla-butonu";
import {
  ogrenciEkleAction,
  ogrenciGuncelleAction,
  ogrenciSilAction,
  sinifAdiniDegistirAction,
  sinifSilAction,
} from "@/features/yonetim/actions";
import { AtamaTablosu } from "@/features/yonetim/components/atama-tablosu";
import { OgrenciDuzenleButonu, OgrenciEkleFormu, SinifAdiFormu } from "@/features/yonetim/components/sinif-formlari";
import { sinifDetayi } from "@/features/yonetim/service";
import { personelGerekli } from "@/lib/auth/guard";
import { uuidSchema } from "@/lib/validations";

export default async function SinifYonetimSayfasi(props: PageProps<"/idare/yonetim/siniflar/[sinifId]">) {
  const { sinifId } = await props.params;
  await personelGerekli("idare");
  const veri = uuidSchema.safeParse(sinifId).success ? await sinifDetayi(sinifId) : null;
  if (!veri) notFound();
  const { sinif, ogrenciler, tumSiniflar, atamalar, odevSayisi } = veri;
  const silinebilir = ogrenciler.length === 0 && odevSayisi === 0;

  return (
    <>
      <SayfaBasligi
        baslik={`${sinif.ad} sınıfı`}
        aciklama={`${ogrenciler.length} öğrenci · ${odevSayisi} ödev`}
        geri={{ href: "/idare/yonetim", etiket: "Yönetim" }}
      />
      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Sınıf bilgisi</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <SinifAdiFormu ad={sinif.ad} eylem={sinifAdiniDegistirAction.bind(null, sinif.id)} />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                <p className="text-xs text-muted-foreground">
                  {silinebilir
                    ? "Sınıf boş; silinebilir."
                    : "Silmek için önce öğrencileri başka sınıfa taşıyın veya silin. Ödevi olan sınıf silinemez."}
                </p>
                {silinebilir && (
                  <OnayliIslemButonu
                    etiket="Sınıfı sil"
                    ikon={<Trash2 data-icon="inline-start" />}
                    baslik={`${sinif.ad} silinsin mi?`}
                    aciklama="Sınıf ve bu sınıftaki ders atamaları kalıcı olarak silinir."
                    onayEtiketi="Sil"
                    eylem={sinifSilAction.bind(null, sinif.id)}
                  />
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Öğrenci ekle</CardTitle>
            </CardHeader>
            <CardContent>
              <OgrenciEkleFormu eylem={ogrenciEkleAction.bind(null, sinif.id)} />
            </CardContent>
          </Card>
        </div>

        <Card className="pb-0">
          <CardHeader>
            <CardTitle>Öğrenciler</CardTitle>
            <CardDescription>Düzenle ile ad, soyad ve sınıf değiştirilebilir.</CardDescription>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Okul no</TableHead>
                <TableHead>Ad soyad</TableHead>
                <TableHead className="hidden sm:table-cell">Hesap</TableHead>
                <TableHead className="text-right">İşlem</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ogrenciler.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    Bu sınıfta öğrenci yok
                  </TableCell>
                </TableRow>
              ) : (
                ogrenciler.map((o) => {
                  const ad = `${o.ad} ${o.soyad}`;
                  return (
                    <TableRow key={o.id}>
                      <TableCell className="tabular-nums">{o.okul_no}</TableCell>
                      <TableCell className="font-medium">
                        <Link href={`/idare/ogrenciler/${o.id}`} className="underline-offset-4 hover:underline">
                          {ad}
                        </Link>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {o.sifreBelirlendi ? (
                          <Badge variant="secondary">Aktif</Badge>
                        ) : (
                          <Badge variant="outline">Şifre belirlenmedi</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap justify-end gap-1">
                          <OgrenciDuzenleButonu
                            ogrenci={o}
                            siniflar={tumSiniflar}
                            sinifId={sinif.id}
                            eylem={ogrenciGuncelleAction.bind(null, o.id)}
                          />
                          {o.sifreBelirlendi && <SifreSifirlaButonu ogrenciId={o.id} ogrenciAdi={ad} />}
                          <OnayliIslemButonu
                            etiket="Sil"
                            ikon={<Trash2 data-icon="inline-start" />}
                            baslik={`${ad} silinsin mi?`}
                            aciklama="Öğrenci, tüm teslim kayıtları ve yüklediği fotoğraflar kalıcı olarak silinir. Bu işlem geri alınamaz."
                            onayEtiketi="Kalıcı olarak sil"
                            eylem={ogrenciSilAction.bind(null, o.id)}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </Card>

        <Card className="pb-0">
          <CardHeader>
            <CardTitle>Bu sınıfın ders atamaları</CardTitle>
            <CardDescription>Yeni atama Yönetim sayfasından eklenir.</CardDescription>
          </CardHeader>
          <AtamaTablosu atamalar={atamalar} sinifGoster={false} />
        </Card>
      </div>
    </>
  );
}
