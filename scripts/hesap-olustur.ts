// Öğretmen veya idare hesabı oluşturur ya da mevcut hesabın şifresini değiştirir.
// Şifre komut satırından gizli olarak alınır; hiçbir dosyaya yazılmaz.
// Kullanım: npm run hesap:olustur

import { sifreHashle } from "../lib/auth/hash";
import { sifreKuralHatasi } from "../lib/validations";
import { sor, supabase } from "./ortak";

async function main() {
  const db = supabase();

  const kullaniciAdi = (await sor("Kullanıcı adı: ")).toLowerCase();
  if (!/^[a-z0-9._-]{3,64}$/.test(kullaniciAdi)) {
    throw new Error("Kullanıcı adı 3-64 karakter olmalı (harf, rakam, nokta, tire, alt çizgi).");
  }

  const { data: mevcut, error } = await db
    .from("ogretmenler")
    .select("id, ad_soyad, rol")
    .eq("kullanici_adi", kullaniciAdi)
    .maybeSingle();
  if (error) throw new Error(error.message);

  if (mevcut) {
    const cevap = await sor(`"${kullaniciAdi}" zaten var (${mevcut.ad_soyad}, ${mevcut.rol}). Şifresi değiştirilsin mi? (e/h): `);
    if (cevap.toLowerCase() !== "e") return console.log("İptal edildi.");
  }

  const adSoyad = mevcut ? mevcut.ad_soyad : await sor("Ad soyad: ");
  const rol = mevcut ? mevcut.rol : (await sor("Rol (ogretmen/idare) [ogretmen]: ")) || "ogretmen";
  if (!adSoyad) throw new Error("Ad soyad boş olamaz.");
  if (rol !== "ogretmen" && rol !== "idare") throw new Error("Rol 'ogretmen' veya 'idare' olmalı.");

  const sifre = await sor("Şifre (en az 8 karakter, büyük harf, küçük harf ve rakam): ", true);
  const hata = sifreKuralHatasi(sifre) ?? (sifre.length > 72 ? "Şifre en fazla 72 karakter olabilir." : null);
  if (hata) throw new Error(hata);
  if ((await sor("Şifre (tekrar): ", true)) !== sifre) throw new Error("Şifreler eşleşmiyor.");

  const sifre_hash = await sifreHashle(sifre);
  const { error: e } = mevcut
    ? await db.from("ogretmenler").update({ sifre_hash }).eq("id", mevcut.id)
    : await db.from("ogretmenler").insert({ kullanici_adi: kullaniciAdi, ad_soyad: adSoyad, rol, sifre_hash });
  if (e) throw new Error(e.message);
  console.log(mevcut ? "Şifre güncellendi." : `Hesap oluşturuldu: ${kullaniciAdi} (${rol}).`);
}

main().catch((e) => {
  console.error("Hata:", e instanceof Error ? e.message : e);
  process.exit(1);
});
