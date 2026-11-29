// Kullanım:
//   npm run import:ogrenciler -- ogrenciler.csv (sütunlar: okul_no,ad,soyad,sinif)
//   npm run import:atamalar  -- atamalar.csv (sütunlar: kullanici_adi,ders,sinif)
// Tekrar çalıştırılması güvenlidir: mevcut kayıtlar güncellenir, öğrenci şifrelerine dokunulmaz.

import { adlaGetirVeyaOlustur, csvOku, supabase, sutunlariDenetle } from "./ortak";

const OKUL_NO = /^[0-9A-Za-z-]{1,20}$/;
const PARTI = 500;

async function ogrencileriAktar(dosya: string) {
  const satirlar = csvOku(dosya);
  sutunlariDenetle(satirlar, ["okul_no", "ad", "soyad", "sinif"]);

  const hatalar: string[] = [];
  const gecerli = satirlar.filter((s, i) => {
    const sorun = !OKUL_NO.test(s.okul_no)
      ? "geçersiz okul_no"
      : !s.ad || !s.soyad
        ? "ad/soyad boş"
        : !s.sinif
          ? "sınıf boş"
          : null;
    if (sorun) hatalar.push(`Satır ${i + 2}: ${sorun}`);
    return !sorun;
  });

  const tekrar = gecerli.length - new Set(gecerli.map((s) => s.okul_no)).size;
  if (tekrar > 0) {
    console.error(`CSV içinde ${tekrar} tekrarlanan okul_no var. Düzeltip tekrar çalıştırın.`);
    process.exit(1);
  }

  const db = supabase();
  const siniflar = await adlaGetirVeyaOlustur(db, "siniflar", gecerli.map((s) => s.sinif));

  const mevcut = new Set<string>();
  for (let i = 0; i < gecerli.length; i += PARTI) {
    const nolar = gecerli.slice(i, i + PARTI).map((s) => s.okul_no);
    const { data, error } = await db.from("ogrenciler").select("okul_no").in("okul_no", nolar);
    if (error) throw new Error(error.message);
    for (const r of data ?? []) mevcut.add(r.okul_no);
  }

  for (let i = 0; i < gecerli.length; i += PARTI) {
    const kayitlar = gecerli.slice(i, i + PARTI).map((s) => ({
      okul_no: s.okul_no,
      ad: s.ad,
      soyad: s.soyad,
      sinif_id: siniflar.get(s.sinif),
    }));
    // sifre_hash gönderilmediği için güncellemede korunur.
    const { error } = await db.from("ogrenciler").upsert(kayitlar, { onConflict: "okul_no" });
    if (error) throw new Error(error.message);
  }

  const guncellenen = gecerli.filter((s) => mevcut.has(s.okul_no)).length;
  console.log(`Eklenen: ${gecerli.length - guncellenen}, güncellenen: ${guncellenen}, hatalı: ${hatalar.length}`);
  for (const h of hatalar) console.log(`  ${h}`);
}

async function atamalariAktar(dosya: string) {
  const satirlar = csvOku(dosya);
  sutunlariDenetle(satirlar, ["kullanici_adi", "ders", "sinif"]);

  const db = supabase();
  const { data: ogretmenler, error } = await db.from("ogretmenler").select("id, kullanici_adi");
  if (error) throw new Error(error.message);
  const ogretmenMap = new Map((ogretmenler ?? []).map((o) => [o.kullanici_adi, o.id]));

  const hatalar: string[] = [];
  const gecerli = satirlar.filter((s, i) => {
    const sorun = !ogretmenMap.has(s.kullanici_adi)
      ? `"${s.kullanici_adi}" adlı öğretmen yok (önce hesap:olustur)`
      : !s.ders || !s.sinif
        ? "ders/sınıf boş"
        : null;
    if (sorun) hatalar.push(`Satır ${i + 2}: ${sorun}`);
    return !sorun;
  });

  const dersler = await adlaGetirVeyaOlustur(db, "dersler", gecerli.map((s) => s.ders));
  const siniflar = await adlaGetirVeyaOlustur(db, "siniflar", gecerli.map((s) => s.sinif));
  const kayitlar = gecerli.map((s) => ({
    ogretmen_id: ogretmenMap.get(s.kullanici_adi),
    ders_id: dersler.get(s.ders),
    sinif_id: siniflar.get(s.sinif),
  }));
  if (kayitlar.length > 0) {
    const { error: e } = await db
      .from("ders_atamalari")
      .upsert(kayitlar, { onConflict: "ogretmen_id,ders_id,sinif_id", ignoreDuplicates: true });
    if (e) throw new Error(e.message);
  }
  console.log(`İşlenen atama: ${kayitlar.length}, hatalı: ${hatalar.length}`);
  for (const h of hatalar) console.log(`  ${h}`);
}

const [tur, dosya] = process.argv.slice(2);
if (!dosya || (tur !== "ogrenciler" && tur !== "atamalar")) {
  console.error("Kullanım: tsx scripts/import.ts <ogrenciler|atamalar> <dosya.csv>");
  process.exit(1);
}
(tur === "ogrenciler" ? ogrencileriAktar(dosya) : atamalariAktar(dosya)).catch((e) => {
  console.error("Hata:", e instanceof Error ? e.message : e);
  process.exit(1);
});
