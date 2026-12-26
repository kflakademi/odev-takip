import "server-only";
import type { OturumOgrenci, OturumPersonel } from "@/lib/auth/guard";
import { atamadaMi, ogrenciOdeveErisir, ogretmenAtamaKumesi, ogretmenOdeveErisir } from "@/lib/auth/yetki";
import { getDb } from "@/lib/db";
import type { Ders, Odev, Sinif, Teslim } from "@/lib/db/types";
import { bildirimPlanla } from "@/lib/bildirim";
import { islemKaydet, odevEtiketi } from "@/lib/gecmis";
import {
  ogrenciOdevSatirlariHesapla,
  uzatmalariUygula,
  type OgrenciOdevi,
  type OgrenciOdevSatiri,
} from "@/lib/odev-durumu";
import { getStorage } from "@/lib/storage";
import { ekleriYukle, type YeniEk } from "./ekler";
import { suresiGectiMi, tarihYaz, yerelTarihtenIso } from "@/lib/tarih";

export type { OdevAciliyeti, OgrenciOdevSatiri } from "@/lib/odev-durumu";

/** Öğrencinin, sınıfına hâlâ atanmış derslerdeki ödevleri (isteğe bağlı tek ders), aciliyete göre sıralı. */
async function ogrenciOdevSatirlari(ogrenci: OturumOgrenci, dersId?: string): Promise<OgrenciOdevSatiri[]> {
  const db = getDb();
  const [atamalar, odevler, teslimler, dersler, uzatmalar] = await Promise.all([
    db.sinifAtamalari(ogrenci.sinif_id),
    db.sinifOdevleri(ogrenci.sinif_id),
    db.ogrenciTeslimleri(ogrenci.id),
    db.dersler(),
    db.ogrenciUzatmalari(ogrenci.id),
  ]);
  return ogrenciOdevSatirlariHesapla({ atamalar, odevler, teslimler, dersler, uzatmalar, simdi: Date.now(), dersId });
}

/** Öğrencinin sınıfına atanmış bir dersin ödevleri; ders sınıfa atanmamışsa null. */
export async function ogrenciDersOdevleri(
  ogrenci: OturumOgrenci,
  dersId: string,
): Promise<{ ders: Ders; odevler: OgrenciOdevSatiri[] } | null> {
  const db = getDb();
  const [ders, atamalar] = await Promise.all([db.ders(dersId), db.sinifAtamalari(ogrenci.sinif_id)]);
  if (!ders || !atamalar.some((a) => a.ders_id === dersId)) return null;
  return { ders, odevler: await ogrenciOdevSatirlari(ogrenci, dersId) };
}

/** Öğrencinin tüm derslerdeki ödevleri, ders sayfasıyla aynı aciliyet sıralamasında. */
export function ogrenciTumOdevleri(ogrenci: OturumOgrenci): Promise<OgrenciOdevSatiri[]> {
  return ogrenciOdevSatirlari(ogrenci);
}

export interface OgrenciOdevDetayi {
  /** Süre uzatıldıysa son tarih öğrenciye özel tarihtir. */
  odev: OgrenciOdevi;
  ders: Ders;
  teslim: Pick<Teslim, "durum" | "not" | "puan" | "gec" | "created_at" | "karar_at"> | null;
  /** Sayfa fotoğraflarının kısa süreli imzalı adresleri; saklama süresi dolduysa boş. */
  fotoUrlleri: string[];
}

export async function ogrenciOdevDetayi(ogrenci: OturumOgrenci, odevId: string): Promise<OgrenciOdevDetayi | null> {
  const db = getDb();
  const kayit = await db.odev(odevId);
  if (!kayit || !(await ogrenciOdeveErisir(ogrenci, kayit))) return null;
  const [ders, teslim, uzatmalar] = await Promise.all([
    db.ders(kayit.ders_id),
    db.ogrenciTeslimi(kayit.id, ogrenci.id),
    db.ogrenciUzatmalari(ogrenci.id),
  ]);
  if (!ders) return null;
  const [odev] = uzatmalariUygula([kayit], uzatmalar);
  const fotoUrlleri = await Promise.all((teslim?.foto_yollari ?? []).map((y) => getStorage().imzaliUrl(y)));
  return {
    odev,
    ders,
    teslim: teslim
      ? {
          durum: teslim.durum,
          not: teslim.not,
          puan: teslim.puan,
          gec: teslim.gec,
          created_at: teslim.created_at,
          karar_at: teslim.karar_at,
        }
      : null,
    fotoUrlleri,
  };
}

