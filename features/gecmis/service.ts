import "server-only";
import { getDb } from "@/lib/db";
import type { IslemKaydi, IslemTuru } from "@/lib/db/types";

export const ISLEM_TURLERI: { deger: IslemTuru; etiket: string }[] = [
  { deger: "sifre", etiket: "Şifre" },
  { deger: "ogrenci", etiket: "Öğrenci" },
  { deger: "ogretmen", etiket: "Öğretmen" },
  { deger: "sinif", etiket: "Sınıf" },
  { deger: "atama", etiket: "Atama" },
  { deger: "odev", etiket: "Ödev" },
  { deger: "teslim", etiket: "Teslim" },
  { deger: "sistem", etiket: "Sistem" },
];

const SAYFA_BOYU = 50;
const SAKLAMA_GUN = 365;

export interface GecmisSayfasi {
  kayitlar: IslemKaydi[];
  /** Daha eski kayıt varsa bir sonraki sayfanın başlangıç imleci (son kaydın zamanı). */
  sonraki: string | null;
}

/** En yeni kayıt önce, 50'şer kayıt. `once` verilirse o zamandan eski kayıtlar gelir. */
export async function islemGecmisi(filtre: { tur?: IslemTuru; once?: string }): Promise<GecmisSayfasi> {
  const satirlar = await getDb().islemler({ ...filtre, limit: SAYFA_BOYU + 1 });
  const kayitlar = satirlar.slice(0, SAYFA_BOYU);
  return {
    kayitlar,
    sonraki: satirlar.length > SAYFA_BOYU ? kayitlar[kayitlar.length - 1].created_at : null,
  };
}

/** Bir yıldan eski geçmiş kayıtlarını siler (günlük temizlik işi). */
export async function eskiGecmisiTemizle(): Promise<void> {
  await getDb().eskiIslemleriSil(new Date(Date.now() - SAKLAMA_GUN * 24 * 60 * 60 * 1000));
}
