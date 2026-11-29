"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { DENEME_SECENEKLERI, KILIT_SURESI_SECENEKLERI, kayitliTurnstile, SAKLAMA_SECENEKLERI } from "@/lib/ayarlar";
import { isProduction } from "@/lib/env";
import { personelGerekli } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import { islemKaydet } from "@/lib/gecmis";
import { TURNSTILE_ALANI, turnstileDogrula } from "@/lib/turnstile";
import {
  ilkHata,
  ogretmenOlusturSchema,
  personelBilgiSchema,
  uuidSchema,
  yeniSifreSchema,
  type FormDurumu,
} from "@/lib/validations";
import * as hesaplar from "./hesaplar";

// Yalnızca sistem yöneticisi. Her değişiklik işlem geçmişine "Sistem" türüyle yazılır.

const bakimSchema = z.object({
  acik: z.boolean(),
  mesaj: z.preprocess((s) => (typeof s === "string" ? s.trim() : s), z.string().max(500, "Mesaj en fazla 500 karakter olabilir.")),
});

export async function bakimAyarlaAction(_: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const sistem = await personelGerekli("sistem");
  const v = bakimSchema.safeParse({ acik: fd.get("acik") === "on", mesaj: fd.get("mesaj") ?? "" });
  if (!v.success) return { hata: ilkHata(v.error) };
  await getDb().sistemAyariKaydet("bakim", v.data, sistem.ad_soyad);
  await islemKaydet(
    sistem,
    "sistem",
    v.data.acik ? "Bakım modunu açtı" : "Bakım modunu kapattı",
    "Site",
    v.data.mesaj ? `Mesaj: ${v.data.mesaj}` : null,
  );
  refresh();
  return {
    tamam: true,
    mesaj: v.data.acik
      ? "Bakım modu açıldı. En geç 15 saniye içinde siz hariç herkes bakım ekranını görür."
      : "Bakım modu kapatıldı. Site en geç 15 saniye içinde herkese açılır.",
  };
}

const ACIK_KAPALI = {
  ilk_giris: { acik: "Öğrenci ilk girişini açtı", kapali: "Öğrenci ilk girişini kapattı" },
  bildirimler: { acik: "Bildirimleri açtı", kapali: "Bildirimleri kapattı" },
} as const;

export async function anahtarAyarlaAction(anahtar: keyof typeof ACIK_KAPALI, acik: boolean): Promise<FormDurumu> {
  const sistem = await personelGerekli("sistem");
  if (!(anahtar in ACIK_KAPALI) || typeof acik !== "boolean") return { hata: "Geçersiz ayar." };
  await getDb().sistemAyariKaydet(anahtar, acik, sistem.ad_soyad);
  await islemKaydet(sistem, "sistem", ACIK_KAPALI[anahtar][acik ? "acik" : "kapali"], "Sistem ayarları");
  refresh();
  return { tamam: true, mesaj: "Kaydedildi." };
}

export async function saklamaAyarlaAction(gun: number): Promise<FormDurumu> {
  const sistem = await personelGerekli("sistem");
  if (!SAKLAMA_SECENEKLERI.includes(gun as (typeof SAKLAMA_SECENEKLERI)[number])) return { hata: "Geçersiz süre." };
  await getDb().sistemAyariKaydet("saklama_gun", gun, sistem.ad_soyad);
  await islemKaydet(sistem, "sistem", "Fotoğraf saklama süresini değiştirdi", `${gun} gün`);
  refresh();
  return { tamam: true, mesaj: "Kaydedildi." };
}

// --- İdare hesapları ---

function hesapSonucu(s: hesaplar.HesapSonucu, mesaj: string): FormDurumu {
  if (!s.tamam) return { hata: s.hata };
  refresh();
  return { tamam: true, mesaj };
}

export async function idareHesabiOlusturAction(_: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const sistem = await personelGerekli("sistem");
  const v = ogretmenOlusturSchema.safeParse({
    adSoyad: fd.get("adSoyad"),
    kullaniciAdi: fd.get("kullaniciAdi"),
    sifre: fd.get("sifre"),
    sifreTekrar: fd.get("sifreTekrar"),
  });
  if (!v.success) return { hata: ilkHata(v.error) };
  return hesapSonucu(await hesaplar.idareHesabiOlustur(sistem, v.data), `${v.data.adSoyad} için idare hesabı oluşturuldu.`);
}

export async function idareHesabiDuzenleAction(id: string, _: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const sistem = await personelGerekli("sistem");
  const hesapId = uuidSchema.safeParse(id);
  const v = personelBilgiSchema.safeParse({ adSoyad: fd.get("adSoyad"), kullaniciAdi: fd.get("kullaniciAdi") });
  if (!hesapId.success) return { hata: "İdare hesabı bulunamadı." };
  if (!v.success) return { hata: ilkHata(v.error) };
  return hesapSonucu(await hesaplar.idareHesabiDuzenle(sistem, hesapId.data, v.data), "Hesap bilgileri güncellendi.");
}

