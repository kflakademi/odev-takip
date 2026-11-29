import type { Metadata } from "next";
import Link from "next/link";
import { Bell, Database, Globe, HardDrive, Play, Settings, ShieldOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { girisEngelleriniKaldirAction } from "@/features/auth/actions";
import { girisGuvenlikOzeti } from "@/features/auth/sinirlama";
import { DepolamaKarti } from "@/features/sistem/components/depolama-karti";
import { BilgiSatiri, boyutYaz, DurumKarti, SayiKarti, VarYok } from "@/features/sistem/components/durum-bilesenleri";
import { IslemDugmesi } from "@/components/shared/islem-dugmesi";
import { PLAN_SINIRLARI, sistemDurumu } from "@/features/sistem/service";
import { temizligiCalistirAction } from "@/features/teslimler/actions";
import type { GorevKaydi } from "@/lib/ayarlar";
import { personelGerekli } from "@/lib/auth/guard";
import { tarihYaz, yuzde } from "@/lib/tarih";

export const metadata: Metadata = { title: "Sistem durumu" };

const ORTAM: Record<string, string> = { production: "Canlı", preview: "Önizleme", development: "Geliştirme" };

function Gorev({ ad, zamanlama, kayit }: { ad: string; zamanlama: string; kayit: GorevKaydi | null }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2 py-3">
      <div className="min-w-0 space-y-0.5">
        <p className="text-sm font-medium">{ad}</p>
        <p className="text-xs text-muted-foreground">{zamanlama}</p>
        <p className="text-xs text-muted-foreground">
          {kayit ? `Son çalışma: ${tarihYaz(kayit.zaman)} · ${kayit.ozet}` : "Henüz çalıştığına dair kayıt yok."}
        </p>
      </div>
      {kayit && <Badge variant={kayit.basarili ? "secondary" : "destructive"}>{kayit.basarili ? "Başarılı" : "Hata"}</Badge>}
    </div>
  );
}

