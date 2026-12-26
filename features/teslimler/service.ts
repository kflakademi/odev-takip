import "server-only";
import type { OturumOgrenci, OturumPersonel } from "@/lib/auth/guard";
import { atamadaMi, ogrenciOdeveErisir, ogretmenAtamaKumesi, ogretmenOdeveErisir } from "@/lib/auth/yetki";
import { getDb } from "@/lib/db";
import type { Ogrenci, Teslim, TeslimDurumu } from "@/lib/db/types";
import { bildirimPlanla } from "@/lib/bildirim";
import { sistemAyarlari } from "@/lib/ayarlar";
import { islemKaydet, odevEtiketi, ogrenciEtiketi } from "@/lib/gecmis";
import { EN_FAZLA_FOTO, fotoYoluOlustur, getStorage, jpegMi, MAKS_FOTO_BAYT } from "@/lib/storage";
import { uzatmalariUygula } from "@/lib/odev-durumu";
import { suresiGectiMi } from "@/lib/tarih";
import { KARAR_BILDIRIM_GECIKMESI_MS } from "./sabitler";

const ONAYLI_HATASI = "Bu ödev onaylandı, yeni fotoğraf gönderilemez.";
export type YuklemeSonucu = { tamam: true; gec: boolean } | { tamam: false; hata: string };

/**
 * Teslimin sayfalarını (1-5 fotoğraf) gönderir; yeniden gönderim tüm sayfaları birlikte değiştirir.
 * Son tarihi geçmiş ödeve ve onaylanmış teslime yeni fotoğraf gönderilemez.
 * Sıra: yeni dosyalar yüklenir, teslim kaydı güncellenir, en son eski dosyalar silinir.
 * Böylece hiçbir adımda kayıt var olmayan bir dosyayı göstermez.
 */
export async function fotoYukle(ogrenci: OturumOgrenci, odevId: string, veriler: Uint8Array[]): Promise<YuklemeSonucu> {
  if (veriler.length === 0) return { tamam: false, hata: "Önce bir fotoğraf seçin." };
  if (veriler.length > EN_FAZLA_FOTO) {
    return { tamam: false, hata: `En fazla ${EN_FAZLA_FOTO} sayfa gönderebilirsin.` };
  }
  if (veriler.some((v) => v.byteLength === 0 || v.byteLength > MAKS_FOTO_BAYT)) {
    return { tamam: false, hata: "Fotoğraf boyutu çok büyük. Lütfen tekrar deneyin." };
  }
  if (!veriler.every(jpegMi)) return { tamam: false, hata: "Yalnızca fotoğraf (JPEG) yüklenebilir." };

  const db = getDb();
  const storage = getStorage();
  const odev = await db.odev(odevId);
  if (!odev || !(await ogrenciOdeveErisir(ogrenci, odev))) return { tamam: false, hata: "Ödev bulunamadı." };
  // Öğrenciye özel süre uzatması varsa o tarih geçerlidir.
  const [gecerli] = uzatmalariUygula([odev], await db.ogrenciUzatmalari(ogrenci.id));
  // Süre geçtiyse yalnızca öğretmen geç teslimi açtıysa alınır; teslim "geç" işaretlenir.
  const gec = suresiGectiMi(gecerli.son_tarih);
  if (gec && !odev.gec_teslim) {
    return { tamam: false, hata: "Bu ödevin son tarihi geçti, artık teslim alınmıyor." };
  }
  // Öğretmenin bu ödev için belirlediği sınır.
  if (veriler.length > odev.maks_foto) {
    return { tamam: false, hata: `Bu ödev için en fazla ${odev.maks_foto} fotoğraf gönderebilirsin.` };
  }

  const onceki = await db.ogrenciTeslimi(odev.id, ogrenci.id);
  if (onceki?.durum === "onaylandi") return { tamam: false, hata: ONAYLI_HATASI };

  const yollar = veriler.map(() => fotoYoluOlustur(ogrenci.id, odev.id));
  const geriAl = () => storage.sil(yollar).catch(() => undefined);
  let kaydedilen: Teslim | null;
  try {
    // Biri bile yüklenemezse hepsi geri alınır; yarım teslim kaydedilmez.
    await Promise.all(yollar.map((yol, i) => storage.yukle(yol, veriler[i])));
    kaydedilen = await db.teslimFotoKaydet(odev.id, ogrenci.id, yollar, gec);
  } catch (e) {
    await geriAl();
    throw e;
  }
  if (!kaydedilen) {
    // Yükleme sürerken öğretmen onayladı: yeni dosyalar geri alınır, onaylı teslim olduğu gibi kalır.
    await geriAl();
    return { tamam: false, hata: ONAYLI_HATASI };
  }
  await islemKaydet(
    ogrenci,
    "teslim",
    onceki ? "Ödevi yeniden gönderdi" : "Ödev gönderdi",
    await odevEtiketi(odev),
    `${yollar.length} sayfa${gec ? " · Geç teslim" : ""}`,
  );
  bildirimPlanla(async () => {
    const [ders, sinif, bekleyen] = await Promise.all([
      db.ders(odev.ders_id),
      db.sinif(odev.sinif_id),
      db.bekleyenTeslimler([odev.id]),
    ]);
    return {
      alicilar: [odev.ogretmen_id],
      mesaj: {
        baslik: `${ders?.ad ?? "Ödev"} · ${sinif?.ad ?? ""}: ${gec ? "geç teslim" : "yeni teslim"}`,
        govde: `${ogrenci.ad} ${ogrenci.soyad} "${odev.baslik}" ödevini gönderdi. ${bekleyen.length} teslim onay bekliyor.`,
        url: `/ogretmen/odevler/${odev.id}/incele`,
        tag: `bekleyen-${odev.id}`,
      },
    };
  });
  const eskiler = (onceki?.foto_yollari ?? []).filter((y) => !yollar.includes(y));
  if (eskiler.length > 0) {
    await storage.sil(eskiler).catch((e) => console.error("[teslim] eski fotoğraflar silinemedi", e));
  }
  return { tamam: true, gec };
}

