import "server-only";
import { sistemAyarlari } from "@/lib/ayarlar";

/** Turnstile kutusunun forma eklediği gizli alanın adı. */
export const TURNSTILE_ALANI = "cf-turnstile-response";

const DOGRULAMA_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
/** Bunlar sunucu yapılandırma hatasıdır (gizli anahtar yanlış/eksik), kullanıcının suçu değildir. */
const YAPILANDIRMA_HATALARI = new Set(["missing-input-secret", "invalid-input-secret"]);

export type TurnstileSonucu =
  | { durum: "gecti" }
  | { durum: "kaldi" }
  /** Cloudflare'e ulaşılamadı veya gizli anahtar geçersiz: kullanıcıyı dışarıda bırakmamak için giriş engellenmez. */
  | { durum: "dogrulanamadi"; neden: string };

/** Belirteci Cloudflare'e doğrulatır. */
export async function turnstileDogrula(gizliAnahtar: string, belirtec: unknown): Promise<TurnstileSonucu> {
  if (typeof belirtec !== "string" || belirtec.length === 0 || belirtec.length > 2048) return { durum: "kaldi" };
  try {
    const yanit = await fetch(DOGRULAMA_URL, {
      method: "POST",
      body: new URLSearchParams({ secret: gizliAnahtar, response: belirtec }),
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    const veri = (await yanit.json()) as { success?: boolean; "error-codes"?: string[] };
    if (veri.success === true) return { durum: "gecti" };
    const kodlar = veri["error-codes"] ?? [];
    if (kodlar.some((k) => YAPILANDIRMA_HATALARI.has(k))) {
      console.error("[turnstile] gizli anahtar geçersiz", kodlar);
      return { durum: "dogrulanamadi", neden: "Gizli anahtar geçersiz." };
    }
    return { durum: "kaldi" };
  } catch (e) {
    console.error("[turnstile] Cloudflare'e ulaşılamadı", e);
    return { durum: "dogrulanamadi", neden: "Cloudflare'e ulaşılamadı." };
  }
}

/** Sayfaya gidecek, gizli anahtarı içermeyen ayar. */
export async function turnstileIstemciAyari(): Promise<{ acik: boolean; siteKey: string }> {
  const { turnstile } = await sistemAyarlari();
  const acik = turnstile.acik && Boolean(turnstile.siteKey) && Boolean(turnstile.secretKey);
  return { acik, siteKey: acik ? turnstile.siteKey : "" };
}

/**
 * Girişte Turnstile kontrolü: kapalıysa geçer; açıksa belirteç Cloudflare'e doğrulatılır. Belirteç hiç yoksa geçmez
 * (atlanamasın diye). Sunucu tarafı yapılandırma veya bağlantı sorununda giriş engellenmez.
 */
export async function girisDogrulamasiGectiMi(fd: FormData): Promise<boolean> {
  const { turnstile } = await sistemAyarlari();
  if (!turnstile.acik || !turnstile.siteKey || !turnstile.secretKey) return true;
  const sonuc = await turnstileDogrula(turnstile.secretKey, fd.get(TURNSTILE_ALANI));
  return sonuc.durum !== "kaldi";
}

export const DOGRULAMA_HATASI = "Güvenlik doğrulaması tamamlanmadı. Kutunun onaylanmasını bekleyip tekrar deneyin.";
