import "server-only";
import type { OturumOgrenci } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import type { Ders, Sinif } from "@/lib/db/types";
import { uzatmalariUygula } from "@/lib/odev-durumu";
import { suresiGectiMi } from "@/lib/tarih";

export interface OgrenciDersi {
  ders: Ders;
  odevSayisi: number;
  /** Süresi geçmemiş, teslim edilmemiş veya düzeltme istenen ödev sayısı. */
  yapilacak: number;
  /** En yeni yapılacak ödevin verilme zamanı (yoksa boş); sıralama için. */
  sonOdev: string;
}

export async function ogrenciDersleri(ogrenci: OturumOgrenci): Promise<OgrenciDersi[]> {
  const db = getDb();
  const [atamalar, dersler, sinifOdevleri, teslimler, uzatmalar] = await Promise.all([
    db.sinifAtamalari(ogrenci.sinif_id),
    db.dersler(),
    db.sinifOdevleri(ogrenci.sinif_id),
    db.ogrenciTeslimleri(ogrenci.id),
    db.ogrenciUzatmalari(ogrenci.id),
  ]);
  const odevler = uzatmalariUygula(sinifOdevleri, uzatmalar);
  const dersIdleri = new Set(atamalar.map((a) => a.ders_id));
  const teslimDurumu = new Map(teslimler.map((t) => [t.odev_id, t.durum]));

  return dersler
    .filter((d) => dersIdleri.has(d.id))
    .map((ders) => {
      const dersOdevleri = odevler.filter((o) => o.ders_id === ders.id);
      const yapilacaklar = dersOdevleri.filter((o) => {
        const d = teslimDurumu.get(o.id);
        return (d === undefined || d === "duzeltilmeli") && !suresiGectiMi(o.son_tarih);
      });
      // En yeni yapılacak ödevin verilme zamanı (ISO metin, karşılaştırılabilir).
      const sonOdev = yapilacaklar.reduce((m, o) => (o.created_at > m ? o.created_at : m), "");
      return { ders, odevSayisi: dersOdevleri.length, yapilacak: yapilacaklar.length, sonOdev };
    })
    // Yapılacak ödevi olan dersler üstte (en son ödev verilen başta), kalanlar alfabetik.
    .sort(
      (a, b) =>
        Number(b.yapilacak > 0) - Number(a.yapilacak > 0) ||
        b.sonOdev.localeCompare(a.sonOdev) ||
        a.ders.ad.localeCompare(b.ders.ad, "tr"),
    );
}

export interface Atama {
  ders: Ders;
  sinif: Sinif;
}

/** Öğretmenin ders verdiği (ders, sınıf) çiftleri. */
export async function ogretmenAtamalari(ogretmenId: string): Promise<Atama[]> {
  const db = getDb();
  const [atamalar, dersler, siniflar] = await Promise.all([db.ogretmenAtamalari(ogretmenId), db.dersler(), db.siniflar()]);
  const dersMap = new Map(dersler.map((d) => [d.id, d]));
  const sinifMap = new Map(siniflar.map((s) => [s.id, s]));
  return atamalar
    .flatMap((a) => {
      const ders = dersMap.get(a.ders_id);
      const sinif = sinifMap.get(a.sinif_id);
      return ders && sinif ? [{ ders, sinif }] : [];
    })
    .sort(
      (a, b) =>
        a.sinif.ad.localeCompare(b.sinif.ad, "tr", { numeric: true }) || a.ders.ad.localeCompare(b.ders.ad, "tr"),
    );
}
