"use client";

import { useState, useSyncExternalStore } from "react";
import { BellRing, LoaderCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBildirim } from "./use-bildirim";

const KAPATILDI = "kfl-bildirim-seridi-kapatildi";
const METIN = {
  ogrenci: "Yeni ödevlerden ve öğretmeninin kararlarından anında haberdar olmak için bildirimleri aç.",
  ogretmen: "Ödevlerinize yeni teslim geldiğinde anında haberdar olmak için bildirimleri açın.",
};

const abone = () => () => undefined;

/**
 * Ana sayfada bildirimler kapalıysa bir kez gösterilen, kapatılabilir öneri şeridi.
 * İzin yalnızca düğmeye basınca istenir; "Şimdi değil" seçimi bu cihazda hatırlanır.
 */
export function BildirimSeridi({ rol }: { rol: "ogrenci" | "ogretmen" }) {
  const { durum, mesgul, hata, ac } = useBildirim();
  // Sunucuda gizli başlar; tarayıcıda daha önce kapatılıp kapatılmadığı okunur.
  const oncedenKapatildi = useSyncExternalStore(
    abone,
    () => localStorage.getItem(KAPATILDI) === "1",
    () => true,
  );
  const [kapatildi, setKapatildi] = useState(false);

  // iPhone'da ana ekrana ekleme gerekiyorsa bunu AnaEkranIpucu anlatır; iki şerit üst üste çıkmasın.
  if (oncedenKapatildi || kapatildi || durum !== "kapali") return null;

  function kapat() {
    localStorage.setItem(KAPATILDI, "1");
    setKapatildi(true);
  }

  return (
    <div role="region" aria-label="Bildirim önerisi" className="mb-6 rounded-xl border bg-card p-4 text-sm shadow-sm">
      <div className="flex items-start gap-3">
        <BellRing className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0 flex-1 space-y-3">
          <p>{METIN[rol]}</p>
          {hata && <p className="text-destructive">{hata}</p>}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={ac} disabled={mesgul}>
              {mesgul && <LoaderCircle className="animate-spin" data-icon="inline-start" />}
              Bildirimleri aç
            </Button>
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
