import "server-only";
import type { OturumPersonel } from "@/lib/auth/guard";
import { ilkSifreHashle, sifreHashle } from "@/lib/auth/hash";
import { getDb } from "@/lib/db";
import { islemKaydet, ogrenciEtiketi } from "@/lib/gecmis";
import { getStorage } from "@/lib/storage";
import type { Ders, Sinif } from "@/lib/db/types";
import { hesapDurumu, type HesapDurumu } from "@/features/siniflar/service";

// İdare yönetimi: sınıf, öğretmen ve ders ataması. Yetki (rol: idare) action katmanında doğrulanır.
// Başarılı her değişiklik, yapan kişiyle birlikte işlem geçmişine yazılır.

export type IslemSonucu = { tamam: true } | { tamam: false; hata: string };

export async function sinifOlustur(yapan: OturumPersonel, ad: string): Promise<IslemSonucu> {
  const sinif = await getDb().sinifOlustur(ad);
  if (!sinif) return { tamam: false, hata: `"${ad}" adlı sınıf zaten var.` };
  await islemKaydet(yapan, "sinif", "Sınıf oluşturdu", sinif.ad);
  return { tamam: true };
}

export async function ogretmenOlustur(
  yapan: OturumPersonel,
  girdi: { adSoyad: string; kullaniciAdi: string; sifre: string },
): Promise<IslemSonucu> {
  const ogretmen = await getDb().ogretmenOlustur({
    kullanici_adi: girdi.kullaniciAdi,
    ad_soyad: girdi.adSoyad,
    sifre_hash: await sifreHashle(girdi.sifre),
    rol: "ogretmen",
    // İdarenin verdiği ilk şifre: öğretmen ilk girişte kendi şifresini belirler.
    sifre_degismeli: true,
  });
  if (!ogretmen) return { tamam: false, hata: `"${girdi.kullaniciAdi}" kullanıcı adı zaten kullanılıyor.` };
  await islemKaydet(yapan, "ogretmen", "Öğretmen hesabı oluşturdu", `${ogretmen.ad_soyad} (${ogretmen.kullanici_adi})`);
  return { tamam: true };
}

/** Ders adı yoksa ders oluşturulur. Yalnızca "öğretmen" rolündeki hesaplara atama yapılır. */
export async function atamaEkle(
  yapan: OturumPersonel,
  girdi: { ogretmenId: string; sinifId: string; dersAdi: string },
): Promise<IslemSonucu> {
  const db = getDb();
  const [ogretmen, sinif] = await Promise.all([db.ogretmen(girdi.ogretmenId), db.sinif(girdi.sinifId)]);
  if (!ogretmen || ogretmen.rol !== "ogretmen") return { tamam: false, hata: "Öğretmen bulunamadı." };
  if (!sinif) return { tamam: false, hata: "Sınıf bulunamadı." };
  const ders = await db.dersBulVeyaOlustur(girdi.dersAdi);
  const eklendi = await db.atamaEkle(ogretmen.id, ders.id, sinif.id);
  if (!eklendi) return { tamam: false, hata: "Bu atama zaten var." };
  await islemKaydet(yapan, "atama", "Ders ataması ekledi", `${ogretmen.ad_soyad}: ${ders.ad}, ${sinif.ad}`);
  return { tamam: true };
}

export async function atamaSil(yapan: OturumPersonel, id: string): Promise<IslemSonucu> {
  const db = getDb();
  const atama = (await db.atamalar()).find((a) => a.id === id);
  if (!atama) return { tamam: false, hata: "Atama bulunamadı." };
  const [ogretmen, ders, sinif] = await Promise.all([
    db.ogretmen(atama.ogretmen_id),
    db.ders(atama.ders_id),
    db.sinif(atama.sinif_id),
  ]);
  await db.atamaSil(id);
  await islemKaydet(
    yapan,
    "atama",
    "Ders atamasını kaldırdı",
    `${ogretmen?.ad_soyad ?? "-"}: ${ders?.ad ?? "-"}, ${sinif?.ad ?? "-"}`,
  );
  return { tamam: true };
}

export interface AtamaSatiri {
  id: string;
  sinifId: string;
  ogretmenAdi: string;
  dersAdi: string;
  sinifAdi: string;
}

export interface YonetimVerisi {
  siniflar: (Sinif & { ogrenciSayisi: number })[];
  ogretmenler: {
    id: string;
    ad_soyad: string;
    kullanici_adi: string;
    /** İlk şifreyle henüz giriş yapıp kendi şifresini belirlemedi. */
    sifreDegismeli: boolean;
    odevSayisi: number;
    teslimSayisi: number;
    atamaSayisi: number;
  }[];
  dersler: Ders[];
  atamalar: AtamaSatiri[];
}