export interface TeslimSatiri {
  ogrenci: Pick<Ogrenci, "id" | "okul_no" | "ad" | "soyad">;
  teslim:
    (Pick<Teslim, "id" | "durum" | "not" | "puan" | "gec" | "created_at" | "karar_at"> & { fotoSayisi: number }) | null;
}

/** Ödevin verildiği sınıftaki tüm öğrenciler ve teslim durumları. */
export async function odevTeslimSatirlari(odevId: string, sinifId: string): Promise<TeslimSatiri[]> {
  const db = getDb();
  const [ogrenciler, teslimler] = await Promise.all([db.sinifOgrencileri(sinifId), db.odevTeslimleri(odevId)]);
  const teslimMap = new Map(teslimler.map((t) => [t.ogrenci_id, t]));
  return ogrenciler.map((o) => {
    const t = teslimMap.get(o.id);
    return {
      ogrenci: { id: o.id, okul_no: o.okul_no, ad: o.ad, soyad: o.soyad },
      teslim: t
        ? {
            id: t.id,
            durum: t.durum,
            not: t.not,
            puan: t.puan,
            gec: t.gec,
            created_at: t.created_at,
            karar_at: t.karar_at,
            fotoSayisi: t.foto_yollari.length,
          }
        : null,
    };
  });
}

/** Teslimi geçmişte tanınır biçimde yazar: "Ad Soyad (okul no, sınıf) · Ödev başlığı (ders, sınıf)". */
async function teslimEtiketi(teslim: Pick<Teslim, "odev_id" | "ogrenci_id">): Promise<string> {
  const db = getDb();
  const [ogrenci, odev] = await Promise.all([db.ogrenci(teslim.ogrenci_id), db.odev(teslim.odev_id)]);
  const sinif = ogrenci ? await db.sinif(ogrenci.sinif_id) : null;
  return `${ogrenci ? ogrenciEtiketi(ogrenci, sinif?.ad) : "-"} · ${odev ? await odevEtiketi(odev) : "-"}`;
}

/** Öğretmen teslimin ödevine erişemiyorsa (ödevi o vermediyse veya ataması kalktıysa) null döner. */
async function ogretmeninTeslimi(ogretmen: OturumPersonel, teslimId: string): Promise<Teslim | null> {
  const db = getDb();
  const teslim = await db.teslim(teslimId);
  if (!teslim) return null;
  const odev = await db.odev(teslim.odev_id);
  return odev && (await ogretmenOdeveErisir(ogretmen.id, odev)) ? teslim : null;
}

/** Teslimin sayfa fotoğraflarının kısa süreli imzalı adresleri; yetki yoksa null, fotoğraf silindiyse boş dizi. */
export async function teslimFotoUrlleri(ogretmen: OturumPersonel, teslimId: string): Promise<string[] | null> {
  const teslim = await ogretmeninTeslimi(ogretmen, teslimId);
  if (!teslim) return null;
  const storage = getStorage();
  return Promise.all(teslim.foto_yollari.map((y) => storage.imzaliUrl(y)));
}