export async function idareSifreBelirleAction(id: string, _: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const sistem = await personelGerekli("sistem");
  const hesapId = uuidSchema.safeParse(id);
  const v = yeniSifreSchema.safeParse({ sifre: fd.get("sifre"), sifreTekrar: fd.get("sifreTekrar") });
  if (!hesapId.success) return { hata: "İdare hesabı bulunamadı." };
  if (!v.success) return { hata: ilkHata(v.error) };
  return hesapSonucu(
    await hesaplar.idareSifreBelirle(sistem, hesapId.data, v.data.sifre),
    "Yeni şifre kaydedildi. Hesabın açık oturumları kapatıldı.",
  );
}

export async function idareHesabiSilAction(id: string): Promise<FormDurumu> {
  const sistem = await personelGerekli("sistem");
  const hesapId = uuidSchema.safeParse(id);
  if (!hesapId.success) return { hata: "İdare hesabı bulunamadı." };
  return hesapSonucu(await hesaplar.idareHesabiSil(sistem, hesapId.data), "İdare hesabı silindi.");
}

// --- Giriş güvenliği: deneme sınırı ve Turnstile ---

export async function girisSiniriAyarlaAction(deneme: number, sureDk: number): Promise<FormDurumu> {
  const sistem = await personelGerekli("sistem");
  if (
    !DENEME_SECENEKLERI.includes(deneme as (typeof DENEME_SECENEKLERI)[number]) ||
    !KILIT_SURESI_SECENEKLERI.includes(sureDk as (typeof KILIT_SURESI_SECENEKLERI)[number])
  ) {
    return { hata: "Geçersiz değer." };
  }
  await getDb().sistemAyariKaydet("giris", { deneme, sureDk }, sistem.ad_soyad);
  await islemKaydet(sistem, "sistem", "Giriş deneme sınırını değiştirdi", `${deneme} deneme, ${sureDk} dakika kilit`);
  refresh();
  return { tamam: true, mesaj: "Kaydedildi." };
}

export async function turnstileAcikAyarlaAction(acik: boolean): Promise<FormDurumu> {
  const sistem = await personelGerekli("sistem");
  if (typeof acik !== "boolean") return { hata: "Geçersiz ayar." };
  const turnstile = await kayitliTurnstile();
  if (acik && (!turnstile.siteKey || !turnstile.secretKey)) {
    return { hata: "Önce anahtarları girip doğrulayın." };
  }
  await getDb().sistemAyariKaydet("turnstile", { ...turnstile, acik }, sistem.ad_soyad);
  await islemKaydet(sistem, "sistem", acik ? "Giriş doğrulamasını (Turnstile) açtı" : "Giriş doğrulamasını (Turnstile) kapattı", "Giriş sayfaları");
  refresh();
  return { tamam: true, mesaj: "Kaydedildi." };
}

const anahtarSema = z.string().trim().max(200).regex(/^[0-9A-Za-z_-]*$/, "Anahtar yalnızca harf, rakam, tire ve alt çizgi içerebilir.");

/**
 * Yeni Turnstile anahtarlarını kaydeder. Panelde yeni site anahtarıyla açılan kutunun belirteci, yeni gizli anahtarla
 * Cloudflare'e doğrulatılır; yalnızca doğrulama geçerse kaydedilir (yanlış anahtar girişleri kilitleyemesin diye).
 * Gizli anahtar boş bırakılırsa mevcut gizli anahtar korunur.
 */
export async function turnstileAnahtarKaydetAction(_: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const sistem = await personelGerekli("sistem");
  const site = anahtarSema.safeParse(fd.get("siteKey") ?? "");
  const gizli = anahtarSema.safeParse(fd.get("secretKey") ?? "");
  if (!site.success) return { hata: ilkHata(site.error) };
  if (!gizli.success) return { hata: ilkHata(gizli.error) };
  if (!site.data) return { hata: "Site anahtarını girin." };
  // Yerel geliştirme canlı veritabanına bağlı olabilir; test anahtarları canlı anahtarların üzerine yazılmasın.
  if (!isProduction) return { hata: "Geliştirme ortamında anahtarlar kaydedilemez; canlı sitedeki panelden kaydedin." };

  const turnstile = await kayitliTurnstile();
  const secretKey = gizli.data || turnstile.secretKey;
  if (!secretKey) return { hata: "Gizli anahtarı girin." };

  const sonuc = await turnstileDogrula(secretKey, fd.get(TURNSTILE_ALANI));
  if (sonuc.durum === "dogrulanamadi") return { hata: `Anahtarlar kaydedilmedi: ${sonuc.neden}` };
  if (sonuc.durum === "kaldi") {
    return { hata: "Doğrulama başarısız. Site anahtarı ile gizli anahtarın aynı Turnstile widget'ına ait olduğunu kontrol edin." };
  }

  await getDb().sistemAyariKaydet("turnstile", { acik: turnstile.acik, siteKey: site.data, secretKey }, sistem.ad_soyad);
  await islemKaydet(sistem, "sistem", "Giriş doğrulaması (Turnstile) anahtarlarını değiştirdi", "Giriş sayfaları", `Site anahtarı ...${site.data.slice(-4)}`);
  refresh();
  return { tamam: true, mesaj: "Anahtarlar doğrulandı ve kaydedildi." };
}