/** Yalnızca öğretmenin hâlâ atandığı sınıf ve derslerdeki ödevleri döner. */
export async function ogretmenOdevleri(
  ogretmenId: string,
  filtre?: { dersId?: string; sinifId?: string },
): Promise<Odev[]> {
  const [odevler, kume] = await Promise.all([getDb().ogretmenOdevleri(ogretmenId), ogretmenAtamaKumesi(ogretmenId)]);
  return odevler.filter(
    (o) =>
      atamadaMi(kume, o) &&
      (!filtre?.dersId || o.ders_id === filtre.dersId) &&
      (!filtre?.sinifId || o.sinif_id === filtre.sinifId),
  );
}

export interface OdevBaglami {
  odev: Odev;
  ders: Ders;
  sinif: Sinif;
}

/** Yalnızca ödevi veren ve o sınıf-derse hâlâ atanmış öğretmen erişebilir. */
export async function ogretmenOdevi(ogretmen: OturumPersonel, odevId: string): Promise<OdevBaglami | null> {
  const db = getDb();
  const odev = await db.odev(odevId);
  if (!odev || !(await ogretmenOdeveErisir(ogretmen.id, odev))) return null;
  const [ders, sinif] = await Promise.all([db.ders(odev.ders_id), db.sinif(odev.sinif_id)]);
  return ders && sinif ? { odev, ders, sinif } : null;
}

export interface OdevGirdisi {
  atamalar: { dersId: string; sinifId: string }[];
  maksFoto: number;
  gecTeslim: boolean;
  baslik: string;
  aciklama: string;
  sonTarih: string;
}

/**
 * Aynı ödevi seçilen her sınıfa ayrı bir ödev olarak verir (her sınıfın teslimleri ayrı izlenir).
 * Seçimlerden biri bile öğretmenin ataması değilse hiçbiri oluşturulmaz; kayıtlar tek komutla yazılır.
 */
export async function odevleriOlustur(
  ogretmen: OturumPersonel,
  girdi: OdevGirdisi,
  ekler: (YeniEk & { tur: "foto" | "pdf" })[] = [],
): Promise<Odev[] | null> {
  const db = getDb();
  const atamalar = await db.ogretmenAtamalari(ogretmen.id);
  const anahtar = (dersId: string, sinifId: string) => `${dersId}|${sinifId}`;
  const yetkili = new Set(atamalar.map((a) => anahtar(a.ders_id, a.sinif_id)));
  const secilen = [...new Map(girdi.atamalar.map((a) => [anahtar(a.dersId, a.sinifId), a])).values()];
  if (secilen.length === 0 || !secilen.every((a) => yetkili.has(anahtar(a.dersId, a.sinifId)))) return null;

  const sonTarih = yerelTarihtenIso(girdi.sonTarih);
  const odevler = await db.odevleriOlustur(
    secilen.map((a) => ({
      ders_id: a.dersId,
      sinif_id: a.sinifId,
      ogretmen_id: ogretmen.id,
      baslik: girdi.baslik,
      aciklama: girdi.aciklama,
      son_tarih: sonTarih,
      maks_foto: girdi.maksFoto,
      gec_teslim: girdi.gecTeslim,
    })),
  );

  // Her ödev eklerin kendi kopyasını alır (bir sınıfın ödevi silinince ötekilerin dosyaları kalır).
  // Yükleme başarısız olursa ödev eksiz kalır; öğretmen ödev sayfasından yeniden ekleyebilir.
  if (ekler.length > 0) {
    await Promise.all(
      odevler.map(async (odev) => {
        try {
          odev.ekler = await ekleriYukle(odev.id, ekler);
          await db.odevEkleriGuncelle(odev.id, odev.ekler);
        } catch (e) {
          console.error("[odev] ekler yüklenemedi", e);
          odev.ekler = [];
        }
      }),
    );
  }

  for (const odev of odevler) {
    await islemKaydet(
      ogretmen,
      "odev",
      "Ödev verdi",
      await odevEtiketi(odev),
      `Son tarih: ${tarihYaz(odev.son_tarih)} · En fazla ${odev.maks_foto} fotoğraf${odev.gec_teslim ? " · Geç teslim açık" : ""}${odev.ekler.length ? ` · ${odev.ekler.length} dosya` : ""}`,
    );
    bildirimPlanla(async () => {
      const [ogrenciler, ders] = await Promise.all([db.sinifOgrencileri(odev.sinif_id), db.ders(odev.ders_id)]);
      return {
        alicilar: ogrenciler.map((o) => o.id),
        mesaj: {
          baslik: `${ders?.ad ?? "Yeni ödev"}: yeni ödev`,
          govde: `${odev.baslik} · Son tarih: ${tarihYaz(odev.son_tarih)}`,
          url: `/ogrenci/odevler/${odev.id}`,
          tag: `odev-${odev.id}`,
        },
      };
    });
  }
  return odevler;
}

