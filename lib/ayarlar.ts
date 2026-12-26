import "server-only";
import { cache } from "react";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { retentionDays } from "@/lib/env";

/**
 * Sistem panelinden değiştirilebilen ayarlar. Değerler veritabanında (sistem_ayarlari) tutulur;
 * okunamayan veya hiç kaydedilmemiş ayar için aşağıdaki varsayılan kullanılır, böylece site her durumda çalışır.
 */
export const SAKLAMA_SECENEKLERI = [7, 14, 30, 60, 90] as const;
/** Giriş deneme sınırı seçenekleri (panel). */
export const DENEME_SECENEKLERI = [3, 4, 5, 6, 7, 8, 10] as const;
export const KILIT_SURESI_SECENEKLERI = [5, 10, 15, 30, 60] as const;

const bakimSema = z.object({ acik: z.boolean(), mesaj: z.string().max(500) });
const gorevSema = z.object({ zaman: z.string(), ozet: z.string(), basarili: z.boolean() });
const girisSema = z.object({ deneme: z.number().int().min(1).max(50), sureDk: z.number().int().min(1).max(1440) });
const turnstileSema = z.object({ acik: z.boolean(), siteKey: z.string().max(200), secretKey: z.string().max(200) });

export type GorevKaydi = z.infer<typeof gorevSema>;

export interface SistemAyarlari {
  bakim: z.infer<typeof bakimSema>;
  /** Kapalıyken şifresi olmayan öğrenciler ilk girişte şifre belirleyemez (hesap ele geçirme riskine karşı). */
  ilkGirisAcik: boolean;
  /** Kapalıyken hiçbir bildirim gönderilmez. */
  bildirimlerAcik: boolean;
  /** Karar verilen teslim fotoğrafları kaç gün sonra silinir. */
  saklamaGun: number;
  /** Bir hesabın aynı cihazdan kaç hatalı denemeden sonra kaç dakika kilitleneceği. */
  giris: z.infer<typeof girisSema>;
  /**
   * Cloudflare Turnstile. Gizli anahtar yalnızca sunucuda kullanılır; sayfalara asla gönderilmez.
   * Geliştirmede .env.local'daki (Cloudflare test) anahtarlar önceliklidir ki yerel testler canlıyı etkilemesin.
   */
  turnstile: z.infer<typeof turnstileSema>;
  sonTemizlik: GorevKaydi | null;
  sonHatirlatma: GorevKaydi | null;
  /** Ayar anahtarı -> son değiştiren ve zamanı (panelde gösterilir). */
  degisiklik: Record<string, { guncelleyen: string | null; updated_at: string }>;
}

function oku<T>(sema: z.ZodType<T>, deger: unknown, varsayilan: T): T {
  const r = sema.safeParse(deger);
  return r.success ? r.data : varsayilan;
}

/** İstek başına bir kez okunur. Veritabanına ulaşılamazsa varsayılanlarla devam edilir. */
export const sistemAyarlari = cache(async (): Promise<SistemAyarlari> => {
  let ham: Awaited<ReturnType<ReturnType<typeof getDb>["sistemAyarlari"]>> = {};
  try {
    ham = await getDb().sistemAyarlari();
  } catch (e) {
    console.error("[ayarlar] okunamadı, varsayılanlar kullanılıyor", e);
  }
  const d = (k: string) => ham[k]?.deger;
  return {
    bakim: oku(bakimSema, d("bakim"), { acik: false, mesaj: "" }),
    ilkGirisAcik: oku(z.boolean(), d("ilk_giris"), true),
    bildirimlerAcik: oku(z.boolean(), d("bildirimler"), true),
    saklamaGun: oku(z.number().int().min(1).max(365), d("saklama_gun"), retentionDays()),
    giris: oku(girisSema, d("giris"), { deneme: 5, sureDk: 15 }),
    turnstile: turnstileAyari(oku(turnstileSema, d("turnstile"), { acik: false, siteKey: "", secretKey: "" })),
    sonTemizlik: oku(gorevSema.nullable(), d("son_temizlik"), null),
    sonHatirlatma: oku(gorevSema.nullable(), d("son_hatirlatma"), null),
    degisiklik: Object.fromEntries(
      Object.entries(ham).map(([k, v]) => [k, { guncelleyen: v.guncelleyen, updated_at: v.updated_at }]),
    ),
  };
});

/**
 * Veritabanında kayıtlı Turnstile ayarı (ortam değişkeni geçersiz kılmaları uygulanmadan). Ayar kaydederken bu
 * kullanılmalı; aksi halde geliştirmedeki test anahtarları canlı anahtarların üzerine yazılır.
 */
export async function kayitliTurnstile(): Promise<z.infer<typeof turnstileSema>> {
  const ham = await getDb().sistemAyarlari();
  return oku(turnstileSema, ham.turnstile?.deger, { acik: false, siteKey: "", secretKey: "" });
}

/** Ortam değişkenleri: geliştirmede test anahtarları, her ortamda acil kapatma anahtarı. */
function turnstileAyari(t: z.infer<typeof turnstileSema>): z.infer<typeof turnstileSema> {
  // Acil durum: yanlış anahtar yüzünden kimse giremiyorsa Vercel'de TURNSTILE_ACIL_KAPAT=1 yapılır.
  if (process.env.TURNSTILE_ACIL_KAPAT === "1") return { ...t, acik: false };
  const yerelSite = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const yerelGizli = process.env.TURNSTILE_SECRET_KEY;
  if (process.env.NODE_ENV !== "production" && yerelSite && yerelGizli) {
    return { acik: t.acik, siteKey: yerelSite, secretKey: yerelGizli };
  }
  return t;
}

/** Zamanlanmış görevlerin son çalışmasını kaydeder (sistem panelinde izlenir). Hata görevi bozmaz. */
export async function gorevKaydet(anahtar: "son_temizlik" | "son_hatirlatma", ozet: string, basarili: boolean): Promise<void> {
  try {
    await getDb().sistemAyariKaydet(anahtar, { zaman: new Date().toISOString(), ozet, basarili }, "Zamanlanmış görev");
  } catch (e) {
    console.error("[ayarlar] görev kaydı yazılamadı", anahtar, e);
  }
}
