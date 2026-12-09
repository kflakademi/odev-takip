import "server-only";
import { ogrenciGirisHashi, type OturumPersonel } from "@/lib/auth/guard";
import { oturumIzi, sifreDogrula, sifreHashle } from "@/lib/auth/hash";
import { sistemAyarlari } from "@/lib/ayarlar";
import { getDb } from "@/lib/db";
import { islemKaydet, ogrenciEtiketi } from "@/lib/gecmis";
import { hesapKilidiniKaldir } from "./sinirlama";
import type { Oturum } from "@/lib/auth/token";

/** "tanimsiz": öğrencinin ilk şifresi (TC son 4 hane) henüz girilmedi; "kapali": ilk giriş sistemden kapatıldı. */
export type OgrenciGirisAdimi = "bulunamadi" | "tanimsiz" | "kapali" | "sifre";

/** Sistem panelinden kapatılabilir: kapalıyken kendi şifresi olmayan öğrenci ilk şifresiyle giremez. */
export async function ilkGirisAcikMi(): Promise<boolean> {
  return (await sistemAyarlari()).ilkGirisAcik;
}

export async function ogrenciGirisAdimi(okulNo: string): Promise<OgrenciGirisAdimi> {
  const o = await getDb().ogrenciByOkulNo(okulNo);
  if (!o) return "bulunamadi";
  if (o.sifre_hash) return "sifre";
  if (!o.ilk_sifre_hash) return "tanimsiz";
  return (await ilkGirisAcikMi()) ? "sifre" : "kapali";
}

export type OgrenciGirisSonucu = { oturum: Oturum; sifreDegismeli: boolean } | null;

/**
 * Kendi şifresi olan öğrenci onunla, olmayan (ilk giriş veya sıfırlanmış) öğrenci "okulno.tcson4" ilk şifresiyle
 * girer. İlk şifreyle giren öğrenci sifreDegismeli ile döner ve panellere geçmeden kendi şifresini belirler.
 */
export async function ogrenciGiris(okulNo: string, sifre: string): Promise<OgrenciGirisSonucu> {
  const o = await getDb().ogrenciByOkulNo(okulNo);
  const hash = o ? ogrenciGirisHashi(o) : null;
  const ok = await sifreDogrula(sifre, hash);
  if (!o || !hash || !ok) return null;
  const sifreDegismeli = o.sifre_hash === null;
  if (sifreDegismeli && !(await ilkGirisAcikMi())) return null;
  return { oturum: { sub: o.id, rol: "ogrenci", sv: oturumIzi(hash, o.oturum_surumu) }, sifreDegismeli };
}

export type IlkSifreSonucu = { tamam: true; oturum: Oturum } | { tamam: false; hata: string };

/**
 * İlk şifreyle giren öğrenci kendi şifresini belirler. Yeni şifre ilk şifreyle aynı olamaz. Yazım yalnızca şifre
 * hâlâ boşsa yapılır (aynı anda iki cihazdan belirlemeye karşı); oturum yeni şifreyle yeniden açılır.
 */
export async function ogrenciIlkSifreBelirle(ogrenciId: string, yeni: string): Promise<IlkSifreSonucu> {
  const db = getDb();
  const o = await db.ogrenci(ogrenciId);
  if (!o || o.sifre_hash) return { tamam: false, hata: "Şifren zaten belirlenmiş." };
  if (!(await ilkGirisAcikMi()))
    return { tamam: false, hata: "İlk giriş şu anda kapalı. Öğretmenine veya okul idaresine başvur." };
  if (await sifreDogrula(yeni, o.ilk_sifre_hash))
    return { tamam: false, hata: "Yeni şifren ilk şifrenden (okul no ve TC son 4 hane) farklı olmalı." };
  const hash = await sifreHashle(yeni);
  if (!(await db.ogrenciSifreBelirle(o.id, hash))) return { tamam: false, hata: "Şifren zaten belirlenmiş." };
  const sinif = await db.sinif(o.sinif_id);
  await islemKaydet(o, "sifre", "İlk girişte kendi şifresini belirledi", ogrenciEtiketi(o, sinif?.ad));
  return { tamam: true, oturum: { sub: o.id, rol: "ogrenci", sv: oturumIzi(hash, o.oturum_surumu) } };
}

