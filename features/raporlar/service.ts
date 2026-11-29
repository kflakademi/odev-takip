import "server-only";
import { getDb } from "@/lib/db";
import type { Odev, OdevTeslimOzeti } from "@/lib/db/types";
import { yuzde } from "@/lib/tarih";

export interface Oran {
  odevSayisi: number;
  /** Teslim edilmesi beklenen (öğrenci, ödev) çifti sayısı. */
  beklenen: number;
  teslim: number;
  onaylanan: number;
  bekleyen: number;
  oran: number;
}

const bos = (): Omit<Oran, "oran"> => ({ odevSayisi: 0, beklenen: 0, teslim: 0, onaylanan: 0, bekleyen: 0 });

/**
 * Oranlar teslim kayıtlarından hesaplanır; saklama süresi dolup fotoğrafı silinen teslimler de sayılır.
 * Beklenen sayı sınıfın güncel öğrenci sayısıdır; bu yüzden yalnızca hâlâ ödevin sınıfında olan
 * öğrencilerin teslimleri sayılır (başka sınıfa taşınan öğrencinin eski teslimi oranı %100'ün üstüne çıkarmasın).
 */
function topla(odevler: Odev[], ozetler: Map<string, OdevTeslimOzeti>, sinifMevcudu: Map<string, number>): Oran {
  const t = bos();
  for (const o of odevler) {
    const oz = ozetler.get(o.id);
    t.odevSayisi++;
    t.beklenen += sinifMevcudu.get(o.sinif_id) ?? 0;
    t.teslim += oz?.teslim ?? 0;
    t.onaylanan += oz?.onaylanan ?? 0;
    t.bekleyen += oz?.bekleyen ?? 0;
  }
  return { ...t, oran: yuzde(t.teslim, t.beklenen) };
}

async function temelVeri(odevler: Odev[]) {
  const db = getDb();
  const [teslimler, ogrenciler] = await Promise.all([db.teslimDurumlari(), db.ogrenciler()]);
  const sinifMevcudu = new Map<string, number>();
  const ogrenciSinifi = new Map<string, string>();
  for (const o of ogrenciler) {
    sinifMevcudu.set(o.sinif_id, (sinifMevcudu.get(o.sinif_id) ?? 0) + 1);
    ogrenciSinifi.set(o.id, o.sinif_id);
  }
  const odevSinifi = new Map(odevler.map((o) => [o.id, o.sinif_id]));
  const ozetMap = new Map<string, OdevTeslimOzeti>();
  for (const t of teslimler) {
    const sinif = odevSinifi.get(t.odev_id);
    if (!sinif || ogrenciSinifi.get(t.ogrenci_id) !== sinif) continue;
    const oz = ozetMap.get(t.odev_id) ?? { odev_id: t.odev_id, teslim: 0, onaylanan: 0, bekleyen: 0 };
    oz.teslim++;
    if (t.durum === "onaylandi") oz.onaylanan++;
    if (t.durum === "bekliyor") oz.bekleyen++;
    ozetMap.set(t.odev_id, oz);
  }
  return { ozetMap, sinifMevcudu };
}

/** Verilen ödevlerin her biri için oran ve listenin toplamı. */
export async function odevOranlari(odevler: Odev[]): Promise<{ odev: Map<string, Oran>; toplam: Oran }> {
  const { ozetMap, sinifMevcudu } = await temelVeri(odevler);
  return {
    odev: new Map(odevler.map((o) => [o.id, topla([o], ozetMap, sinifMevcudu)])),
    toplam: topla(odevler, ozetMap, sinifMevcudu),
  };
}

export interface OzetSatiri extends Oran {
  id: string;
  ad: string;
}

export interface IdareOzeti {
  genel: Oran & { ogretmenSayisi: number; sinifSayisi: number; ogrenciSayisi: number };
  ogretmenler: OzetSatiri[];
  siniflar: OzetSatiri[];
}

export async function idareOzeti(): Promise<IdareOzeti> {
  const db = getDb();
  const [odevler, ogretmenler, siniflar] = await Promise.all([db.odevler(), db.ogretmenler(), db.siniflar()]);
  const { ozetMap, sinifMevcudu } = await temelVeri(odevler);
  const ogrenciSayisi = [...sinifMevcudu.values()].reduce((a, b) => a + b, 0);
  const trSirasi = (a: OzetSatiri, b: OzetSatiri) => a.ad.localeCompare(b.ad, "tr", { numeric: true });

  return {
    genel: {
      ...topla(odevler, ozetMap, sinifMevcudu),
      ogretmenSayisi: ogretmenler.filter((o) => o.rol === "ogretmen").length,
      sinifSayisi: siniflar.length,
      ogrenciSayisi,
    },
    ogretmenler: ogretmenler
      .filter((o) => o.rol === "ogretmen")
      .map((o) => ({
        id: o.id,
        ad: o.ad_soyad,
        ...topla(odevler.filter((d) => d.ogretmen_id === o.id), ozetMap, sinifMevcudu),
      }))
      .sort(trSirasi),
    siniflar: siniflar
      .map((s) => ({ id: s.id, ad: s.ad, ...topla(odevler.filter((d) => d.sinif_id === s.id), ozetMap, sinifMevcudu) }))
      .sort(trSirasi),
  };
}
