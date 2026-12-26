import "server-only";
import { getDb } from "@/lib/db";
import type { Odev } from "@/lib/db/types";

// Ödev erişim kuralları tek yerde. Erişim her istekte güncel atamalara göre hesaplanır:
// atama kaldırılınca eski bağlantılar (ödev, teslim, fotoğraf) da hemen kapanır.

const anahtar = (dersId: string, sinifId: string) => `${dersId}|${sinifId}`;

/** Öğretmenin şu an ders verdiği (ders, sınıf) çiftleri. */
export async function ogretmenAtamaKumesi(ogretmenId: string): Promise<Set<string>> {
  const atamalar = await getDb().ogretmenAtamalari(ogretmenId);
  return new Set(atamalar.map((a) => anahtar(a.ders_id, a.sinif_id)));
}

export function atamadaMi(kume: Set<string>, odev: Pick<Odev, "ders_id" | "sinif_id">): boolean {
  return kume.has(anahtar(odev.ders_id, odev.sinif_id));
}

/** Öğretmen ödevi kendisi verdiyse ve o sınıf-ders ataması hâlâ duruyorsa erişir. */
export async function ogretmenOdeveErisir(ogretmenId: string, odev: Odev): Promise<boolean> {
  if (odev.ogretmen_id !== ogretmenId) return false;
  return atamadaMi(await ogretmenAtamaKumesi(ogretmenId), odev);
}

/** Öğrenci ödev kendi sınıfınaysa ve o ders sınıfa hâlâ atanmışsa erişir. */
export async function ogrenciOdeveErisir(ogrenci: { sinif_id: string }, odev: Odev): Promise<boolean> {
  if (odev.sinif_id !== ogrenci.sinif_id) return false;
  const atamalar = await getDb().sinifAtamalari(ogrenci.sinif_id);
  return atamalar.some((a) => a.ders_id === odev.ders_id);
}