export async function personelBilgisi(id: string) {
  return getDb().ogretmen(id);
}

export async function personelGiris(kullaniciAdi: string, sifre: string): Promise<Oturum | null> {
  const p = await getDb().ogretmenByKullaniciAdi(kullaniciAdi);
  const ok = await sifreDogrula(sifre, p?.sifre_hash ?? null);
  if (!p || !ok) return null;
  return { sub: p.id, rol: p.rol, sv: oturumIzi(p.sifre_hash, p.oturum_surumu) };
}

/**
 * Öğrenci şifresini sıfırlar: öğrenci yine "okulno.tcson4" ilk şifresiyle girip kendi şifresini belirler. Oturum
 * sürümü de artar; böylece daha önce ilk şifreyle açılmış eski oturumlar sıfırlamadan sonra yeniden geçerli olmaz.
 * İdare herkesi, öğretmen yalnızca ders verdiği sınıflardaki öğrencileri sıfırlayabilir.
 */
export async function ogrenciSifreSifirla(personel: OturumPersonel, ogrenciId: string): Promise<boolean> {
  const db = getDb();
  const ogrenci = await db.ogrenci(ogrenciId);
  if (!ogrenci) return false;
  if (personel.rol === "ogretmen") {
    const atamalar = await db.ogretmenAtamalari(personel.id);
    if (!atamalar.some((a) => a.sinif_id === ogrenci.sinif_id)) return false;
  }
  await db.ogrenciSifreSifirla(ogrenci.id);
  await db.oturumSurumuArtir("ogrenciler", ogrenci.id);
  await hesapKilidiniKaldir(`ogrenci:${ogrenci.okul_no}`);
  const sinif = await db.sinif(ogrenci.sinif_id);
  await islemKaydet(personel, "sifre", "Öğrenci şifresini sıfırladı", ogrenciEtiketi(ogrenci, sinif?.ad));
  return true;
}

/**
 * Öğrenci kendi şifresini değiştirir. Mevcut şifre doğru değilse null döner. Şifre sürümü değiştiği
 * için diğer cihazlardaki oturumlar kapanır; dönen oturum bu cihazda yeniden açılır.
 */
export async function ogrenciSifreDegistir(ogrenciId: string, mevcut: string, yeni: string): Promise<Oturum | null> {
  const db = getDb();
  const o = await db.ogrenci(ogrenciId);
  if (!o?.sifre_hash || !(await sifreDogrula(mevcut, o.sifre_hash))) return null;
  const hash = await sifreHashle(yeni);
  await db.ogrenciSifreGuncelle(o.id, hash);
  const sinif = await db.sinif(o.sinif_id);
  await islemKaydet(o, "sifre", "Kendi şifresini değiştirdi", ogrenciEtiketi(o, sinif?.ad));
  return { sub: o.id, rol: "ogrenci", sv: oturumIzi(hash, o.oturum_surumu) };
}

/**
 * Hesabın diğer cihazlardaki bütün oturumlarını kapatır: oturum sürümü artar, eski oturum izleri geçersiz olur.
 * Bu cihazın oturumu, dönen yeni oturumla yeniden açılır.
 */
export async function digerOturumlariKapat(rol: "ogrenci" | "personel", id: string): Promise<Oturum | null> {
  const db = getDb();
  if (rol === "ogrenci") {
    const surum = await db.oturumSurumuArtir("ogrenciler", id);
    const o = await db.ogrenci(id);
    if (!o?.sifre_hash) return null;
    await islemKaydet(
      o,
      "sifre",
      "Diğer cihazlardaki oturumlarını kapattı",
      ogrenciEtiketi(o, (await db.sinif(o.sinif_id))?.ad),
    );
    return { sub: o.id, rol: "ogrenci", sv: oturumIzi(o.sifre_hash, surum) };
  }
  const surum = await db.oturumSurumuArtir("ogretmenler", id);
  const p = await db.ogretmen(id);
  if (!p) return null;
  await islemKaydet(p, "sifre", "Diğer cihazlardaki oturumlarını kapattı", `${p.ad_soyad} (${p.kullanici_adi})`);
  return { sub: p.id, rol: p.rol, sv: oturumIzi(p.sifre_hash, surum) };
}

