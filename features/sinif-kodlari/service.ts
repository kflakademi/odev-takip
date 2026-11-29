import "server-only";
import { randomInt, timingSafeEqual } from "node:crypto";
import type { OturumPersonel } from "@/lib/auth/guard";
import { ogretmenAtamaKumesi } from "@/lib/auth/yetki";
import { getDb } from "@/lib/db";
import type { Sinif } from "@/lib/db/types";
import { islemKaydet } from "@/lib/gecmis";
import type { KodSuresi } from "./sabitler";

// Sınıf etkinleştirme kodu: öğretmen derste kendi sınıfı için kısa süreli 6 haneli kod oluşturur; şifresini henüz
// belirlememiş öğrenci ilk girişte bu kodu girer. Kod sınıfın dışına çıksa da süresi kısa olduğu için işe yaramaz.

/** Öğretmenin ders verdiği sınıflar (ada göre sıralı). */
export async function ogretmenSiniflari(ogretmenId: string): Promise<Sinif[]> {
  const db = getDb();
  const [kume, siniflar] = await Promise.all([ogretmenAtamaKumesi(ogretmenId), db.siniflar()]);
  const idler = new Set([...kume].map((k) => k.split("|")[1]));
  return siniflar
    .filter((s) => idler.has(s.id))
    .sort((a, b) => a.ad.localeCompare(b.ad, "tr", { numeric: true }));
}

async function sinifinOgretmeniMi(ogretmenId: string, sinifId: string): Promise<Sinif | null> {
  return (await ogretmenSiniflari(ogretmenId)).find((s) => s.id === sinifId) ?? null;
}

/** Sınıf için yeni kod oluşturur; sınıfın önceki geçerli kodu kapanır. Öğretmen o sınıfa atanmamışsa null. */
export async function kodOlustur(ogretmen: OturumPersonel, sinifId: string, dakika: KodSuresi) {
  const sinif = await sinifinOgretmeniMi(ogretmen.id, sinifId);
  if (!sinif) return null;
  const kod = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const bitis = new Date(Date.now() + dakika * 60_000).toISOString();
  const kayit = await getDb().sinifKoduOlustur({ sinif_id: sinif.id, kod, olusturan_id: ogretmen.id, bitis });
  await islemKaydet(ogretmen, "sinif", "Sınıf etkinleştirme kodu oluşturdu", sinif.ad, `${dakika} dakika geçerli`);
  return kayit;
}

/** Kodu süresinden önce kapatır (yalnızca sınıfın öğretmeni). */
export async function kodSonlandir(ogretmen: OturumPersonel, kodId: string, sinifId: string): Promise<boolean> {
  const sinif = await sinifinOgretmeniMi(ogretmen.id, sinifId);
  if (!sinif || !(await getDb().sinifKoduSonlandir(kodId, sinif.id))) return false;
  await islemKaydet(ogretmen, "sinif", "Sınıf etkinleştirme kodunu kapattı", sinif.ad);
  return true;
}

/** Öğrencinin girdiği kod, sınıfının geçerli koduyla eşleşiyor mu (sabit sürede karşılaştırılır). */
export async function kodGecerliMi(sinifId: string, girilen: string): Promise<boolean> {
  if (!/^[0-9]{6}$/.test(girilen)) return false;
  const kodlar = await getDb().gecerliSinifKodlari([sinifId]);
  const g = Buffer.from(girilen);
  return kodlar.some((k) => timingSafeEqual(Buffer.from(k.kod), g));
}

export interface SinifEtkinlesme {
  sinif: Sinif;
  toplam: number;
  /** Şifresini henüz belirlememiş öğrenciler (okul numarasına göre sıralı). */
  bekleyenler: { id: string; okulNo: string; adSoyad: string }[];
  /** Sınıfın geçerli kodu; yoksa null. */
  kod: { id: string; kod: string; bitis: string } | null;
}

/** Öğretmenin sınıfları için etkinleştirme durumu ve geçerli kodlar. */
export async function etkinlesmeDurumu(ogretmenId: string): Promise<SinifEtkinlesme[]> {
  const db = getDb();
  const siniflar = await ogretmenSiniflari(ogretmenId);
  const [kodlar, ogrenciListeleri] = await Promise.all([
    db.gecerliSinifKodlari(siniflar.map((s) => s.id)),
    Promise.all(siniflar.map((s) => db.sinifOgrencileri(s.id))),
  ]);
  return siniflar.map((sinif, i) => {
    const ogrenciler = ogrenciListeleri[i];
    const kod = kodlar.find((k) => k.sinif_id === sinif.id);
    return {
      sinif,
      toplam: ogrenciler.length,
      bekleyenler: ogrenciler
        .filter((o) => !o.sifre_hash)
        .map((o) => ({ id: o.id, okulNo: o.okul_no, adSoyad: `${o.ad} ${o.soyad}` })),
      kod: kod ? { id: kod.id, kod: kod.kod, bitis: kod.bitis } : null,
    };
  });
}
