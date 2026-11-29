import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PersonelHesapFormu } from "@/components/shared/personel-hesap-formu";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { idareHesabiOlusturAction } from "@/features/sistem/actions";
import { IdareHesapTablosu } from "@/features/sistem/components/idare-hesap-tablosu";
import { idareHesaplari } from "@/features/sistem/hesaplar";
import { personelGerekli } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "İdare hesapları" };

export default async function IdareHesaplariSayfasi() {
  await personelGerekli("sistem");
  const hesaplar = await idareHesaplari();

  return (
    <>
      <SayfaBasligi
        baslik="İdare hesapları"
        aciklama="İdare paneline giren hesapları oluşturun, düzenleyin, yeni şifre verin veya silin. Öğretmen hesapları idare panelindeki Yönetim sayfasından yönetilir."
        geri={{ href: "/sistem", etiket: "Sistem durumu" }}
      />
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card className="gap-0 py-0 lg:col-span-2">
          <CardHeader className="py-4">
            <CardTitle>Hesaplar</CardTitle>
            <CardDescription>{hesaplar.length} idare hesabı</CardDescription>
          </CardHeader>
          <IdareHesapTablosu hesaplar={hesaplar} />
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>İdare hesabı oluştur</CardTitle>
            <CardDescription>Bu kullanıcı adı ve şifre ile personel giriş sayfasından girilir.</CardDescription>
          </CardHeader>
          <CardContent>
            <PersonelHesapFormu
              eylem={idareHesabiOlusturAction}
              idOnEki="idare"
              gonderEtiketi="İdare hesabı oluştur"
              not="Bu ilk şifreyi kişiye siz iletirsiniz. Kişi bu şifreyle ilk girişte kendi şifresini belirler."
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
