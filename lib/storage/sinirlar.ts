/** Öğretmenin bir ödev için izin verebileceği en fazla fotoğraf (sayfa) sayısı. Tarayıcı ve sunucu aynı sınırı kullanır. */
export const EN_FAZLA_FOTO = 10;
/** Yeni ödevde önerilen fotoğraf sınırı (veritabanındaki varsayılanla aynı). */
export const VARSAYILAN_FOTO = 5;
/** Öğretmenin bir ödeve ekleyebileceği en fazla yönerge dosyası (fotoğraf veya PDF). */
export const EN_FAZLA_EK = 3;
/**
 * Tek ekin en büyük boyutu. Fotoğraflar tarayıcıda küçültülür; sınır asıl PDF içindir. Sunucu isteği
 * barındırma sınırının (4.5 MB) altında kalsın diye bir seferde gönderilen eklerin toplamı da bu kadardır.
 */
export const MAKS_EK_BAYT = 4 * 1024 * 1024;