export async function yonetimVerisi(): Promise<YonetimVerisi> {
  const db = getDb();
  const [siniflar, ogretmenler, dersler, atamalar, ogrenciler, odevler, ozetler] = await Promise.all([
    db.siniflar(),
    db.ogretmenler(),
    db.dersler(),
    db.atamalar(),
    db.ogrenciler(),
    db.odevler(),
    db.teslimOzetleri(),
  ]);
  const teslimSayisi = new Map(ozetler.map((o) => [o.odev_id, o.teslim]));
  const mevcut = new Map<string, number>();
  for (const o of ogrenciler) mevcut.set(o.sinif_id, (mevcut.get(o.sinif_id) ?? 0) + 1);
  const ogretmenAdi = new Map(ogretmenler.map((o) => [o.id, o.ad_soyad]));
  const dersAdi = new Map(dersler.map((d) => [d.id, d.ad]));
  const sinifAdi = new Map(siniflar.map((s) => [s.id, s.ad]));
  const tr = (a: string, b: string) => a.localeCompare(b, "tr", { numeric: true });

  return {
    siniflar: siniflar.map((s) => ({ ...s, ogrenciSayisi: mevcut.get(s.id) ?? 0 })).sort((a, b) => tr(a.ad, b.ad)),
    ogretmenler: ogretmenler
      .filter((o) => o.rol === "ogretmen")
      .map(({ id, ad_soyad, kullanici_adi, sifre_degismeli }) => {
        const kendi = odevler.filter((d) => d.ogretmen_id === id);
        return {
          id,
          ad_soyad,
          kullanici_adi,
          sifreDegismeli: sifre_degismeli,
          odevSayisi: kendi.length,
          teslimSayisi: kendi.reduce((t, d) => t + (teslimSayisi.get(d.id) ?? 0), 0),
          atamaSayisi: atamalar.filter((a) => a.ogretmen_id === id).length,
        };
      })
      .sort((a, b) => tr(a.ad_soyad, b.ad_soyad)),
    dersler,
    atamalar: atamalar
      .map((a) => ({
        id: a.id,
        sinifId: a.sinif_id,
        ogretmenAdi: ogretmenAdi.get(a.ogretmen_id) ?? "-",
        dersAdi: dersAdi.get(a.ders_id) ?? "-",
        sinifAdi: sinifAdi.get(a.sinif_id) ?? "-",
      }))
      .sort((a, b) => tr(a.ogretmenAdi, b.ogretmenAdi) || tr(a.sinifAdi, b.sinifAdi) || tr(a.dersAdi, b.dersAdi)),
  };
}

export async function sinifAdiniDegistir(yapan: OturumPersonel, id: string, ad: string): Promise<IslemSonucu> {
  const db = getDb();
  const sinif = await db.sinif(id);
  if (!sinif) return { tamam: false, hata: "Sınıf bulunamadı." };
  if (!(await db.sinifAdiniDegistir(id, ad))) return { tamam: false, hata: `"${ad}" adlı sınıf zaten var.` };
  if (sinif.ad !== ad) await islemKaydet(yapan, "sinif", "Sınıf adını değiştirdi", ad, `Eski adı: ${sinif.ad}`);
  return { tamam: true };
}

/** Öğrencisi veya ödevi olan sınıf silinmez; önce öğrenciler taşınmalı veya silinmelidir. */
export async function sinifSil(yapan: OturumPersonel, id: string): Promise<IslemSonucu> {
  const db = getDb();
  const sinif = await db.sinif(id);
  if (!sinif) return { tamam: false, hata: "Sınıf bulunamadı." };
  if (!(await db.sinifSil(id))) {
    return { tamam: false, hata: "Sınıfta öğrenci veya ödev olduğu için silinemez. Önce öğrencileri taşıyın veya silin." };
  }
  await islemKaydet(yapan, "sinif", "Sınıfı sildi", sinif.ad);
  return { tamam: true };
}

export async function ogrenciEkle(
  yapan: OturumPersonel,
  girdi: { okulNo: string; ad: string; soyad: string; sinifId: string; tcSon4: string },
): Promise<IslemSonucu> {
  const db = getDb();
  const sinif = await db.sinif(girdi.sinifId);
  if (!sinif) return { tamam: false, hata: "Sınıf bulunamadı." };
  const ogrenci = await db.ogrenciOlustur({
    okul_no: girdi.okulNo,
    ad: girdi.ad,
    soyad: girdi.soyad,
    sinif_id: girdi.sinifId,
    ilk_sifre_hash: await ilkSifreHashle(girdi.okulNo, girdi.tcSon4),
  });
  if (!ogrenci) return { tamam: false, hata: `${girdi.okulNo} okul numarası zaten kayıtlı.` };
  await islemKaydet(yapan, "ogrenci", "Öğrenci ekledi", ogrenciEtiketi(ogrenci, sinif.ad));
  return { tamam: true };
}

