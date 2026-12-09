# Ödev Takip Sistemi

Öğrenciler ödev fotoğrafı yükler, öğretmenler onaylar veya düzeltme ister, idare tüm sistemi izler.

Teknoloji: Next.js 16 (App Router), TypeScript (strict), Tailwind CSS 4, shadcn/ui (tweakcn teması), Supabase (Postgres + Storage), zod, bcryptjs, jose.

## Kurulum

```bash
npm install
cp .env.example .env.local   # değerleri doldurun (aşağıya bakın)
npm run dev                  # http://localhost:3000
```

Diğer komutlar:

| Komut | Açıklama |
| --- | --- |
| `npm run build` | Production derlemesi |
| `npm run lint` | ESLint |
| `npm run typecheck` | Route tiplerini üretir ve TypeScript kontrolü yapar |
| `npm run hesap:olustur` | Öğretmen / idare hesabı oluşturur veya şifresini değiştirir |
| `npm run import:ogrenciler -- <dosya.csv>` | Öğrencileri CSV'den aktarır |
| `npm run import:atamalar -- <dosya.csv>` | Öğretmen-ders-sınıf atamalarını CSV'den aktarır |

## Ortam değişkenleri

| Değişken | Açıklama |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase proje adresi (zorunlu). |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role anahtarı. Yalnızca sunucuda kullanılır, tarayıcıya gönderilmez. |
| `SESSION_SECRET` | Oturum çerezini imzalar. En az 32 karakter. Üretmek için: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` |
| `CRON_SECRET` | `/api/cron/cleanup` çağrısında `Authorization: Bearer <CRON_SECRET>` olarak gönderilir. |
| `RETENTION_DAYS` | Karar verilen fotoğrafların kaç gün sonra silineceği (varsayılan 14). |

Gerçek anahtarlar yalnızca `.env.local` (yerel) veya barındırma ortamının gizli değişkenlerinde tutulur; repoya yazılmaz.

## Supabase kurulumu

1. `supabase/migrations/` altındaki dosyaları sırayla uygulayın (Supabase CLI ile `supabase db push` ya da panelde SQL Editor). `0001_init.sql` tabloları, `odev_teslim_ozet` görünümünü, RLS'yi (policy olmadan) ve private `odev-fotograflari` bucket'ını oluşturur. `0002_service_role_grants.sql` yalnızca `service_role`'a tablo yetkisi verir (proje varsayılan yetki vermiyor; bu olmadan sunucu sorguları "permission denied" alır). `0003_giris_denemeleri.sql` giriş denemesi sayacı tablosunu ekler. `0004_ogretmen_sil.sql` öğretmeni ödev ve teslimleriyle tek işlemde silen `ogretmen_sil` fonksiyonunu ekler (yalnızca service role çalıştırabilir).
2. `.env.local` içine `NEXT_PUBLIC_SUPABASE_URL` ve `SUPABASE_SERVICE_ROLE_KEY` değerlerini girin.
3. Hesapları ve verileri yükleyin:

```bash
npm run hesap:olustur                                   # her öğretmen ve idare için tekrarlayın
npm run import:atamalar -- atamalar.csv                 # kullanici_adi,ders,sinif
npm run import:ogrenciler -- ogrenciler.csv             # okul_no,ad,soyad,sinif[,tc_son4]
```

- CSV UTF-8 olmalı; virgül veya noktalı virgül ayraç kabul edilir (Excel'in Türkçe çıktısı dahil).
- Öğrenci aktarımı tekrar çalıştırılabilir: okul numarasına göre günceller, öğrencinin kendi şifresine dokunmaz.
- `tc_son4` sütunu (TC kimlik numarasının son 4 hanesi) öğrencinin ilk şifresini `okulno.tcson4` (ör. `999.1111`) olarak tanımlar. Yalnızca hash'i saklanır. Sütun yoksa veya hücre boşsa mevcut ilk şifre korunur; ilk şifresi olmayan öğrenci giriş yapamaz.
- `hesap:olustur` şifreyi komut satırından gizli olarak sorar; şifre dosyaya yazılmaz.

Geri alma: `supabase/rollback/0001_init_down.sql` tüm tabloları ve bucket'ı siler. Bu dosya bilinçli olarak migrations klasörünün dışındadır ve yalnızca elle çalıştırılmalıdır.

## Güvenlik ve yetki

- Kimlik doğrulama Supabase Auth kullanmaz. Şifreler bcryptjs ile hashlenir; oturum jose ile imzalanmış, 8 saat geçerli httpOnly çerezde tutulur.
- Veritabanına yalnızca sunucu kodu erişir (service role). Tablolarda RLS açık ve policy yok; `anon` ve `authenticated` rollerinin yetkileri kaldırılmıştır.
- Her sayfa ve server action rolü ve kaynağa erişimi kendisi doğrular (`lib/auth/guard.ts` ve feature servisleri). `proxy.ts` yalnızca yönlendirme yapar.
- Öğretmen bir ödeve, teslimlerine ve fotoğraflarına ancak ödevi kendisi verdiyse ve o sınıf-ders ataması hâlâ duruyorsa erişir. Atama kaldırılınca erişim hemen kapanır (kurallar `lib/auth/yetki.ts` içinde). Öğrenci yalnızca kendi sınıfına atanmış derslerin ödevlerini görür.
- Fotoğraf bağlantıları 60 saniyelik imzalı adreslerdir.
- Deneme yanılma koruması: 15 dakikada bir hesaba 10, bir IP adresinden 50 hatalı girişten sonra giriş geçici olarak durur (`features/auth/sinirlama.ts`).
- Güvenlik başlıkları (`next.config.ts`): çerçeve içine alınma engeli, `nosniff`, referrer politikası.
- İdare, Yönetim ekranından sınıf (oluştur, adlandır, boşsa sil), öğrenci (ekle, düzenle, taşı, sil) ve öğretmen ile ders ataması yönetir. Öğrenci silinince teslimleri ve fotoğrafları da silinir.
- Kendi şifresi olmayan öğrenci `okulno.tcson4` ilk şifresiyle girer ve panellere geçmeden kendi şifresini belirlemek zorundadır. Öğretmen (kendi sınıfları) veya idare şifreyi sıfırlayınca öğrenci yine bu ilk şifreye döner; sıfırlama açık oturumları da kapatır. İlk şifre 4 haneli olduğundan tahmine karşı giriş deneme sınırı ve isteğe bağlı Turnstile doğrulaması uygulanır.

## Fotoğraflar ve saklama

- Tarayıcıda yükleme öncesi sıkıştırılır: en uzun kenar 1600 px, JPEG kalite 0.7 (gerekirse 0.6 / 0.5), hedef 300 KB altı. Sunucu en fazla 1.5 MB ve gerçek JPEG kabul eder.
- Yol: `odevler/{ogrenci_id}/{odev_id}/{uuid}.jpg`, private bucket. Görüntüleme 5 dakikalık signed URL ile yapılır.
- Yeniden yüklemede durum "Bekliyor" olur, not temizlenir ve eski fotoğraf silinir.
- Onaylanan veya düzeltme istenen fotoğraflar karar tarihinden `RETENTION_DAYS` gün sonra silinir; `foto_yolu` null olur, teslim kaydı ve not kalır. Teslim oranları kayıtlardan hesaplanır.

### Temizlik işi

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/cleanup
# {"silinen":1,"hatali":0}
```

Günlük çağırmak için Vercel Cron (`vercel.json` içinde `crons`, Vercel `CRON_SECRET`'i otomatik olarak Bearer başlığıyla gönderir) ya da Supabase `pg_cron` + `pg_net` kullanılabilir. Projede `vercel.json` ile her gün 03:00 UTC (06:00 TR) çalışacak şekilde ayarlıdır.

## Kod yapısı

```
app/            sayfalar ve route'lar (yalnızca feature servislerini çağırır)
features/       auth, siniflar, dersler, odevler, teslimler, raporlar
                her biri: service.ts (iş kuralı + yetki), actions.ts (server action), components/
lib/db/         veri erişim katmanı (Supabase; tipler ve Db arayüzü types.ts içinde)
lib/auth/       oturum, şifre hash, guard
lib/storage/    yükleme, signed URL, tarayıcıda sıkıştırma
lib/validations zod şemaları
components/ui   shadcn bileşenleri (elle değiştirilmez)
components/shared uygulamaya özel küçük bileşenler
supabase/       migration ve geri alma
scripts/        hesap oluşturma ve CSV aktarımı
```