export async function kararVer(
  ogretmen: OturumPersonel,
  teslimId: string,
  durum: Exclude<TeslimDurumu, "bekliyor">,
  not: string | null,
  puan: number | null = null,
): Promise<boolean> {
  const teslim = await ogretmeninTeslimi(ogretmen, teslimId);
  if (!teslim) return false;
  const db = getDb();
  const verilenPuan = durum === "onaylandi" ? puan : null;
  await db.teslimKarar(teslim.id, durum, not || null, verilenPuan);
  await islemKaydet(
    ogretmen,
    "teslim",
    durum === "onaylandi" ? "Teslimi onayladı" : "Düzeltme istedi",
    await teslimEtiketi(teslim),
    durum === "duzeltilmeli" && not ? `Not: ${not}` : verilenPuan !== null ? `Puan: ${verilenPuan}` : null,
  );
  bildirimPlanla(async () => {
    await new Promise((r) => setTimeout(r, KARAR_BILDIRIM_GECIKMESI_MS));
    // Bu arada geri alındıysa, karar değiştiyse veya öğrenci yeniden gönderdiyse bildirim gitmez.
    const guncel = await db.teslim(teslim.id);
    if (guncel?.durum !== durum || (guncel.not ?? "") !== (not ?? "")) return null;
    const odev = await db.odev(teslim.odev_id);
    if (!odev) return null;
    const ders = await db.ders(odev.ders_id);
    const dersAdi = ders?.ad ?? "Ödev";
    return {
      alicilar: [teslim.ogrenci_id],
      mesaj:
        durum === "onaylandi"
          ? {
              baslik: "Ödevin onaylandı",
              govde: `${dersAdi}: ${odev.baslik}${guncel.puan !== null ? ` · Puan: ${guncel.puan}` : ""}`,
              url: `/ogrenci/odevler/${odev.id}`,
              tag: `teslim-${teslim.id}`,
            }
          : {
              baslik: "Ödevinde düzeltme istendi",
              govde: `${dersAdi}: ${odev.baslik}. Öğretmen notu: ${guncel.not ?? ""}`,
              url: `/ogrenci/odevler/${odev.id}`,
              tag: `teslim-${teslim.id}`,
            },
    };
  });
  return true;
}

export type GeriAlmaSonucu = "tamam" | "yetkisiz" | "degisti";

/** Kaydırmalı incelemede son kararı geri alır; teslim yeniden onay bekleyenlere döner. */
export async function kararGeriAl(
  ogretmen: OturumPersonel,
  teslimId: string,
  durum: Exclude<TeslimDurumu, "bekliyor">,
): Promise<GeriAlmaSonucu> {
  const teslim = await ogretmeninTeslimi(ogretmen, teslimId);
  if (!teslim) return "yetkisiz";
  if (!(await getDb().teslimKararGeriAl(teslim.id, durum))) return "degisti";
  await islemKaydet(
    ogretmen,
    "teslim",
    durum === "onaylandi" ? "Onayı geri aldı" : "Düzeltme isteğini geri aldı",
    await teslimEtiketi(teslim),
  );
  return "tamam";
}

export interface IncelemeKarti {
  teslimId: string;
  ogrenciAdi: string;
  okulNo: string;
  gonderim: string;
  fotoSayisi: number;
  gec: boolean;
  /** Tüm ödevlerin birlikte incelendiği kuyrukta: "Ödev başlığı · sınıf · ders". */
  odevEtiketi?: string;
}

/** Ödevdeki onay bekleyen teslimler, en eski gönderim önce (kaydırmalı inceleme kuyruğu). */
export async function incelemeKuyrugu(odevId: string, sinifId: string): Promise<IncelemeKarti[]> {
  const satirlar = await odevTeslimSatirlari(odevId, sinifId);
  return satirlar
    .flatMap(({ ogrenci, teslim }) =>
      teslim?.durum === "bekliyor"
        ? [
            {
              teslimId: teslim.id,
              ogrenciAdi: `${ogrenci.ad} ${ogrenci.soyad}`,
              okulNo: ogrenci.okul_no,
              gonderim: teslim.created_at,
              fotoSayisi: teslim.fotoSayisi,
              gec: teslim.gec,
            },
          ]
        : [],
    )
    .sort((a, b) => a.gonderim.localeCompare(b.gonderim));
}

