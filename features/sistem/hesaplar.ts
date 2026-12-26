import "server-only";
import type { OturumPersonel } from "@/lib/auth/guard";
import { sifreHashle } from "@/lib/auth/hash";
import { getDb } from "@/lib/db";
import type { Ogretmen } from "@/lib/db/types";
import { islemKaydet } from "@/lib/gecmis";

// Sistem yöneticisinin idare hesaplarını yönetmesi. Yetki (rol: sistem) action katmanında doğrulanır;
// burada yalnızca "idare" rolündeki hesaplara dokunulur (öğretmen ve sistem hesapları etkilenmez).

export type HesapSonucu = { tamam: true } | { tamam: false; hata: string };

export type IdareHesabi = Pick<Ogretmen, "id" | "ad_soyad" | "kullanici_adi" | "sifre_degismeli">;

const etiket = (h: Pick<Ogretmen, "ad_soyad" | "kullanici_adi">) => `${h.ad_soyad} (${h.kullanici_adi})`;

async function idareHesabi(id: string): Promise<Ogretmen | null> {
  const h = await getDb().ogretmen(id);
  return h?.rol === "idare" ? h : null;
}

export async function idareHesaplari(): Promise<IdareHesabi[]> {
  return (await getDb().ogretmenler())
    .filter((o) => o.rol === "idare")
    .map(({ id, ad_soyad, kullanici_adi, sifre_degismeli }) => ({ id, ad_soyad, kullanici_adi, sifre_degismeli }))
    .sort((a, b) => a.ad_soyad.localeCompare(b.ad_soyad, "tr"));
}

export async function idareHesabiOlustur(
  yapan: OturumPersonel,
  girdi: { adSoyad: string; kullaniciAdi: string; sifre: string },
): Promise<HesapSonucu> {
  const hesap = await getDb().ogretmenOlustur({
    kullanici_adi: girdi.kullaniciAdi,
    ad_soyad: girdi.adSoyad,
    sifre_hash: await sifreHashle(girdi.sifre),
    rol: "idare",
    sifre_degismeli: true,
  });
  if (!hesap) return { tamam: false, hata: `"${girdi.kullaniciAdi}" kullanıcı adı zaten kullanılıyor.` };
  await islemKaydet(yapan, "sistem", "İdare hesabı oluşturdu", etiket(hesap));
  return { tamam: true };
}

export async function idareHesabiDuzenle(
  yapan: OturumPersonel,
  id: string,
  girdi: { adSoyad: string; kullaniciAdi: string },
): Promise<HesapSonucu> {
  const hesap = await idareHesabi(id);
  if (!hesap) return { tamam: false, hata: "İdare hesabı bulunamadı." };
  const yeni = { ad_soyad: girdi.adSoyad, kullanici_adi: girdi.kullaniciAdi };
  if (!(await getDb().personelGuncelle(id, yeni))) {
    return { tamam: false, hata: `"${girdi.kullaniciAdi}" kullanıcı adı zaten kullanılıyor.` };
  }
  const degisenler = [
    hesap.ad_soyad !== yeni.ad_soyad && `Eski adı: ${hesap.ad_soyad}`,
    hesap.kullanici_adi !== yeni.kullanici_adi && `Eski kullanıcı adı: ${hesap.kullanici_adi}`,
  ].filter(Boolean);
  if (degisenler.length > 0) {
    await islemKaydet(yapan, "sistem", "İdare hesabını düzenledi", etiket(yeni), degisenler.join(" · "));
  }
  return { tamam: true };
}

/** Yeni şifre verir; eski şifre geçersiz olur ve hesabın açık oturumları kapanır. */
export async function idareSifreBelirle(yapan: OturumPersonel, id: string, sifre: string): Promise<HesapSonucu> {
  const hesap = await idareHesabi(id);
  if (!hesap) return { tamam: false, hata: "İdare hesabı bulunamadı." };
  await getDb().ogretmenSifreGuncelle(hesap.id, await sifreHashle(sifre), true);
  await getDb().hesapDenemeleriniSil(`personel:${hesap.kullanici_adi}`);
  await islemKaydet(yapan, "sifre", "İdare hesabına yeni şifre verdi", etiket(hesap));
  return { tamam: true };
}

/** İdare hesabını siler; hesabın açık oturumları da geçersiz olur. İşlem geçmişindeki kayıtları korunur. */
export async function idareHesabiSil(yapan: OturumPersonel, id: string): Promise<HesapSonucu> {
  const hesap = await idareHesabi(id);
  if (!hesap) return { tamam: false, hata: "İdare hesabı bulunamadı." };
  if (!(await getDb().personelSil(hesap.id, "idare"))) return { tamam: false, hata: "İdare hesabı silinemedi." };
  await islemKaydet(yapan, "sistem", "İdare hesabını sildi", etiket(hesap));
  return { tamam: true };
}
