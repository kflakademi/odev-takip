// Sunucu ortam değişkenleri. Proxy tarafından da kullanıldığı için 'server-only' içermez;
// gizli değerler NEXT_PUBLIC_ önekli olmadığından tarayıcı paketine girmez.

const isProd = process.env.NODE_ENV === "production";

const DEV_SESSION_SECRET = "yalnizca-gelistirme-icin-kullanilan-oturum-anahtari";
let warned = false;

export function sessionSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (secret) {
    if (secret.length < 32) throw new Error("SESSION_SECRET en az 32 karakter olmalı.");
    return new TextEncoder().encode(secret);
  }
  if (isProd) throw new Error("SESSION_SECRET tanımlı değil.");
  if (!warned) {
    console.warn("[uyari] SESSION_SECRET tanımlı değil, geliştirme anahtarı kullanılıyor.");
    warned = true;
  }
  return new TextEncoder().encode(DEV_SESSION_SECRET);
}

export function cronSecret(): string | null {
  return process.env.CRON_SECRET || null;
}

export function retentionDays(): number {
  const value = Number(process.env.RETENTION_DAYS ?? 14);
  return Number.isFinite(value) && value >= 1 ? Math.floor(value) : 14;
}

/**
 * Web Push (VAPID) anahtarları. Tanımlı değilse bildirim özelliği kapalı kalır, uygulama çalışmaya devam eder.
 * Özel anahtar yalnızca sunucuda okunur; açık anahtar tarayıcıya NEXT_PUBLIC_ önekiyle gider.
 */
export function vapid(): { publicKey: string; privateKey: string; subject: string } | null {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return null;
  return { publicKey, privateKey, subject };
}

/** Resend ile e-posta gönderimi. Anahtar tanımlı değilse null döner (geliştirmede e-posta konsola yazılır). */
export function epostaAyari(): { apiKey: string; gonderen: string } | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  return { apiKey, gonderen: process.env.EPOSTA_GONDEREN || "KFL Ödev Takip <info@kflakademi.com>" };
}

export const isProduction = isProd;
