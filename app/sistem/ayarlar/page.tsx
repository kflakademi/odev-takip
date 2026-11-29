import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import {
  AnahtarAyari,
  BakimFormu,
  SaklamaAyari,
} from "@/features/sistem/components/ayar-formlari";
import {
  DenemeSiniriAyari,
  TurnstileAyari,
} from "@/features/sistem/components/giris-guvenligi-ayarlari";
import { GecmisTemizleFormu } from "@/features/auth/components/gecmis-temizle-formu";
import { gecmisTemizlemeSayilari } from "@/features/sistem/service";
import {
  DENEME_SECENEKLERI,
  KILIT_SURESI_SECENEKLERI,
  SAKLAMA_SECENEKLERI,
  sistemAyarlari,
} from "@/lib/ayarlar";
import { personelGerekli } from "@/lib/auth/guard";
import { vapid } from "@/lib/env";
import { tarihYaz } from "@/lib/tarih";

export const metadata: Metadata = { title: "Sistem ayarları" };

const VARSAYILAN_BAKIM_MESAJI =
  "Sistem şu anda geçici olarak bakımdadır. Kısa süre içinde yeniden hizmetinizde olacağız. Anlayışınız için teşekkür ederiz.";

export default async function SistemAyarlariSayfasi() {
  await personelGerekli("sistem");
  const [a, gecmisSayilari] = await Promise.all([
    sistemAyarlari(),
    gecmisTemizlemeSayilari(),
  ]);

  /** "Son değiştiren: Ad · tarih" satırı; ayar hiç değiştirilmediyse görünmez. */
  const sonDegisiklik = (anahtar: string) => {
    const d = a.degisiklik[anahtar];
    return d ? (
      <p className="text-xs text-muted-foreground">
        Son değiştiren: {d.guncelleyen ?? "-"} · {tarihYaz(d.updated_at)}
      </p>
    ) : null;
  };

  return (
    <>
      <SayfaBasligi
        baslik="Sistem ayarları"
        aciklama="Değişiklikler hemen uygulanır ve işlem geçmişine kaydedilir."
        geri={{ href: "/sistem", etiket: "Sistem durumu" }}
      />
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Bakım modu</CardTitle>
              <Badge variant={a.bakim.acik ? "destructive" : "secondary"}>
                {a.bakim.acik ? "Bakımda" : "Yayında"}
              </Badge>
            </div>
            <CardDescription>
              Güncelleme veya sorun giderme sırasında siteyi geçici olarak
              kapatır. Siz bu sürede siteyi normal kullanmaya devam edersiniz.
              Değişiklik en geç 15 saniye içinde herkese yansır.
            </CardDescription>
            {sonDegisiklik("bakim")}
          </CardHeader>
          <CardContent>
            <BakimFormu
              acik={a.bakim.acik}
              mesaj={a.bakim.mesaj}
              varsayilanMesaj={VARSAYILAN_BAKIM_MESAJI}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Öğrenci ilk girişi</CardTitle>
            <CardDescription>
              Şifresi olmayan öğrenciler okul numarasıyla girip kendi
              şifrelerini belirler. Numarayı bilen başkasının hesabı
              sahiplenmesini önlemek için, öğrenciler sınıfta toplu giriş yapana
              kadar kapalı tutabilirsiniz. Şifresi olan öğrenciler bu ayardan
              etkilenmez.
            </CardDescription>
            {sonDegisiklik("ilk_giris")}
          </CardHeader>
          <CardContent>
            <AnahtarAyari
              anahtar="ilk_giris"
              acik={a.ilkGirisAcik}
              etiket="İlk girişte şifre belirleme"
              aciklama="Kapalıyken şifresiz öğrenciye öğretmenine veya idareye başvurması söylenir."
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Giriş doğrulaması (Cloudflare Turnstile)</CardTitle>
              <Badge variant={a.turnstile.acik ? "default" : "secondary"}>
                {a.turnstile.acik ? "Açık" : "Kapalı"}
              </Badge>
            </div>
            <CardDescription>
              Otomatik şifre deneme yazılımlarını (botları) girişte durdurur.
              Yeni anahtarlar, panelde canlı doğrulamadan geçmeden kaydedilmez;
              böylece yanlış anahtar girişleri kilitleyemez.
            </CardDescription>
            {sonDegisiklik("turnstile")}
          </CardHeader>
          <CardContent>
            <TurnstileAyari
              acik={a.turnstile.acik}
              siteKey={a.turnstile.siteKey}
              gizliSon4={a.turnstile.secretKey.slice(-4)}
              gelistirme={process.env.NODE_ENV !== "production"}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Giriş deneme sınırı</CardTitle>
            <CardDescription>
              Bir hesap, aynı cihazdan bu kadar hatalı denemeden sonra o cihazda
              geçici olarak kilitlenir. Aynı okul ağındaki diğer cihazlar ve
              hesabın sahibi kendi telefonunda etkilenmez. Her hatalı denemede
              kalan hak gösterilir; şifre sıfırlanınca kilit de kalkar.
            </CardDescription>
            {sonDegisiklik("giris")}
          </CardHeader>
          <CardContent>
            <DenemeSiniriAyari
              deneme={a.giris.deneme}
              sureDk={a.giris.sureDk}
              denemeSecenekleri={DENEME_SECENEKLERI}
              sureSecenekleri={KILIT_SURESI_SECENEKLERI}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Bildirimler</CardTitle>
            <CardDescription>
              Yeni ödev, öğretmen kararı, yeni teslim ve son gün hatırlatması
              bildirimlerinin tamamını açar veya kapatır. Kullanıcıların cihaz
              ayarları silinmez; yeniden açınca bildirimler kaldığı yerden devam
              eder.
            </CardDescription>
            {sonDegisiklik("bildirimler")}
          </CardHeader>
          <CardContent className="space-y-3">
            {!vapid() && (
              <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                Bildirim anahtarları tanımlı olmadığı için bu ayar açık olsa da
                bildirim gönderilemez.
              </p>
            )}
            <AnahtarAyari
              anahtar="bildirimler"
              acik={a.bildirimlerAcik}
              etiket="Bildirim gönderimi"
              aciklama="Kapalıyken hiçbir kullanıcıya bildirim gitmez."
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Fotoğraf saklama süresi</CardTitle>
            <CardDescription>
              Öğretmen karar verdikten sonra teslim fotoğrafları bu süre sonunda
              her gece otomatik silinir. Teslim kaydı ve öğretmen notu silinmez.
              Süreyi kısaltmak depolama alanını korur.
            </CardDescription>
            {sonDegisiklik("saklama_gun")}
          </CardHeader>
          <CardContent>
            <SaklamaAyari gun={a.saklamaGun} secenekler={SAKLAMA_SECENEKLERI} />
          </CardContent>
        </Card>

        <Card className="ring-destructive/30">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Geçmişi temizle</CardTitle>
              <Badge variant="secondary">
                {(
                  gecmisSayilari.islem.tumu + gecmisSayilari.giris.tumu
                ).toLocaleString("tr-TR")}{" "}
                kayıt
              </Badge>
            </div>
            <CardDescription>
              Veritabanında yer açmak için eski işlem geçmişi ve isterseniz
              giriş geçmişi kayıtlarını siler. Kayıtlar zaten otomatik silinir
              (işlem geçmişi bir yıl, giriş geçmişi 90 gün sonra). Önemli bir
              işlem olduğu için mevcut şifreniz istenir.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <GecmisTemizleFormu sayilar={gecmisSayilari} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