export type OdevIslemSonucu = { tamam: true } | { tamam: false; hata: string };

/** Başlık, açıklama ve son tarihi günceller. Son tarih geçmiş bir zaman olamaz. */
export async function odevGuncelle(
  ogretmen: OturumPersonel,
  odevId: string,
  girdi: { baslik: string; aciklama: string; sonTarih: string; maksFoto: number; gecTeslim: boolean },
): Promise<OdevIslemSonucu> {
  const db = getDb();
  const odev = await db.odev(odevId);
  if (!odev || !(await ogretmenOdeveErisir(ogretmen.id, odev))) {
    return { tamam: false, hata: "Bu ödev üzerinde işlem yetkiniz yok." };
  }
  const sonTarih = yerelTarihtenIso(girdi.sonTarih);
  // Son tarih değiştirildiyse ileri bir zaman olmalı; süresi geçmiş ödevde tarihe dokunmadan diğer ayarlar
  // (ör. geç teslimi açmak) değiştirilebilir.
  const tarihDegisti = Math.abs(new Date(sonTarih).getTime() - new Date(odev.son_tarih).getTime()) >= 60_000;
  if (tarihDegisti && suresiGectiMi(sonTarih)) return { tamam: false, hata: "Son tarih geçmiş bir zaman olamaz." };
  await db.odevGuncelle(odev.id, {
    baslik: girdi.baslik,
    aciklama: girdi.aciklama,
    son_tarih: tarihDegisti ? sonTarih : odev.son_tarih,
    maks_foto: girdi.maksFoto,
    gec_teslim: girdi.gecTeslim,
  });

  const degisenler: string[] = [];
  if (odev.baslik !== girdi.baslik) degisenler.push(`Eski başlık: ${odev.baslik}`);
  if (odev.aciklama !== girdi.aciklama) degisenler.push("Açıklama değişti");
  if (tarihDegisti) {
    degisenler.push(`Son tarih: ${tarihYaz(odev.son_tarih)} yerine ${tarihYaz(sonTarih)}`);
  }
  if (odev.maks_foto !== girdi.maksFoto) degisenler.push(`Fotoğraf sınırı: ${odev.maks_foto} yerine ${girdi.maksFoto}`);
  if (odev.gec_teslim !== girdi.gecTeslim)
    degisenler.push(girdi.gecTeslim ? "Geç teslim açıldı" : "Geç teslim kapatıldı");
  if (degisenler.length > 0) {
    await islemKaydet(
      ogretmen,
      "odev",
      "Ödevi düzenledi",
      await odevEtiketi({ ...odev, baslik: girdi.baslik }),
      degisenler.join(" · "),
    );
  }
  return { tamam: true };
}

/**
 * Ödevi siler: teslimler veritabanında aynı silme komutuyla gider, ardından fotoğraflar depodan kaldırılır.
 * Kayıt önce silinir; depo silme başarısız olsa bile kayıtsız kalan dosya gösterilmez.
 */
export async function odevSil(ogretmen: OturumPersonel, odevId: string): Promise<OdevIslemSonucu> {
  const db = getDb();
  const odev = await db.odev(odevId);
  if (!odev || !(await ogretmenOdeveErisir(ogretmen.id, odev))) {
    return { tamam: false, hata: "Bu ödev üzerinde işlem yetkiniz yok." };
  }
  const [teslimler, etiket] = await Promise.all([db.odevTeslimleri(odev.id), odevEtiketi(odev)]);
  const yollar = [...teslimler.flatMap((t) => t.foto_yollari), ...odev.ekler.map((k) => k.yol)];
  await db.odevSil(odev.id);
  await getStorage()
    .sil(yollar)
    .catch((e) => console.error("[odev] silinen ödevin fotoğrafları kaldırılamadı", e));
  await islemKaydet(ogretmen, "odev", "Ödevi sildi", etiket, `${teslimler.length} teslim ile birlikte`);
  return { tamam: true };
}
