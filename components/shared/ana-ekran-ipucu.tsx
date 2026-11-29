"use client";

import { useState, useSyncExternalStore } from "react";
import { EllipsisVertical, Share, Smartphone, SquarePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const KAPATILDI = "kfl-ana-ekran-kapatildi";
/** "Şimdi değil" denince bu kadar gün sonra yeniden hatırlatılır. */
const TEKRAR_GUN = 14;

type KurulumOlayi = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

// Chrome/Edge/Samsung Internet, kurulumu kendi düğmemizle başlatmak için olayı sayfa açılır açılmaz verir;
// bileşen sonradan çizilse de kaçmasın diye modül yüklenince dinlenir.
let kurulumOlayi: KurulumOlayi | null = null;
const dinleyiciler = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    kurulumOlayi = e as KurulumOlayi;
    dinleyiciler.forEach((f) => f());
  });
  window.addEventListener("appinstalled", () => {
    kurulumOlayi = null;
    localStorage.setItem(KAPATILDI, String(Date.now() + 10 * 365 * 864e5));
    dinleyiciler.forEach((f) => f());
  });
}

function abone(f: () => void) {
  dinleyiciler.add(f);
  return () => dinleyiciler.delete(f);
}

type Ortam = "gizli" | "ios" | "kurulabilir" | "diger";

function ortam(): Ortam {
  const anaEkranda =
    matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const dokunmatik = matchMedia("(pointer: coarse)").matches;
  const kapatilma = Number(localStorage.getItem(KAPATILDI) ?? 0);
  if (anaEkranda || !dokunmatik || Date.now() < kapatilma) return "gizli";
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
  return kurulumOlayi ? "kurulabilir" : "diger";
}

/**
 * Telefonda site ana ekrana eklenmemişse bir kez gösterilen öneri: uygulama gibi tam ekran açılır, iPhone'da
 * bildirimler ancak böyle çalışır. Android'de tek düğmeyle kurulur; iPhone'da adımlar gösterilir.
 * "Şimdi değil" bu cihazda iki hafta hatırlanır.
 */
export function AnaEkranIpucu() {
  const durum = useSyncExternalStore(abone, ortam, () => "gizli" as Ortam);
  const [kapandi, setKapandi] = useState(false);
  if (durum === "gizli" || kapandi) return null;

  function kapat() {
    localStorage.setItem(KAPATILDI, String(Date.now() + TEKRAR_GUN * 864e5));
    setKapandi(true);
  }

  async function kur() {
    if (!kurulumOlayi) return;
    await kurulumOlayi.prompt();
    const { outcome } = await kurulumOlayi.userChoice;
    kurulumOlayi = null;
    if (outcome === "accepted") setKapandi(true);
    dinleyiciler.forEach((f) => f());
  }

  return (
    <div
      role="region"
      aria-label="Ana ekrana ekleme önerisi"
      className="mb-6 rounded-xl border bg-card p-4 text-sm shadow-sm"
    >
      <div className="flex items-start gap-3">
        <Smartphone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0 flex-1 space-y-3">
          <div className="space-y-1">
            <p className="font-medium">Uygulama gibi kullan</p>
            <p className="text-muted-foreground">
              Siteyi ana ekrana eklersen tek dokunuşla tam ekran açılır
              {durum === "ios" ? "; iPhone'da bildirimler de ancak böyle çalışır." : "."}
            </p>
          </div>

          {durum === "ios" && (
            <ol className="space-y-2">
              <li className="flex items-center gap-2">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">
                  1
                </span>
                <span>
                  Safari&apos;nin altındaki{" "}
                  <Share className="inline size-4 align-text-bottom text-primary" aria-label="Paylaş" />{" "}
                  <span className="font-medium">Paylaş</span> simgesine dokun.
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">
                  2
                </span>
                <span>
                  <SquarePlus className="inline size-4 align-text-bottom text-primary" aria-hidden />{" "}
                  <span className="font-medium">Ana Ekrana Ekle</span>&apos;yi seç ve{" "}
                  <span className="font-medium">Ekle</span>
                  &apos;ye dokun.
                </span>
              </li>
            </ol>
          )}

          {durum === "diger" && (
            <p>
              Tarayıcının sağ üstündeki{" "}
              <EllipsisVertical className="inline size-4 align-text-bottom text-primary" aria-label="menü" /> menüsünü aç
              ve <span className="font-medium">Ana ekrana ekle</span> seçeneğine dokun.
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            {durum === "kurulabilir" && (
              <Button size="sm" onClick={kur}>
                <SquarePlus data-icon="inline-start" />
                Ana ekrana ekle
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={kapat}>
              Şimdi değil
            </Button>
          </div>
        </div>
        <Button size="icon-sm" variant="ghost" className="-mt-1 -mr-1 shrink-0" onClick={kapat} aria-label="Kapat">
          <X />
        </Button>
      </div>
    </div>
  );
}
