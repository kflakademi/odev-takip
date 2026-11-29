"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";

const KAYDIRMA_ESIGI = 50;

/**
 * Tam ekran fotoğraf görüntüleyici (kontrollü). Birden fazla sayfa varsa oklar, klavye okları ve
 * yatay kaydırma ile sayfalar arasında gezilir. Fotoğrafa dokunmak yakınlaştırır (kaydırarak gezilir),
 * tekrar dokunmak ekrana sığdırır. Telefonda iki parmakla yakınlaştırma da açıktır.
 */
export function FotoGoruntuleyici({
  fotolar,
  alt,
  acikSayfa,
  onKapat,
}: {
  fotolar: string[];
  alt: string;
  /** Açılacak sayfanın sırası; null iken görüntüleyici kapalıdır. */
  acikSayfa: number | null;
  onKapat: () => void;
}) {
  const [sayfa, setSayfa] = useState(acikSayfa ?? 0);
  const [yakin, setYakin] = useState(false);
  const [oncekiAcik, setOncekiAcik] = useState(acikSayfa);
  const alan = useRef<HTMLDivElement>(null);
  const kaydirma = useRef<{ x: number; y: number } | null>(null);
  // Kaydırma hareketinin sonunda tarayıcının ürettiği tıklama yakınlaştırmayı tetiklemesin.
  const tiklamayiYokSay = useRef(false);

  // Her açılışta istenen sayfadan, sığdırılmış olarak başlar.
  if (acikSayfa !== oncekiAcik) {
    setOncekiAcik(acikSayfa);
    if (acikSayfa !== null) {
      setSayfa(acikSayfa);
      setYakin(false);
    }
  }

  const coklu = fotolar.length > 1;
  const gecerli = Math.min(sayfa, fotolar.length - 1);

  function git(fark: number) {
    if (!coklu) return;
    setSayfa((s) => (s + fark + fotolar.length) % fotolar.length);
    setYakin(false);
  }

  /** Yakınlaştırırken dokunulan noktayı ekranın ortasına getirir. */
  function dokun(e: React.MouseEvent<HTMLImageElement>) {
    if (tiklamayiYokSay.current) {
      tiklamayiYokSay.current = false;
      return;
    }
    if (yakin) return setYakin(false);
    const r = e.currentTarget.getBoundingClientRect();
    const oranX = (e.clientX - r.left) / r.width;
    const oranY = (e.clientY - r.top) / r.height;
    setYakin(true);
    requestAnimationFrame(() => {
      const kap = alan.current;
      const img = kap?.querySelector("img");
      if (!kap || !img) return;
      kap.scrollLeft = oranX * img.offsetWidth - kap.clientWidth / 2;
      kap.scrollTop = oranY * img.offsetHeight - kap.clientHeight / 2;
    });
  }

  return (
    <Dialog open={acikSayfa !== null} onOpenChange={(acik) => !acik && onKapat()}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") git(-1);
          if (e.key === "ArrowRight") git(1);
        }}
        className="top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none bg-black/95 p-0 text-white ring-0 sm:max-w-none"
      >
        <DialogTitle className="sr-only">{alt}</DialogTitle>
        <div className="flex shrink-0 items-center justify-between gap-2 px-3 py-2">
          <span className="text-xs text-white/70">
            {coklu && (
              <span className="mr-2 font-medium text-white tabular-nums">
                {gecerli + 1} / {fotolar.length}
              </span>
            )}
            {yakin ? "Ekrana sığdırmak için dokunun" : "Yakınlaştırmak için dokunun"}
          </span>
          <DialogClose asChild>
            <Button variant="ghost" size="icon-lg" className="text-white hover:bg-white/10 hover:text-white">
              <X className="size-6" />
              <span className="sr-only">Kapat</span>
            </Button>
          </DialogClose>
        </div>

        <div className="relative min-h-0 flex-1">
          <div
            ref={alan}
            className={`h-full overflow-auto ${yakin ? "" : "flex items-center justify-center p-2"}`}
            style={{ touchAction: yakin ? "pan-x pan-y pinch-zoom" : "pan-y pinch-zoom" }}
            onPointerDown={(e) => {
              tiklamayiYokSay.current = false;
              kaydirma.current = yakin || !coklu ? null : { x: e.clientX, y: e.clientY };
            }}
            onPointerUp={(e) => {
              const bas = kaydirma.current;
              kaydirma.current = null;
              if (!bas) return;
              const dx = e.clientX - bas.x;
              if (Math.abs(dx) > KAYDIRMA_ESIGI && Math.abs(dx) > Math.abs(e.clientY - bas.y)) {
                tiklamayiYokSay.current = true;
                git(dx < 0 ? 1 : -1);
              }
            }}
            onPointerCancel={() => (kaydirma.current = null)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- blob veya imzalı adres, görüntü optimizasyonundan geçmemeli */}
            <img
              key={gecerli}
              src={fotolar[gecerli]}
              alt={coklu ? `${alt}, sayfa ${gecerli + 1}` : alt}
              onClick={dokun}
              draggable={false}
              className={
                yakin
                  ? "w-[250%] max-w-none cursor-zoom-out select-none sm:w-auto"
                  : "max-h-full max-w-full cursor-zoom-in object-contain select-none"
              }
            />
          </div>
          {coklu && (
            <>
              <Button
                variant="ghost"
                size="icon-lg"
                onClick={() => git(-1)}
                className="absolute top-1/2 left-2 size-11 -translate-y-1/2 rounded-full bg-black/40 text-white hover:bg-black/60 hover:text-white"
              >
                <ChevronLeft className="size-6" />
                <span className="sr-only">Önceki sayfa</span>
              </Button>
              <Button
                variant="ghost"
                size="icon-lg"
                onClick={() => git(1)}
                className="absolute top-1/2 right-2 size-11 -translate-y-1/2 rounded-full bg-black/40 text-white hover:bg-black/60 hover:text-white"
              >
                <ChevronRight className="size-6" />
                <span className="sr-only">Sonraki sayfa</span>
              </Button>
            </>
          )}
        </div>

        {coklu && (
          <div className="flex shrink-0 justify-center gap-2 overflow-x-auto px-3 py-3">
            {fotolar.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => {
                  setSayfa(i);
                  setYakin(false);
                }}
                aria-label={`Sayfa ${i + 1}`}
                aria-current={i === gecerli}
                className={`size-12 shrink-0 overflow-hidden rounded-md border-2 transition-opacity ${
                  i === gecerli ? "border-white" : "border-transparent opacity-50 hover:opacity-80"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- blob veya imzalı adres */}
                <img src={src} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Teslim fotoğrafları. Tek sayfa büyük önizleme olarak, birden fazla sayfa numaralı küçük resim
 * ızgarası olarak gösterilir; dokununca tam ekran görüntüleyici o sayfadan açılır.
 */
export function FotoGalerisi({
  fotolar,
  alt,
  onError,
  className = "max-h-96",
}: {
  fotolar: string[];
  alt: string;
  onError?: () => void;
  /** Tek sayfa önizlemesinin yükseklik sınırı. */
  className?: string;
}) {
  const [acik, setAcik] = useState<number | null>(null);
  if (fotolar.length === 0) return null;

  return (
    <>
      {fotolar.length === 1 ? (
        <button
          type="button"
          onClick={() => setAcik(0)}
          className="group relative block w-full cursor-zoom-in overflow-hidden rounded-lg border bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          aria-label={`${alt}: büyüt`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- blob veya imzalı adres, görüntü optimizasyonundan geçmemeli */}
          <img src={fotolar[0]} alt={alt} onError={onError} className={`w-full object-contain ${className}`} />
          <BuyutecIsareti />
        </button>
      ) : (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {fotolar.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setAcik(i)}
                className="group relative block aspect-[3/4] w-full cursor-zoom-in overflow-hidden rounded-lg border bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                aria-label={`${alt}, sayfa ${i + 1}: büyüt`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- blob veya imzalı adres */}
                <img src={src} alt="" onError={onError} className="size-full object-cover" />
                <SayfaNumarasi sira={i + 1} />
                <BuyutecIsareti kucuk />
              </button>
            </li>
          ))}
        </ul>
      )}
      <FotoGoruntuleyici fotolar={fotolar} alt={alt} acikSayfa={acik} onKapat={() => setAcik(null)} />
    </>
  );
}

export function SayfaNumarasi({ sira }: { sira: number }) {
  return (
    <span className="pointer-events-none absolute top-1.5 left-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-background/85 px-1.5 text-xs font-medium text-foreground tabular-nums shadow-sm">
      {sira}
    </span>
  );
}

/** Küçük resmin üzerindeki silik büyüteç: büyütülebildiğini gösterir. */
export function BuyutecIsareti({ kucuk = false }: { kucuk?: boolean }) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-background/70 text-foreground opacity-40 transition-opacity group-hover:opacity-70 ${
        kucuk ? "size-10" : "size-14"
      }`}
    >
      <ZoomIn className={kucuk ? "size-5" : "size-7"} />
    </span>
  );
}