export default async function SistemDurumuSayfasi() {
  await personelGerekli("sistem");
  const [d, guvenlik] = await Promise.all([sistemDurumu(), girisGuvenlikOzeti().catch(() => null)]);
  const { saglik, sayilar, ayarlar, yapilandirma } = d;

  const bildirim = !yapilandirma.bildirimAnahtarlari
    ? { durum: "Yapılandırılmadı", ton: "notr" as const }
    : ayarlar.bildirimlerAcik
      ? { durum: "Açık", ton: "iyi" as const }
      : { durum: "Kapalı", ton: "uyari" as const };

  return (
    <>
      <SayfaBasligi
        baslik="Sistem durumu"
        aciklama={`Sistemin anlık durumu, kullanımı ve yapılandırması. Son ölçüm: ${tarihYaz(d.olcumZamani)}`}
        eylem={
          <Button asChild variant="outline">
            <Link href="/sistem/ayarlar">
              <Settings data-icon="inline-start" />
              Sistem ayarları
            </Link>
          </Button>
        }
      />

      <div className="space-y-8">
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Durum">
          <li>
            <DurumKarti
              ikon={Globe}
              baslik="Site"
              durum={ayarlar.bakim.acik ? "Bakımda" : "Yayında"}
              ton={ayarlar.bakim.acik ? "kotu" : "iyi"}
              alt={ayarlar.bakim.acik ? "Yalnızca sistem yöneticisi girebilir." : "Herkes erişebilir."}
            />
          </li>
          <li>
            <DurumKarti
              ikon={Database}
              baslik="Veritabanı"
              durum={saglik.veritabani.tamam ? "Çalışıyor" : "Erişilemiyor"}
              ton={saglik.veritabani.tamam ? "iyi" : "kotu"}
              alt={`Yanıt süresi: ${saglik.veritabani.ms} ms`}
            />
          </li>
          <li>
            <DurumKarti
              ikon={HardDrive}
              baslik="Dosya deposu"
              durum={saglik.depo.tamam ? "Çalışıyor" : "Erişilemiyor"}
              ton={saglik.depo.tamam ? "iyi" : "kotu"}
              alt={`Yanıt süresi: ${saglik.depo.ms} ms`}
            />
          </li>
          <li>
            <DurumKarti
              ikon={Bell}
              baslik="Bildirimler"
              durum={bildirim.durum}
              ton={bildirim.ton}
              alt={`${sayilar.abonelik} cihaz bildirim alıyor`}
            />
          </li>
        </ul>

        <section className="space-y-3" aria-labelledby="kullanim">
          <h2 id="kullanim" className="text-lg font-semibold">
            Kullanım
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <li>
              <SayiKarti
                etiket="Öğrenci"
                sayi={sayilar.ogrenci}
                alt={`${sayilar.aktifOgrenci} hesap etkin (%${yuzde(sayilar.aktifOgrenci, sayilar.ogrenci)})`}
              />
            </li>
            <li>
              <SayiKarti etiket="Öğretmen" sayi={sayilar.ogretmen} />
            </li>
            <li>
              <SayiKarti etiket="Sınıf" sayi={sayilar.sinif} />
            </li>
            <li>
              <SayiKarti etiket="Ödev" sayi={sayilar.odev} alt={`${sayilar.aktifOdev} ödevin süresi devam ediyor`} />
            </li>
            <li>
              <SayiKarti etiket="Onay bekleyen teslim" sayi={sayilar.bekleyenTeslim} />
            </li>
            <li>
              <SayiKarti etiket="Toplam teslim" sayi={sayilar.teslim} />
            </li>
            <li>
              <SayiKarti etiket="Teslim fotoğrafı" sayi={d.depo.dosya} alt={boyutYaz(d.depo.bayt)} />
            </li>
            <li>
              <SayiKarti etiket="Fotoğraf saklama" sayi={`${ayarlar.saklamaGun} gün`} alt="Karar verildikten sonra" />
            </li>
          </ul>
        </section>

        <DepolamaKarti veritabani={d.veritabani} depo={d.depo} sinirlar={PLAN_SINIRLARI} />

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Zamanlanmış görevler</CardTitle>
              <CardDescription>Her gün kendiliğinden çalışır; son çalışmalarının sonucu burada görünür.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="divide-y">
                <Gorev ad="Fotoğraf temizliği" zamanlama="Her gün 06:00" kayit={ayarlar.sonTemizlik} />
                <Gorev ad="Son gün hatırlatması" zamanlama="Her gün 09:00" kayit={ayarlar.sonHatirlatma} />
              </div>
              <IslemDugmesi
                etiket="Fotoğraf temizliğini şimdi çalıştır"
                ikon={<Play data-icon="inline-start" />}
                eylem={temizligiCalistirAction}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Giriş güvenliği</CardTitle>
              <CardDescription>
                {guvenlik
                  ? `Bir hesap, aynı cihazdan ${guvenlik.deneme} hatalı denemeden sonra o cihazda ${guvenlik.sureDk} dakika kilitlenir. Sınır Sistem ayarlarından değiştirilebilir.`
                  : "Hatalı denemelerde hesap o cihazda geçici olarak kilitlenir."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {guvenlik ? (
                <div className="divide-y">
                  <BilgiSatiri etiket="Son 24 saatte hatalı giriş">{guvenlik.basarisiz24Saat}</BilgiSatiri>
                  <BilgiSatiri etiket="Şu an kilitli cihaz">{guvenlik.kilitliCihaz}</BilgiSatiri>
                  <BilgiSatiri etiket="Tüm cihazlarda kilitli hesap">{guvenlik.genelKilitliHesap}</BilgiSatiri>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Giriş kayıtları okunamadı.</p>
              )}
              <IslemDugmesi
                etiket="Tüm giriş kilitlerini kaldır"
                ikon={<ShieldOff data-icon="inline-start" />}
                eylem={girisEngelleriniKaldirAction}
              />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Yapılandırma</CardTitle>
            <CardDescription>Gizli anahtarların yalnızca tanımlı olup olmadığı gösterilir, değerleri asla gösterilmez.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-x-8 sm:grid-cols-2">
            <div className="divide-y">
              <BilgiSatiri etiket="Oturum anahtarı">
                <VarYok var={yapilandirma.oturumAnahtari} />
              </BilgiSatiri>
              <BilgiSatiri etiket="Zamanlanmış görev anahtarı">
                <VarYok var={yapilandirma.gorevAnahtari} />
              </BilgiSatiri>
              <BilgiSatiri etiket="Bildirim anahtarları">
                <VarYok var={yapilandirma.bildirimAnahtarlari} />
              </BilgiSatiri>
              <BilgiSatiri etiket="Giriş doğrulaması">
                <VarYok var={ayarlar.turnstile.acik} varMetin="Açık" yokMetin="Kapalı" />
              </BilgiSatiri>
            </div>
            <div className="divide-y border-t sm:border-t-0">
              <BilgiSatiri etiket="Ortam">{ORTAM[yapilandirma.ortam] ?? yapilandirma.ortam}</BilgiSatiri>
              <BilgiSatiri etiket="Sürüm">
                <span className="font-mono text-xs">{yapilandirma.surum ?? "-"}</span>
              </BilgiSatiri>
              <BilgiSatiri etiket="Sunucu bölgesi">{yapilandirma.bolge ?? "-"}</BilgiSatiri>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