export async function ogrenciGuncelle(
  yapan: OturumPersonel,
  id: string,
  girdi: { ad: string; soyad: string; sinifId: string; tcSon4?: string },
): Promise<IslemSonucu> {
  const db = getDb();
  const [ogrenci, sinif] = await Promise.all([db.ogrenci(id), db.sinif(girdi.sinifId)]);
  if (!ogrenci) return { tamam: false, hata: "Öğrenci bulunamadı." };
  if (!sinif) return { tamam: false, hata: "Sınıf bulunamadı." };
  // TC son 4 hane yalnızca girildiyse ilk şifre yenilenir; öğrencinin kendi şifresine dokunulmaz.
  await db.ogrenciGuncelle(id, {
    ad: girdi.ad,
    soyad: girdi.soyad,
    sinif_id: sinif.id,
    ...(girdi.tcSon4 && { ilk_sifre_hash: await ilkSifreHashle(ogrenci.okul_no, girdi.tcSon4) }),
  });

  const degisenler: string[] = [];
  if (girdi.tcSon4) degisenler.push("İlk şifresi (TC son 4 hane) güncellendi");
  if (ogrenci.ad !== girdi.ad || ogrenci.soyad !== girdi.soyad) degisenler.push(`Eski adı: ${ogrenci.ad} ${ogrenci.soyad}`);
  const tasindi = ogrenci.sinif_id !== sinif.id;
  if (tasindi) {
    const eski = await db.sinif(ogrenci.sinif_id);
    degisenler.push(`Önceki sınıfı: ${eski?.ad ?? "-"}`);
  }
  if (degisenler.length > 0) {
    await islemKaydet(
      yapan,
      "ogrenci",
      tasindi ? "Öğrenciyi başka sınıfa taşıdı" : "Öğrenci bilgilerini düzenledi",
      ogrenciEtiketi({ ...ogrenci, ad: girdi.ad, soyad: girdi.soyad }, sinif.ad),
      degisenler.join(" · "),
    );
  }
  return { tamam: true };
}

/**
 * Öğrenciyi teslim kayıtlarıyla birlikte siler; ardından fotoğrafları depodan kaldırır.
 * Kayıt önce silinir: depo silme başarısız olsa bile hiçbir kayıt olmayan dosyayı göstermez.
 */
export async function ogrenciSil(yapan: OturumPersonel, id: string): Promise<IslemSonucu> {
  const db = getDb();
  const ogrenci = await db.ogrenci(id);
  if (!ogrenci) return { tamam: false, hata: "Öğrenci bulunamadı." };
  const sinif = await db.sinif(ogrenci.sinif_id);
  const yollar = (await db.ogrenciTeslimleri(id)).flatMap((t) => t.foto_yollari);
  await db.ogrenciSil(id);
  await getStorage()
    .sil(yollar)
    .catch((e) => console.error("[yonetim] silinen öğrencinin fotoğrafları kaldırılamadı", e));
  await islemKaydet(yapan, "ogrenci", "Öğrenciyi sildi", ogrenciEtiketi(ogrenci, sinif?.ad));
  return { tamam: true };
}

export interface SinifDetayi {
  sinif: Sinif;
  ogrenciler: ({ id: string; okul_no: string; ad: string; soyad: string } & HesapDurumu)[];
  tumSiniflar: Sinif[];
  atamalar: AtamaSatiri[];
  odevSayisi: number;
}

export async function sinifDetayi(id: string): Promise<SinifDetayi | null> {
  const db = getDb();
  const [sinif, ogrenciler, tumSiniflar, atamalar, odevler, ogretmenler, dersler] = await Promise.all([
    db.sinif(id),
    db.sinifOgrencileri(id),
    db.siniflar(),
    db.sinifAtamalari(id),
    db.sinifOdevleri(id),
    db.ogretmenler(),
    db.dersler(),
  ]);
  if (!sinif) return null;
  const ogretmenAdi = new Map(ogretmenler.map((o) => [o.id, o.ad_soyad]));
  const dersAdi = new Map(dersler.map((d) => [d.id, d.ad]));
  return {
    sinif,
    ogrenciler: ogrenciler.map((o) => ({ id: o.id, okul_no: o.okul_no, ad: o.ad, soyad: o.soyad, ...hesapDurumu(o) })),
    tumSiniflar: tumSiniflar.sort((a, b) => a.ad.localeCompare(b.ad, "tr", { numeric: true })),
    atamalar: atamalar.map((a) => ({
      id: a.id,
      sinifId: a.sinif_id,
      ogretmenAdi: ogretmenAdi.get(a.ogretmen_id) ?? "-",
      dersAdi: dersAdi.get(a.ders_id) ?? "-",
      sinifAdi: sinif.ad,
    })),
    odevSayisi: odevler.length,
  };
}

