"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Camera, ImagePlus, ImageUp, LoaderCircle, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BuyutecIsareti, FotoGoruntuleyici, SayfaNumarasi } from "@/components/shared/foto-galerisi";
import { FormMesaji } from "@/components/shared/form-mesaji";
import { fotoSikistir } from "@/lib/storage/compress";
import type { FormDurumu } from "@/lib/validations";
import { fotoYukleAction } from "../actions";

interface Sayfa {
  id: number;
  blob: Blob;
  url: string;
}

/**
 * Ödevin sayfalarını (öğretmenin belirlediği sayıda fotoğraf) seçip gönderir. Fotoğraflar tarayıcıda küçültülür;
 * sayfalar seçildikleri sırayla gönderilir, her biri büyütülerek kontrol edilebilir ve tek tek kaldırılabilir.
 */
export function FotoYukleme({
  odevId,
  yenidenYukleme,
  maksFoto,
}: {
  odevId: string;
  yenidenYukleme: boolean;
  /** Öğretmenin bu ödev için belirlediği en fazla fotoğraf sayısı. */
  maksFoto: number;
}) {
  const [durum, setDurum] = useState<FormDurumu>();
  const [isleniyor, baslat] = useTransition();
  const [gonderiliyor, gonderimBaslat] = useTransition();
  const [sayfalar, setSayfalar] = useState<Sayfa[]>([]);
  const [hata, setHata] = useState<string>();
  const [bilgi, setBilgi] = useState<string>();
  const [acik, setAcik] = useState<number | null>(null);
  const galeri = useRef<HTMLInputElement>(null);
  const kamera = useRef<HTMLInputElement>(null);
  const sayac = useRef(0);
  const adresler = useRef(new Set<string>());

  // Bileşen kapanınca önizleme adresleri bellekten bırakılır.
  useEffect(() => {
    const kume = adresler.current;
    return () => kume.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const kalan = maksFoto - sayfalar.length;
  const mesgul = isleniyor || gonderiliyor;
  const toplamKb = Math.round(sayfalar.reduce((t, s) => t + s.blob.size, 0) / 1024);

  function sec(e: React.ChangeEvent<HTMLInputElement>) {
    const dosyalar = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (dosyalar.length === 0) return;
    setHata(undefined);
    setDurum(undefined);
    setBilgi(
      dosyalar.length > kalan
        ? `En fazla ${maksFoto} sayfa gönderilebilir; seçtiğin fotoğraflardan ilk ${kalan} tanesi eklendi.`
        : undefined,
    );
    const alinacak = dosyalar.slice(0, kalan);
    baslat(async () => {
      const yeni: Sayfa[] = [];
      for (const dosya of alinacak) {
        try {
          const blob = await fotoSikistir(dosya);
          const url = URL.createObjectURL(blob);
          adresler.current.add(url);
          yeni.push({ id: ++sayac.current, blob, url });
        } catch {
          setHata("Bir fotoğraf açılamadı. Farklı bir fotoğraf deneyin.");
        }
      }
      setSayfalar((s) => [...s, ...yeni].slice(0, maksFoto));
    });
  }

  function birak(silinecek: Sayfa[]) {
    for (const s of silinecek) {
      URL.revokeObjectURL(s.url);
      adresler.current.delete(s.url);
    }
  }

  function kaldir(id: number) {
    birak(sayfalar.filter((s) => s.id === id));
    setSayfalar((s) => s.filter((x) => x.id !== id));
    setBilgi(undefined);
  }

  function temizle() {
    birak(sayfalar);
    setSayfalar([]);
    setBilgi(undefined);
  }

  function gonder() {
    if (sayfalar.length === 0) return;
    const fd = new FormData();
    fd.set("odevId", odevId);
    sayfalar.forEach((s, i) => fd.append("foto", new File([s.blob], `sayfa-${i + 1}.jpg`, { type: "image/jpeg" })));
    gonderimBaslat(async () => {
      const sonuc = await fotoYukleAction(undefined, fd);
      setDurum(sonuc);
      if (sonuc?.tamam) temizle();
    });
  }

  return (
    <div className="space-y-4">
      <input
        ref={galeri}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={sec}
        tabIndex={-1}
        aria-hidden
      />
      <input
        ref={kamera}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={sec}
        tabIndex={-1}
        aria-hidden
      />

      {sayfalar.length > 0 && (
        <div className="space-y-2">
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {sayfalar.map((s, i) => (
              <li key={s.id} className="relative">
                <button
                  type="button"
                  onClick={() => setAcik(i)}
                  className="group relative block aspect-[3/4] w-full cursor-zoom-in overflow-hidden rounded-lg border bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  aria-label={`Sayfa ${i + 1}: büyüt`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- yerel önizleme (blob) adresi */}
                  <img src={s.url} alt="" className="size-full object-cover" />
                  <SayfaNumarasi sira={i + 1} />
                  <BuyutecIsareti kucuk />
                </button>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon-sm"
                  onClick={() => kaldir(s.id)}
                  disabled={mesgul}
                  className="absolute top-1 right-1 size-8 rounded-full bg-background/90 shadow-sm"
                  aria-label={`${i + 1}. sayfayı kaldır`}
                >
                  <X />
                </Button>
              </li>
            ))}
            {kalan > 0 && (
              <li>
                <button
                  type="button"
                  onClick={() => galeri.current?.click()}
                  disabled={mesgul}
                  className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-xs text-muted-foreground transition-colors hover:bg-accent/40 hover:text-foreground disabled:opacity-50"
                >
                  {isleniyor ? <LoaderCircle className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
                  Sayfa ekle
                </button>
              </li>
            )}
          </ul>
          <p className="text-xs text-muted-foreground">
            {sayfalar.length}/{maksFoto} sayfa · Toplam {toplamKb} KB. Sayfalar bu sırayla gönderilir.
          </p>
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <Button
          variant={sayfalar.length > 0 ? "outline" : "default"}
          className="h-11 text-base"
          onClick={() => kamera.current?.click()}
          disabled={mesgul || kalan === 0}
        >
          <Camera data-icon="inline-start" />
          {sayfalar.length > 0 ? "Kamerayla sayfa ekle" : "Kamerayla çek"}
        </Button>
        <Button
          variant="outline"
          className="h-11 text-base"
          onClick={() => galeri.current?.click()}
          disabled={mesgul || kalan === 0}
        >
          {isleniyor ? (
            <LoaderCircle className="animate-spin" data-icon="inline-start" />
          ) : (
            <ImageUp data-icon="inline-start" />
          )}
          {sayfalar.length > 0 ? "Galeriden ekle" : yenidenYukleme ? "Yeni fotoğraf seç" : "Fotoğraf seç"}
        </Button>
      </div>

      {sayfalar.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          <Button className="h-11 text-base" onClick={gonder} disabled={mesgul}>
            {gonderiliyor ? (
              <LoaderCircle className="animate-spin" data-icon="inline-start" />
            ) : (
              <Send data-icon="inline-start" />
            )}
            {sayfalar.length === 1 ? "Gönder" : `${sayfalar.length} sayfayı gönder`}
          </Button>
          <Button variant="ghost" className="h-11 text-base" onClick={temizle} disabled={mesgul}>
            Vazgeç
          </Button>
        </div>
      )}

      {sayfalar.length === 0 && (
        <p className="text-xs text-muted-foreground">
          {maksFoto === 1
            ? "Bu ödev için tek fotoğraf gönderebilirsin."
            : `Bu ödev için en fazla ${maksFoto} fotoğraf (sayfa) gönderebilirsin.`}
          {yenidenYukleme && " Yeni gönderim, önceki fotoğrafların tamamının yerine geçer."}
        </p>
      )}

      {bilgi && <p className="text-xs text-muted-foreground">{bilgi}</p>}
      {/* Başarı mesajı sayfada fotoğrafın üstünde gösterilir; burada yalnızca hatalar çıkar. */}
      <FormMesaji hata={hata ?? durum?.hata} />

      <FotoGoruntuleyici
        fotolar={sayfalar.map((s) => s.url)}
        alt="Gönderilecek sayfa"
        acikSayfa={acik !== null && acik < sayfalar.length ? acik : null}
        onKapat={() => setAcik(null)}
      />
    </div>
  );
}