/**
 * İlk şifre: idare/sistemin verdiği geçici şifreyle giren personel kendi şifresini belirler. Yeni şifre verilenle
 * aynı olamaz. Zorunluluk kalkar ve oturum yeni şifreyle yeniden açılır.
 */
export async function personelIlkSifreBelirle(personelId: string, yeni: string): Promise<IlkSifreSonucu> {
  const db = getDb();
  const p = await db.ogretmen(personelId);
  if (!p || !p.sifre_degismeli) return { tamam: false, hata: "Şifreniz zaten belirlenmiş." };
  if (await sifreDogrula(yeni, p.sifre_hash))
    return { tamam: false, hata: "Yeni şifre size verilen şifreden farklı olmalı." };
  const hash = await sifreHashle(yeni);
  await db.ogretmenSifreGuncelle(p.id, hash, false);
  await islemKaydet(p, "sifre", "İlk girişte kendi şifresini belirledi", `${p.ad_soyad} (${p.kullanici_adi})`);
  return { tamam: true, oturum: { sub: p.id, rol: p.rol, sv: oturumIzi(hash, p.oturum_surumu) } };
}

export type BilgiDegisimSonucu = "tamam" | "sifre-hatali" | "kullanici-adi-alinmis";

/** Personel kendi ad soyad ve kullanıcı adını değiştirir; mevcut şifre doğru değilse hiçbir şey yazılmaz. */
/** Personelin mevcut şifresini doğrular (önemli işlemlerde onay için). */
export async function personelSifreDogrula(personelId: string, sifre: string): Promise<boolean> {
  const p = await getDb().ogretmen(personelId);
  return !!p && (await sifreDogrula(sifre, p.sifre_hash));
}

export async function personelBilgiDegistir(
  personelId: string,
  mevcutSifre: string,
  yeni: { ad_soyad: string; kullanici_adi: string },
): Promise<BilgiDegisimSonucu> {
  const db = getDb();
  const p = await db.ogretmen(personelId);
  if (!p || !(await sifreDogrula(mevcutSifre, p.sifre_hash))) return "sifre-hatali";
  return (await db.personelGuncelle(p.id, yeni)) ? "tamam" : "kullanici-adi-alinmis";
}

export interface OgrenciProfili {
  ad: string;
  soyad: string;
  okulNo: string;
  sinifAdi: string;
}

export async function ogrenciProfili(ogrenci: {
  ad: string;
  soyad: string;
  okul_no: string;
  sinif_id: string;
}): Promise<OgrenciProfili> {
  const sinif = await getDb().sinif(ogrenci.sinif_id);
  return { ad: ogrenci.ad, soyad: ogrenci.soyad, okulNo: ogrenci.okul_no, sinifAdi: sinif?.ad ?? "-" };
}

/** Öğretmen veya idare kendi şifresini değiştirir; ayrıntılar ogrenciSifreDegistir ile aynıdır. */
export async function personelSifreDegistir(personelId: string, mevcut: string, yeni: string): Promise<Oturum | null> {
  const db = getDb();
  const p = await db.ogretmen(personelId);
  if (!p || !(await sifreDogrula(mevcut, p.sifre_hash))) return null;
  const hash = await sifreHashle(yeni);
  // Kişi kendi şifresini belirledi: ilk şifre zorunluluğu kalkar.
  await db.ogretmenSifreGuncelle(p.id, hash, false);
  await islemKaydet(p, "sifre", "Kendi şifresini değiştirdi", `${p.ad_soyad} (${p.kullanici_adi})`);
  return { sub: p.id, rol: p.rol, sv: oturumIzi(hash, p.oturum_surumu) };
}