const PARTI = 100;

/**
 * Karar tarihinden RETENTION_DAYS gün geçmiş fotoğrafları siler; teslim kaydı ve not kalır.
 * Tekrar çalıştırılması güvenlidir: her turda kalanları alır.
 */
export async function suresiDolanFotolariTemizle(): Promise<{ silinen: number; hatali: number }> {
  const db = getDb();
  const storage = getStorage();
  // Saklama süresi sistem panelinden ayarlanır.
  const { saklamaGun } = await sistemAyarlari();
  const once = new Date(Date.now() - saklamaGun * 24 * 60 * 60 * 1000);
  let silinen = 0;
  let hatali = 0;
  const denenen = new Set<string>();

  for (;;) {
    const parti = (await db.suresiDolanFotolar(once, PARTI + denenen.size)).filter((k) => !denenen.has(k.id));
    if (parti.length === 0) break;
    for (const k of parti) denenen.add(k.id);
    try {
      await storage.sil(parti.flatMap((k) => k.foto_yollari));
      for (const k of parti) await db.fotolariTemizle(k.id, k.foto_yollari);
      silinen += parti.length;
    } catch (e) {
      console.error("[temizlik] parti silinemedi", e);
      hatali += parti.length;
    }
  }
  return { silinen, hatali };
}

export interface BekleyenTeslim {
  teslimId: string;
  odevId: string;
  odevBaslik: string;
  sinifAdi: string;
  dersAdi: string;
  ogrenciAdi: string;
  okulNo: string;
  gonderim: string;
  fotoSayisi: number;
  gec: boolean;
}

/** Öğretmenin tüm ödevlerindeki bekleyen teslimler tek kuyrukta (en eski gönderim önce). */
export async function tumIncelemeKuyrugu(ogretmen: OturumPersonel): Promise<IncelemeKarti[]> {
  const bekleyenler = await ogretmenBekleyenTeslimleri(ogretmen);
  return bekleyenler
    .map((t) => ({
      teslimId: t.teslimId,
      ogrenciAdi: t.ogrenciAdi,
      okulNo: t.okulNo,
      gonderim: t.gonderim,
      fotoSayisi: t.fotoSayisi,
      gec: t.gec,
      odevEtiketi: `${t.odevBaslik} · ${t.sinifAdi} · ${t.dersAdi}`,
    }))
    .sort((a, b) => a.gonderim.localeCompare(b.gonderim));
}

/**
 * Öğretmenin ataması süren tüm ödevlerindeki onay bekleyen teslimler, en eski gönderim önce.
 * Ödev sayfasıyla tutarlı olsun diye yalnızca hâlâ ödevin sınıfında olan öğrencilerin teslimleri listelenir.
 */
export async function ogretmenBekleyenTeslimleri(ogretmen: OturumPersonel): Promise<BekleyenTeslim[]> {
  const db = getDb();
  const [odevler, kume, ogrenciler, siniflar, dersler] = await Promise.all([
    db.ogretmenOdevleri(ogretmen.id),
    ogretmenAtamaKumesi(ogretmen.id),
    db.ogrenciler(),
    db.siniflar(),
    db.dersler(),
  ]);
  const aktif = new Map(odevler.filter((o) => atamadaMi(kume, o)).map((o) => [o.id, o]));
  if (aktif.size === 0) return [];
  const teslimler = await db.bekleyenTeslimler([...aktif.keys()]);
  const ogrenciMap = new Map(ogrenciler.map((o) => [o.id, o]));
  const sinifAdi = new Map(siniflar.map((s) => [s.id, s.ad]));
  const dersAdi = new Map(dersler.map((d) => [d.id, d.ad]));

  return teslimler.flatMap((t) => {
    const odev = aktif.get(t.odev_id);
    const ogrenci = ogrenciMap.get(t.ogrenci_id);
    if (!odev || !ogrenci || ogrenci.sinif_id !== odev.sinif_id) return [];
    return [
      {
        teslimId: t.id,
        odevId: odev.id,
        odevBaslik: odev.baslik,
        sinifAdi: sinifAdi.get(odev.sinif_id) ?? "-",
        dersAdi: dersAdi.get(odev.ders_id) ?? "-",
        ogrenciAdi: `${ogrenci.ad} ${ogrenci.soyad}`,
        okulNo: ogrenci.okul_no,
        gonderim: t.created_at,
        fotoSayisi: t.foto_yollari.length,
        gec: t.gec,
      },
    ];
  });
}
