import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { sistemAyarlari } from "@/lib/ayarlar";

export const metadata: Metadata = { title: "KVKK aydınlatma metni ve gizlilik" };

/** Teslim fotoğraflarının saklama süresi sistem ayarlarından okunur. */
async function FotoSaklama() {
  const { saklamaGun } = await sistemAyarlari();
  return <>{saklamaGun} gün</>;
}

const VERILER: { kategori: string; veriler: string; kimden: string }[] = [
  {
    kategori: "Kimlik ve okul bilgisi",
    veriler: "Öğrenci adı, soyadı, okul numarası, sınıfı; personel adı soyadı, kullanıcı adı ve görevi",
    kimden: "Okul idaresi tarafından girilir",
  },
  {
    kategori: "Hesap güvenliği",
    veriler: "Şifrenin geri çevrilemez özeti (şifrenin kendisi saklanmaz), hatalı giriş denemeleri",
    kimden: "Kullanıcı",
  },
  {
    kategori: "E-posta adresi (isteğe bağlı)",
    veriler:
      "Öğrencinin ayarlardan kendisinin eklediği e-posta adresi ve gönderilen kodun geri çevrilemez özeti; yalnızca şifre sıfırlama için kullanılır",
    kimden: "Öğrenci",
  },
  {
    kategori: "Ödev ve teslim bilgisi",
    veriler:
      "Öğretmenin verdiği ödevler ve ekli dosyalar; öğrencinin gönderdiği ödev fotoğrafları, gönderim zamanı, öğretmen kararı ve notu, süre uzatmaları",
    kimden: "Öğretmen ve öğrenci",
  },
  {
    kategori: "Giriş ve işlem kayıtları",
    veriler:
      "Başarılı girişlerin zamanı, IP adresi ve cihaz türü (ör. Android telefon, Chrome); kimin hangi işlemi ne zaman yaptığı",
    kimden: "Sistem tarafından otomatik",
  },
  {
    kategori: "Cihaz bilgisi",
    veriler:
      "Oturum çerezi, hatalı deneme sınırı için rastgele cihaz kimliği çerezi, bildirime izin verildiyse bildirim aboneliği",
    kimden: "Kullanıcının tarayıcısı",
  },
];

const SURELER: { veri: string; sure: ReactNode }[] = [
  {
    veri: "Teslim fotoğrafları",
    sure: (
      <>
        Gönderimden{" "}
        <Suspense fallback="okulun belirlediği süre">
          <FotoSaklama />
        </Suspense>{" "}
        sonra otomatik silinir
      </>
    ),
  },
  { veri: "Giriş geçmişi (IP, cihaz türü)", sure: "90 gün" },
  { veri: "İşlem geçmişi", sure: "1 yıl" },
  { veri: "Hatalı giriş denemeleri", sure: "1 gün" },
  { veri: "E-posta adresi", sure: "Öğrenci ayarlardan kaldırana veya hesap silinene kadar" },
  { veri: "E-posta kodları", sure: "15 dakika geçerli, kullanılınca silinir" },
  { veri: "Oturum çerezi", sure: "Son kullanımdan sonra 60 gün veya çıkış yapılana kadar" },
  { veri: "Cihaz kimliği çerezi", sure: "1 yıl" },
  { veri: "Hesap, ödev ve teslim kayıtları", sure: "Hesap veya ödev okul tarafından silinene kadar" },
];

function Bolum({ baslik, children }: { baslik: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{baslik}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground [&_strong]:font-medium [&_strong]:text-foreground">
        {children}
      </CardContent>
    </Card>
  );
}

