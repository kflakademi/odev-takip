import "server-only";
import type { OturumPersonel } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import type { IslemTuru, Odev, Ogrenci } from "@/lib/db/types";

/** İşlemi yapan: personel (öğretmen/idare) veya öğrencinin kendisi. */
export type Yapan = OturumPersonel | Pick<Ogrenci, "id" | "ad" | "soyad" | "okul_no">;

const ogrenciMi = (y: Yapan): y is Pick<Ogrenci, "id" | "ad" | "soyad" | "okul_no"> => "okul_no" in y;

/**
 * İşlem geçmişine kayıt düşer. Asıl işlem tamamlandıktan sonra çağrılır; kayıt yazılamazsa
 * işlem geri alınmaz (kullanıcının yaptığı iş kaybolmasın), hata sunucu günlüğüne yazılır.
 */
export async function islemKaydet(
  yapan: Yapan,
  tur: IslemTuru,
  islem: string,
  hedef: string,
  ayrinti?: string | null,
): Promise<void> {
  try {
    await getDb().islemEkle({
      yapan_id: yapan.id,
      yapan_ad: ogrenciMi(yapan) ? `${yapan.ad} ${yapan.soyad} (${yapan.okul_no})` : yapan.ad_soyad,
      yapan_rol: ogrenciMi(yapan) ? "ogrenci" : yapan.rol,
      tur,
      islem,
      hedef,
      ayrinti: ayrinti || null,
    });
  } catch (e) {
    console.error("[gecmis] işlem kaydı yazılamadı", { tur, islem, hedef }, e);
  }
}

/** Öğrenciyi geçmişte tanınır biçimde yazar: "Ad Soyad (okul no, sınıf)". */
export function ogrenciEtiketi(o: { ad: string; soyad: string; okul_no: string }, sinifAdi?: string): string {
  return `${o.ad} ${o.soyad} (${o.okul_no}${sinifAdi ? `, ${sinifAdi}` : ""})`;
}

/** Ödevi geçmişte tanınır biçimde yazar: "Hücre bölünmesi (Biyoloji, 11-B)". */
export async function odevEtiketi(odev: Pick<Odev, "baslik" | "ders_id" | "sinif_id">): Promise<string> {
  const db = getDb();
  const [ders, sinif] = await Promise.all([db.ders(odev.ders_id), db.sinif(odev.sinif_id)]);
  return `${odev.baslik} (${ders?.ad ?? "-"}, ${sinif?.ad ?? "-"})`;
}
