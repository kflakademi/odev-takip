"use client";

import { useEffect, useRef, useState } from "react";
import { ShieldAlert } from "lucide-react";

interface TurnstileApi {
  render(
    eleman: HTMLElement,
    secenekler: {
      sitekey: string;
      language?: string;
      theme?: "light" | "dark" | "auto";
      size?: "normal" | "flexible" | "compact";
      callback?: (belirtec: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => boolean | void;
    },
  ): string;
  reset(kimlik: string): void;
  remove(kimlik: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const BETIK = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let betikYukleniyor: Promise<TurnstileApi> | null = null;

/** Cloudflare betiği sayfada bir kez yüklenir. */
function betikYukle(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  betikYukleniyor ??= new Promise<TurnstileApi>((coz, reddet) => {
    const s = document.createElement("script");
    s.src = BETIK;
    s.async = true;
    s.onload = () => (window.turnstile ? coz(window.turnstile) : reddet(new Error("turnstile yok")));
    s.onerror = () => {
      betikYukleniyor = null;
      reddet(new Error("turnstile betiği yüklenemedi"));
    };
    document.head.appendChild(s);
  });
  return betikYukleniyor;
}

/**
 * Cloudflare Turnstile güvenlik kutusu. Onaylanınca forma "cf-turnstile-response" alanını ekler.
 * `sifirla` her değiştiğinde (ör. hatalı denemeden sonra) yeni belirteç alınır; belirteçler tek kullanımlıktır.
 */
export function TurnstileKutusu({
  siteKey,
  sifirla,
  onHazir,
}: {
  siteKey: string;
  sifirla?: unknown;
  onHazir: (hazir: boolean) => void;
}) {
  const alan = useRef<HTMLDivElement>(null);
  const kimlik = useRef<string | null>(null);
  const bildir = useRef(onHazir);
  const [hata, setHata] = useState(false);

  useEffect(() => {
    bildir.current = onHazir;
  });

  useEffect(() => {
    let iptal = false;
    // Yeni kutu henüz onaylanmadı (önceki kutunun durumu taşınmasın).
    bildir.current(false);
    betikYukle()
      .then((api) => {
        if (iptal || !alan.current) return;
        kimlik.current = api.render(alan.current, {
          sitekey: siteKey,
          language: "tr",
          theme: "auto",
          size: "flexible",
          callback: () => {
            setHata(false);
            bildir.current(true);
          },
          "expired-callback": () => bildir.current(false),
          "error-callback": () => {
            setHata(true);
            bildir.current(false);
            return true;
          },
        });
      })
      .catch(() => {
        if (!iptal) setHata(true);
      });
    return () => {
      iptal = true;
      if (kimlik.current) window.turnstile?.remove(kimlik.current);
      kimlik.current = null;
    };
  }, [siteKey]);

  // Gönderimden sonra (başarısız deneme) belirteç kullanılmış olur: kutu yenilenir.
  useEffect(() => {
    if (sifirla === undefined || !kimlik.current) return;
    window.turnstile?.reset(kimlik.current);
    bildir.current(false);
  }, [sifirla]);

  return (
    <div className="space-y-2">
      <div ref={alan} className="min-h-[65px]" />
      {hata && (
        <p className="flex items-start gap-2 text-xs text-destructive">
          <ShieldAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          Güvenlik doğrulaması yüklenemedi. İnternet bağlantınızı kontrol edip sayfayı yenileyin.
        </p>
      )}
    </div>
  );
}
