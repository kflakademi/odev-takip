import "server-only";
import type { OturumPersonel } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import type { Ogrenci, Sinif } from "@/lib/db/types";
import { ogrenciOdevSatirlariHesapla, type OgrenciOdevSatiri } from "@/lib/odev-durumu";

/** sifreBelirlendi: kendi şifresi var. ilkSifreVar: TC son 4 hanesi girilmiş, ilk şifreyle girebilir. */
export interface HesapDurumu {
  sifreBelirlendi: boolean;
  ilkSifreVar: boolean;
}

export function hesapDurumu(o: Pick<Ogrenci, "sifre_hash" | "ilk_sifre_hash">): HesapDurumu {
  return { sifreBelirlendi: o.sifre_hash !== null, ilkSifreVar: o.ilk_sifre_hash !== null };
}

export interface OgrenciSatiri extends Pick<Ogrenci, "id" | "okul_no" | "ad" | "soyad">, HesapDurumu {
  sinifAdi: string;
}

function satir(o: Ogrenci, sinifAdi: string): OgrenciSatiri {
  return { id: o.id, okul_no: o.okul_no, ad: o.ad, soyad: o.soyad, sinifAdi, ...hesapDurumu(o) };
}

/** Öğretmen yalnızca ders verdiği sınıfı görebilir. */
export async function ogretmenSinifi(
  ogretmen: OturumPersonel,
  sinifId: string,
): Promise<{ sinif: Sinif; ogrenciler: OgrenciSatiri[] } | null> {
  const db = getDb();
  const [atamalar, sinif] = await Promise.all([db.ogretmenAtamalari(ogretmen.id), db.sinif(sinifId)]);
  if (!sinif || !atamalar.some((a) => a.sinif_id === sinifId)) return null;
  const ogrenciler = await db.sinifOgrencileri(sinifId);
  return { sinif, ogrenciler: ogrenciler.map((o) => satir(o, sinif.ad)) };
}

/** İdare: okul numarası veya ad/soyad ile arama. */
export async function ogrenciAra(sorgu: string): Promise<OgrenciSatiri[]> {
  const q = sorgu.trim().toLocaleLowerCase("tr");
  if (!q) return [];
  const db = getDb();
  const [ogrenciler, siniflar] = await Promise.all([db.ogrenciler(), db.siniflar()]);
  const sinifAdi = new Map(siniflar.map((s) => [s.id, s.ad]));
  return ogrenciler
    .filter((o) => o.okul_no === q || `${o.ad} ${o.soyad}`.toLocaleLowerCase("tr").includes(q))
    .slice(0, 50)
    .map((o) => satir(o, sinifAdi.get(o.sinif_id) ?? "-"));
}

export interface DersOzeti {
  dersId: string;
  dersAdi: string;
  verilen: number;
  teslimEdilen: number;
  onaylanan: number;
  /** Son tarihi geçmiş ve teslim edilmemiş ya da istenen düzeltme yapılmamış ödevler. */
  geciken: number;
}

export interface OgrenciGecmisi {
  ogrenci: OgrenciSatiri;
  sinifId: string;
  satirlar: OgrenciOdevSatiri[];
  dersler: DersOzeti[];
}

/**
 * İdare: bir öğrencinin tüm derslerdeki ödevleri ve ders bazında özeti. Öğrenci panelindeki kuralla
 * aynıdır (yalnızca sınıfa hâlâ atanmış derslerin ödevleri). Liste en yeni son tarihten başlar.
 */
export async function ogrenciGecmisi(ogrenciId: string): Promise<OgrenciGecmisi | null> {
  const db = getDb();
  const ogrenci = await db.ogrenci(ogrenciId);
  if (!ogrenci) return null;
  const [sinif, atamalar, odevler, teslimler, dersler, uzatmalar] = await Promise.all([
    db.sinif(ogrenci.sinif_id),
    db.sinifAtamalari(ogrenci.sinif_id),
    db.sinifOdevleri(ogrenci.sinif_id),
    db.ogrenciTeslimleri(ogrenci.id),
    db.dersler(),
    db.ogrenciUzatmalari(ogrenci.id),
  ]);
  const satirlar = ogrenciOdevSatirlariHesapla({ atamalar, odevler, teslimler, dersler, uzatmalar, simdi: Date.now() }).sort(
    (a, b) => b.odev.son_tarih.localeCompare(a.odev.son_tarih),
  );

  const ozet = new Map<string, DersOzeti>();
  for (const { ders, teslim, aciliyet } of satirlar) {
    const o = ozet.get(ders.id) ?? { dersId: ders.id, dersAdi: ders.ad, verilen: 0, teslimEdilen: 0, onaylanan: 0, geciken: 0 };
    o.verilen += 1;
    if (teslim) o.teslimEdilen += 1;
    if (teslim?.durum === "onaylandi") o.onaylanan += 1;
    if (aciliyet === "gecikti") o.geciken += 1;
    ozet.set(ders.id, o);
  }
  // Ödevi olmayan atanmış dersler de listede görünsün.
  for (const a of atamalar) {
    const ders = dersler.find((d) => d.id === a.ders_id);
    if (ders && !ozet.has(ders.id)) {
      ozet.set(ders.id, { dersId: ders.id, dersAdi: ders.ad, verilen: 0, teslimEdilen: 0, onaylanan: 0, geciken: 0 });
    }
  }

  return {
    ogrenci: satir(ogrenci, sinif?.ad ?? "-"),
    sinifId: ogrenci.sinif_id,
    satirlar,
    dersler: [...ozet.values()].sort((a, b) => a.dersAdi.localeCompare(b.dersAdi, "tr")),
  };
}
