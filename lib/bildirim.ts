import "server-only";
import { after } from "next/server";
import { sendNotification, setVapidDetails } from "web-push";
import { sistemAyarlari } from "@/lib/ayarlar";
import { getDb } from "@/lib/db";
import { vapid } from "@/lib/env";

export interface BildirimMesaji {
  baslik: string;
  govde: string;
  /** Bildirime dokununca açılacak sayfa (site içi yol). */
  url: string;
  /** Aynı etiketli yeni bildirim cihazdaki eskisinin yerine geçer (ör. aynı ödevin bekleyen teslimleri). */
  tag?: string;
}

const ESZAMANLI = 20;
/** Cihaz o sırada kapalıysa push servisi bildirimi en fazla bu kadar bekletir. */
const TTL_SN = 24 * 60 * 60;

let ayarlandi = false;

function hazirMi(): boolean {
  const v = vapid();
  if (!v) return false;
  if (!ayarlandi) {
    setVapidDetails(v.subject, v.publicKey, v.privateKey);
    ayarlandi = true;
  }
  return true;
}

/** Kullanıcıların tüm cihazlarına bildirim gönderir; geçersizleşmiş abonelikleri temizler. */
export async function bildirimGonder(
  kullaniciIdleri: string[],
  mesaj: BildirimMesaji,
): Promise<{ gonderilen: number; hatali: number }> {
  const sonuc = { gonderilen: 0, hatali: 0 };
  if (kullaniciIdleri.length === 0 || !hazirMi()) return sonuc;
  // Sistem panelinden bildirimler kapatıldıysa hiçbir şey gönderilmez.
  if (!(await sistemAyarlari()).bildirimlerAcik) return sonuc;
  const db = getDb();
  const abonelikler = await db.abonelikler([...new Set(kullaniciIdleri)]);
  const icerik = JSON.stringify(mesaj);
  const gecersiz: string[] = [];

  for (let i = 0; i < abonelikler.length; i += ESZAMANLI) {
    await Promise.all(
      abonelikler.slice(i, i + ESZAMANLI).map(async (a) => {
        try {
          await sendNotification({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, icerik, {
            TTL: TTL_SN,
            urgency: "normal",
          });
          sonuc.gonderilen += 1;
        } catch (e) {
          const kod = (e as { statusCode?: number }).statusCode;
          // 404/410: kullanıcı izni kaldırdı veya tarayıcı aboneliği yeniledi; bu adres bir daha çalışmaz.
          if (kod === 404 || kod === 410) gecersiz.push(a.endpoint);
          else {
            sonuc.hatali += 1;
            console.error("[bildirim] gönderilemedi", kod ?? e);
          }
        }
      }),
    );
  }
  if (gecersiz.length > 0) await db.gecersizAbonelikleriSil(gecersiz);
  return sonuc;
}

/**
 * Bildirimi yanıt kullanıcıya gittikten sonra hazırlayıp gönderir; işlemi yapan kişi beklemez.
 * Alıcı ve metin için gereken sorgular da yanıttan sonra çalışır. Hata asıl işlemi etkilemez.
 */
export function bildirimPlanla(hazirla: () => Promise<{ alicilar: string[]; mesaj: BildirimMesaji } | null>): void {
  if (!vapid()) return;
  after(async () => {
    try {
      const b = await hazirla();
      if (b) await bildirimGonder(b.alicilar, b.mesaj);
    } catch (e) {
      console.error("[bildirim] hazırlanamadı", e);
    }
  });
}
