"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";

const ARALIK_MS = 10_000;

/**
 * Sayfa açıkken sunucudaki değişiklikleri (yeni teslim, onay, not) yenileme gerektirmeden gösterir.
 * Sekme görünür değilken istek atmaz; sekmeye dönülünce hemen yeniler.
 * router.refresh istemci durumunu (açık pencere, yazılan not) korur.
 */
export function CanliYenileme() {
  const router = useRouter();

  useEffect(() => {
    const yenile = () => {
      if (document.visibilityState === "visible") startTransition(() => router.refresh());
    };
    const zamanlayici = window.setInterval(yenile, ARALIK_MS);
    document.addEventListener("visibilitychange", yenile);
    return () => {
      window.clearInterval(zamanlayici);
      document.removeEventListener("visibilitychange", yenile);
    };
  }, [router]);

  return null;
}
