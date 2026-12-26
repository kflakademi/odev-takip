import "server-only";
import { epostaAyari, isProduction } from "@/lib/env";

export interface Eposta {
  kime: string;
  konu: string;
  /** Düz metin gövde; HTML sürümü bundan üretilir. */
  metin: string;
}

const kacis = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function html(metin: string): string {
  const paragraflar = metin
    .split("\n\n")
    .map((p) => `<p style="margin:0 0 16px">${kacis(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  return `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;line-height:1.5;color:#1d1d1f;max-width:480px">${paragraflar}</div>`;
}

/**
 * Resend üzerinden e-posta gönderir; gönderildiyse true döner. Anahtar tanımlı değilse geliştirmede e-postayı
 * sunucu konsoluna yazar (canlıda gönderilemedi sayılır). Hata sunucu günlüğüne yazılır, ayrıntısı kullanıcıya gitmez.
 */
export async function epostaGonder(e: Eposta): Promise<boolean> {
  const ayar = epostaAyari();
  if (!ayar) {
    if (isProduction) {
      console.error("[eposta] RESEND_API_KEY tanımlı değil, e-posta gönderilemedi.");
      return false;
    }
    console.info(`[eposta] (geliştirme, gönderilmedi) Kime: ${e.kime} | Konu: ${e.konu}\n${e.metin}`);
    return true;
  }
  try {
    const yanit = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${ayar.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: ayar.gonderen, to: [e.kime], subject: e.konu, text: e.metin, html: html(e.metin) }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!yanit.ok) {
      console.error("[eposta] gönderilemedi", yanit.status, await yanit.text().catch(() => ""));
      return false;
    }
    return true;
  } catch (hata) {
    console.error("[eposta] gönderilemedi", hata);
    return false;
  }
}