/** 6698 sayılı KVKK kapsamında aydınlatma metni: hangi verinin, neden, ne kadar süreyle ve kimlerle işlendiği. */
export default function GizlilikSayfasi() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 py-8 sm:py-12">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/">
          <ChevronLeft data-icon="inline-start" />
          Ana sayfa
        </Link>
      </Button>
      <div className="flex items-center gap-3">
        <Image src="/logo.png" alt="" width={40} height={40} className="size-10 shrink-0" />
        <div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">KVKK aydınlatma metni</h1>
          <p className="text-sm text-muted-foreground">
            KFL Ödev Takip Sistemi · Kişisel verilerin işlenmesi ve gizlilik
          </p>
        </div>
      </div>

      <Bolum baslik="Veri sorumlusu">
        <p>
          Bu sistemdeki kişisel veriler, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında veri sorumlusu
          sıfatıyla <strong>Keşan Fen Lisesi Müdürlüğü</strong> tarafından işlenir. Sistem yalnızca okulun ödev verme,
          teslim alma ve takip süreçleri için kullanılır.
        </p>
      </Bolum>

      <Bolum baslik="İşlenen veriler">
        {/* Telefonda kart listesi, geniş ekranda tablo */}
        <ul className="grid gap-2 sm:hidden">
          {VERILER.map((v) => (
            <li key={v.kategori} className="rounded-lg border p-3">
              <p className="font-medium text-foreground">{v.kategori}</p>
              <p>{v.veriler}</p>
              <p className="mt-1 text-xs">Kaynak: {v.kimden}</p>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-hidden rounded-lg border sm:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kategori</TableHead>
                <TableHead>Veriler</TableHead>
                <TableHead>Kaynak</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {VERILER.map((v) => (
                <TableRow key={v.kategori}>
                  <TableCell className="align-top font-medium whitespace-normal text-foreground">
                    {v.kategori}
                  </TableCell>
                  <TableCell className="align-top whitespace-normal">{v.veriler}</TableCell>
                  <TableCell className="align-top whitespace-normal">{v.kimden}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p>Sistemde reklam, pazarlama veya profil çıkarma amacıyla hiçbir veri toplanmaz ve kullanılmaz.</p>
      </Bolum>

      <Bolum baslik="İşleme amaçları ve hukuki sebep">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Ödevlerin öğrencilere iletilmesi, teslim alınması, değerlendirilmesi ve takip edilmesi</li>
          <li>Hesapların güvenliği: giriş doğrulama, hatalı deneme sınırı, şüpheli girişlerin fark edilmesi</li>
          <li>Yapılan işlemlerin kimin tarafından yapıldığının izlenebilmesi (hesap verebilirlik)</li>
          <li>E-posta adresi eklendiyse, şifresini unutan öğrencinin şifresini kendisinin yenileyebilmesi</li>
          <li>İzin verilmesi hâlinde yeni ödev, son gün ve değerlendirme bildirimlerinin gönderilmesi</li>
        </ul>
        <p>
          Veriler KVKK madde 5/2 kapsamında, okulun eğitim-öğretim görevinin yerine getirilmesi ve veri sorumlusunun
          meşru menfaati (hesap ve sistem güvenliği) hukuki sebeplerine dayanılarak işlenir. Bildirimler yalnızca
          tarayıcıda izin verildiğinde gönderilir ve Ayarlar sayfasından her zaman kapatılabilir.
        </p>
      </Bolum>

      <Bolum baslik="Kimler görebilir">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Öğrenci:</strong> yalnızca kendi ödevlerini, teslimlerini ve öğretmen notlarını görür.
          </li>
          <li>
            <strong>Öğretmen:</strong> yalnızca ders verdiği sınıfların öğrencilerini ve kendi verdiği ödevlerin
            teslimlerini görür.
          </li>
          <li>
            <strong>Okul idaresi:</strong> öğrenci ve öğretmen hesaplarını yönetir, ödev ve işlem geçmişini görür.
          </li>
          <li>
            <strong>Sistem yöneticisi (bilişim öğretmeni):</strong> sistemin çalışmasını, giriş geçmişini ve ayarları
            izler.
          </li>
        </ul>
        <p>
          Ödev fotoğrafları herkese açık bir adresle paylaşılmaz; her açılışta yetki denetlenir ve kısa süreli adres
          üretilir.
        </p>
        <p>Öğrencinin e-posta adresini yalnızca öğrencinin kendisi görür; öğretmen ve okul idaresi ekranlarında gösterilmez.</p>
      </Bolum>

      <Bolum baslik="Saklama süreleri">
        <ul className="divide-y rounded-lg border">
          {SURELER.map((s) => (
            <li key={s.veri} className="flex flex-col gap-0.5 px-3 py-2 sm:flex-row sm:justify-between sm:gap-4">
              <span className="font-medium text-foreground">{s.veri}</span>
              <span className="sm:text-right">{s.sure}</span>
            </li>
          ))}
        </ul>
      </Bolum>

      <Bolum baslik="Aktarım ve hizmet sağlayıcılar">
        <p>
          Veriler üçüncü kişilere satılmaz veya pazarlama amacıyla aktarılmaz. Sistemin çalışması için şu altyapı
          hizmetleri kullanılır:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Supabase:</strong> veritabanı ve dosya (fotoğraf) depolama
          </li>
          <li>
            <strong>Vercel:</strong> sitenin barındırılması
          </li>
          <li>
            <strong>Resend:</strong> e-posta adresi eklenmişse doğrulama ve şifre sıfırlama kodlarının gönderilmesi
          </li>
          <li>
            <strong>Cloudflare Turnstile:</strong> giriş ekranında otomatik (bot) girişlerin engellenmesi
          </li>
          <li>
            <strong>Tarayıcı bildirim servisleri</strong> (Google, Apple, Mozilla): bildirim açıldıysa bildirimin cihaza
            ulaştırılması
          </li>
        </ul>
        <p>
          Bu hizmet sağlayıcıların sunucuları yurt dışında bulunabilir. Aktarım, KVKK madde 9 hükümlerine uygun olarak
          ve yalnızca hizmetin sunulması için gereken ölçüde yapılır.
        </p>
      </Bolum>

      <Bolum baslik="Haklarınız">
        <p>KVKK madde 11 uyarınca okul idaresine başvurarak;</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>kişisel verilerinizin işlenip işlenmediğini öğrenme ve işlenmişse bilgi talep etme,</li>
          <li>işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,</li>
          <li>verilerin aktarıldığı üçüncü kişileri bilme,</li>
          <li>eksik veya yanlış işlenmiş verilerin düzeltilmesini, şartları varsa silinmesini isteme,</li>
          <li>otomatik sistemlerle analiz sonucu aleyhinize bir sonuç çıkmasına itiraz etme,</li>
          <li>kanuna aykırı işleme nedeniyle zarara uğramanız hâlinde zararın giderilmesini talep etme</li>
        </ul>
        <p>haklarına sahipsiniz. 18 yaşından küçük öğrenciler bu haklarını velileri aracılığıyla da kullanabilir.</p>
      </Bolum>

      <Bolum baslik="Başvuru">
        <p>
          Sorularınız ve başvurularınız için <strong>Keşan Fen Lisesi Müdürlüğü</strong>&apos;ne yazılı olarak veya okul
          idaresine şahsen başvurabilirsiniz. Başvurular en geç 30 gün içinde yanıtlanır.
        </p>
      </Bolum>
    </main>
  );
}
