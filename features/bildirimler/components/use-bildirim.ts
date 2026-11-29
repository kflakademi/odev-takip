"use client";

import { useEffect, useState } from "react";
import { abonelikKaydetAction, abonelikSilAction } from "../actions";

export type BildirimDurumu =
  | "yukleniyor"
  /** Sunucuda VAPID anahtarı tanımlı değil. */
  | "kapali-sistem"
  | "desteklenmiyor"
  /** iPhone/iPad: bildirim için site önce ana ekrana eklenmeli (iOS 16.4+). */
  | "ana-ekran-gerekli"
  | "reddedildi"
  | "kapali"
  | "acik";

const ACIK_ANAHTAR = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function iosMu(): boolean {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function anaEkrandaMi(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function anahtarBaytlari(base64: string): Uint8Array<ArrayBuffer> {
  const dolgu = "=".repeat((4 - (base64.length % 4)) % 4);
  const ham = atob((base64 + dolgu).replace(/-/g, "+").replace(/_/g, "/"));
  const baytlar = new Uint8Array(new ArrayBuffer(ham.length));
  for (let i = 0; i < ham.length; i++) baytlar[i] = ham.charCodeAt(i);
  return baytlar;
}

async function kayit(): Promise<ServiceWorkerRegistration | undefined> {
  return navigator.serviceWorker.getRegistration("/");
}

/**
 * Bu cihazın bildirim durumunu okur ve açıp kapatır. Bildirim zaten açıksa abonelik sunucuya yeniden
 * kaydedilir: aynı cihazda başka hesapla giriş yapıldığında bildirimler yeni hesaba gelir.
 */
export function useBildirim() {
  const [durum, setDurum] = useState<BildirimDurumu>("yukleniyor");
  const [mesgul, setMesgul] = useState(false);
  const [hata, setHata] = useState<string>();

  useEffect(() => {
    let iptal = false;
    (async (): Promise<BildirimDurumu> => {
      if (!ACIK_ANAHTAR) return "kapali-sistem";
      const destek = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (!destek) return iosMu() && !anaEkrandaMi() ? "ana-ekran-gerekli" : "desteklenmiyor";
      if (Notification.permission === "denied") return "reddedildi";
      const abonelik = await (await kayit())?.pushManager.getSubscription();
      if (!abonelik || Notification.permission !== "granted") return "kapali";
      await abonelikKaydetAction(abonelik.toJSON()).catch(() => undefined);
      return "acik";
    })()
      .catch(() => "desteklenmiyor" as const)
      .then((d) => {
        if (!iptal) setDurum(d);
      });
    return () => {
      iptal = true;
    };
  }, []);

  async function ac(): Promise<boolean> {
    if (!ACIK_ANAHTAR) return false;
    setMesgul(true);
    setHata(undefined);
    try {
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
      await navigator.serviceWorker.ready;
      const izin = await Notification.requestPermission();
      if (izin !== "granted") {
        setDurum(izin === "denied" ? "reddedildi" : "kapali");
        return false;
      }
      const abonelik =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: anahtarBaytlari(ACIK_ANAHTAR) }));
      const sonuc = await abonelikKaydetAction(abonelik.toJSON());
      if (sonuc?.hata) {
        setHata(sonuc.hata);
        return false;
      }
      setDurum("acik");
      return true;
    } catch {
      setHata("Bildirimler açılamadı. Sayfayı yenileyip tekrar deneyin.");
      return false;
    } finally {
      setMesgul(false);
    }
  }

  async function kapat() {
    setMesgul(true);
    setHata(undefined);
    try {
      const abonelik = await (await kayit())?.pushManager.getSubscription();
      if (abonelik) {
        await abonelikSilAction(abonelik.endpoint);
        await abonelik.unsubscribe();
      }
      setDurum("kapali");
    } catch {
      setHata("Bildirimler kapatılamadı. Tekrar deneyin.");
    } finally {
      setMesgul(false);
    }
  }

  return { durum, mesgul, hata, ac, kapat };
}