/** Öğretmenin ad soyad ve kullanıcı adını düzenler (şifre değişmez). */
export async function ogretmenDuzenle(
  yapan: OturumPersonel,
  id: string,
  girdi: { adSoyad: string; kullaniciAdi: string },
): Promise<IslemSonucu> {
  const db = getDb();
  const ogretmen = await db.ogretmen(id);
  if (!ogretmen || ogretmen.rol !== "ogretmen") return { tamam: false, hata: "Öğretmen bulunamadı." };
  const yeni = { ad_soyad: girdi.adSoyad, kullanici_adi: girdi.kullaniciAdi };
  if (!(await db.personelGuncelle(id, yeni))) return { tamam: false, hata: `"${yeni.kullanici_adi}" kullanıcı adı zaten kullanılıyor.` };
  const degisenler = [
    ogretmen.ad_soyad !== yeni.ad_soyad && `Eski adı: ${ogretmen.ad_soyad}`,
    ogretmen.kullanici_adi !== yeni.kullanici_adi && `Eski kullanıcı adı: ${ogretmen.kullanici_adi}`,
  ].filter(Boolean);
  if (degisenler.length > 0) {
    await islemKaydet(yapan, "ogretmen", "Öğretmen bilgilerini düzenledi", `${yeni.ad_soyad} (${yeni.kullanici_adi})`, degisenler.join(" · "));
  }
  return { tamam: true };
}

/** İdare öğretmene yeni bir şifre verir; öğretmenin açık oturumları kapanır. */
export async function ogretmenSifreBelirle(yapan: OturumPersonel, id: string, sifre: string): Promise<IslemSonucu> {
  const db = getDb();
  const ogretmen = await db.ogretmen(id);
  if (!ogretmen || ogretmen.rol !== "ogretmen") return { tamam: false, hata: "Öğretmen bulunamadı." };
  await db.ogretmenSifreGuncelle(ogretmen.id, await sifreHashle(sifre), true);
  // Yeni şifre verilince hatalı denemelerden kalan kilit de kalkar.
  await db.hesapDenemeleriniSil(`personel:${ogretmen.kullanici_adi}`);
  await islemKaydet(yapan, "sifre", "Öğretmene yeni şifre verdi", `${ogretmen.ad_soyad} (${ogretmen.kullanici_adi})`);
  return { tamam: true };
}

/**
 * Öğretmeni, verdiği ödevleri ve bu ödevlere yapılan teslimleri veritabanında tek işlemde siler;
 * herhangi bir adım başarısız olursa hiçbir şey silinmez. Ardından teslim fotoğrafları depodan kaldırılır.
 */
export async function ogretmenSil(yapan: OturumPersonel, id: string): Promise<IslemSonucu> {
  const db = getDb();
  const ogretmen = await db.ogretmen(id);
  if (!ogretmen || ogretmen.rol !== "ogretmen") return { tamam: false, hata: "Öğretmen bulunamadı." };
  // Silinecek teslimlerin tüm sayfa fotoğrafları önceden toplanır; veritabanı fonksiyonunun döndürdüğü
  // yollar da eklenir (iki liste birleşir, aynı yol bir kez silinir).
  const odevler = await db.ogretmenOdevleri(id);
  const teslimler = (await Promise.all(odevler.map((o) => db.odevTeslimleri(o.id)))).flat();
  const donen = await db.ogretmenSil(id);
  if (donen === null) return { tamam: false, hata: "Öğretmen bulunamadı." };
  const ekler = odevler.flatMap((o) => o.ekler.map((k) => k.yol));
  const yollar = [...new Set([...teslimler.flatMap((t) => t.foto_yollari), ...ekler, ...donen])];
  await getStorage()
    .sil(yollar)
    .catch((e) => console.error("[yonetim] silinen öğretmenin teslim fotoğrafları kaldırılamadı", e));
  await islemKaydet(yapan, "ogretmen", "Öğretmeni sildi", `${ogretmen.ad_soyad} (${ogretmen.kullanici_adi})`);
  return { tamam: true };
}
