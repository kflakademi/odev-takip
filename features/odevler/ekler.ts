import "server-only";
import type { OturumPersonel } from "@/lib/auth/guard";
import { ogretmenOdeveErisir } from "@/lib/auth/yetki";
import { getDb } from "@/lib/db";
import type { OdevEki } from "@/lib/db/types";
import { islemKaydet, odevEtiketi } from "@/lib/gecmis";
import { EN_FAZLA_EK, MAKS_EK_BAYT, ekYoluOlustur, getStorage, jpegMi, pdfMi } from "@/lib/storage";

export interface YeniEk {
  ad: string;
  veri: Uint8Array;
}

/** Dosya adını görünür hâle getirir: yol ayıracı ve denetim karakterleri atılır, uzunluk sınırlanır. */
function temizAd(ad: string, tur: OdevEki["tur"]): string {
  const temiz = ad
    .replace(/[\u0000-\u001f\u007f/\\]/g, "")
    .trim()
    .slice(0, 120);
  return temiz || (tur === "pdf" ? "Belge.pdf" : "Fotoğraf.jpg");
}

/** Eklerin türünü içerikten belirler; geçersizse hata mesajı döner. */
export function ekleriDogrula(
  ekler: YeniEk[],
  mevcutSayi = 0,
): { tamam: true; ekler: (YeniEk & { tur: OdevEki["tur"] })[] } | { tamam: false; hata: string } {
  if (mevcutSayi + ekler.length > EN_FAZLA_EK) {
    return { tamam: false, hata: `Bir ödeve en fazla ${EN_FAZLA_EK} dosya eklenebilir.` };
  }
  const toplam = ekler.reduce((t, e) => t + e.veri.byteLength, 0);
  if (ekler.some((e) => e.veri.byteLength === 0) || toplam > MAKS_EK_BAYT) {
    return { tamam: false, hata: "Dosyalar çok büyük. Eklerin toplamı en fazla 4 MB olabilir." };
  }
  const turlu = [];
  for (const e of ekler) {
    const tur = pdfMi(e.veri) ? "pdf" : jpegMi(e.veri) ? "foto" : null;
    if (!tur) return { tamam: false, hata: "Yalnızca fotoğraf veya PDF eklenebilir." };
    turlu.push({ ...e, tur, ad: temizAd(e.ad, tur) } as const);
  }
  return { tamam: true, ekler: turlu };
}

/** Ekleri ödevin klasörüne yükler; biri yüklenemezse yüklenenler geri alınır. */
export async function ekleriYukle(odevId: string, ekler: (YeniEk & { tur: OdevEki["tur"] })[]): Promise<OdevEki[]> {
  const storage = getStorage();
  const yeni: OdevEki[] = ekler.map((e) => ({
    yol: ekYoluOlustur(odevId, e.tur),
    ad: e.ad,
    tur: e.tur,
    bayt: e.veri.byteLength,
  }));
  try {
    await Promise.all(
      yeni.map((k, i) => storage.yukle(k.yol, ekler[i].veri, k.tur === "pdf" ? "application/pdf" : "image/jpeg")),
    );
  } catch (e) {
    await storage.sil(yeni.map((k) => k.yol)).catch(() => undefined);
    throw e;
  }
  return yeni;
}

export type EkSonucu = { tamam: true } | { tamam: false; hata: string };

/** Var olan ödeve ek ekler (yalnızca ödevi veren ve atamada olan öğretmen). */
export async function odeveEkEkle(ogretmen: OturumPersonel, odevId: string, dosyalar: YeniEk[]): Promise<EkSonucu> {
  const db = getDb();
  const odev = await db.odev(odevId);
  if (!odev || !(await ogretmenOdeveErisir(ogretmen.id, odev)))
    return { tamam: false, hata: "Bu ödev üzerinde işlem yetkiniz yok." };
  const v = ekleriDogrula(dosyalar, odev.ekler.length);
  if (!v.tamam) return v;
  const yeni = await ekleriYukle(odev.id, v.ekler);
  try {
    await db.odevEkleriGuncelle(odev.id, [...odev.ekler, ...yeni]);
  } catch (e) {
    await getStorage()
      .sil(yeni.map((k) => k.yol))
      .catch(() => undefined);
    throw e;
  }
  await islemKaydet(ogretmen, "odev", "Ödeve dosya ekledi", await odevEtiketi(odev), yeni.map((k) => k.ad).join(", "));
  return { tamam: true };
}

/** Ödevden bir eki kaldırır; kayıt önce güncellenir, dosya ardından depodan silinir. */
export async function odevEkiSil(ogretmen: OturumPersonel, odevId: string, yol: string): Promise<EkSonucu> {
  const db = getDb();
  const odev = await db.odev(odevId);
  if (!odev || !(await ogretmenOdeveErisir(ogretmen.id, odev)))
    return { tamam: false, hata: "Bu ödev üzerinde işlem yetkiniz yok." };
  const ek = odev.ekler.find((k) => k.yol === yol);
  if (!ek) return { tamam: false, hata: "Dosya bulunamadı. Sayfayı yenileyin." };
  await db.odevEkleriGuncelle(
    odev.id,
    odev.ekler.filter((k) => k.yol !== yol),
  );
  await getStorage()
    .sil([yol])
    .catch((e) => console.error("[odev] kaldırılan ek depodan silinemedi", e));
  await islemKaydet(ogretmen, "odev", "Ödevden dosya kaldırdı", await odevEtiketi(odev), ek.ad);
  return { tamam: true };
}

/** Ekin tarayıcıda açılan adresi: erişim her istekte yeniden denetlenir, depo adresi süreli üretilir. */
export function ekAdresi(odevId: string, ek: OdevEki): string {
  return `/api/ek/${odevId}/${ek.yol.split("/").pop()}`;
}
