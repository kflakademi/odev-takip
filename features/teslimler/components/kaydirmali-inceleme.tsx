"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, CheckCheck, ImageOff, MessageSquareWarning } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BuyutecIsareti, FotoGoruntuleyici } from "@/components/shared/foto-galerisi";
import { GecRozeti } from "@/components/shared/durum-rozeti";
import { FormMesaji } from "@/components/shared/form-mesaji";
import { FotoIskeleti } from "@/components/shared/iskeletler";
import { tarihYaz } from "@/lib/tarih";
import { fotoUrlAction, hizliKararAction, kararGeriAlAction } from "../actions";
import type { IncelemeKarti } from "../service";
import { KARAR_BILDIRIM_GECIKMESI_MS } from "../sabitler";
import { GeriAlBildirimleri, type GeriAlinabilir } from "./geri-al-bildirimleri";

type Karar = "onaylandi" | "duzeltilmeli";

/** Kartın genişliğine oranla bu kadar kaydırılınca karar verilir. */
const KARAR_ESIGI = 0.35;
/** Bu kadar piksel hareket edilmeden sürükleme başlamaz (dokunma ve tıklamalar korunur). */
const SURUKLEME_ESIGI = 8;
const CIKIS_MS = 220;
const HAZIR_NOTLAR = [
  "Fotoğraf okunmuyor, daha net çek.",
  "Eksik sayfa var.",
  "Sorular eksik çözülmüş.",
  "Yanlış ödev gönderilmiş.",
];

/** Yeni gelen teslimleri kuyruğun sonuna ekler, artık beklemeyenleri çıkarır; en üstteki karta dokunmaz. */
function kuyruguEsitle(kuyruk: IncelemeKarti[], sunucu: IncelemeKarti[], islenen: Set<string>): IncelemeKarti[] {
  const bekleyen = new Set(sunucu.map((k) => k.teslimId));
  const kalan = kuyruk.filter((k, i) => i === 0 || bekleyen.has(k.teslimId));
  const mevcut = new Set(kalan.map((k) => k.teslimId));
  return [...kalan, ...sunucu.filter((k) => !mevcut.has(k.teslimId) && !islenen.has(k.teslimId))];
}

/**
 * Onay bekleyen teslimleri kart kart inceletir: sağa kaydırmak onaylar, sola kaydırmak düzeltme notu
 * panelini açar. Aynı işler kartın altındaki düğmelerle ve klavyedeki ok tuşlarıyla da yapılır.
 * Fotoğrafa dokununca tam ekran görüntüleyici açılır. Son karar birkaç saniye içinde geri alınabilir.
 */
export function KaydirmaliInceleme({
  kartlar,
  geriDon,
  bosMetin = "Bu ödevde onay bekleyen teslim yok.",
}: {
  kartlar: IncelemeKarti[];
  /** Kuyruk bitince gösterilen dönüş bağlantısı. */
  geriDon: { href: string; etiket: string };
  bosMetin?: string;
}) {
  const [kuyruk, setKuyruk] = useState(kartlar);
  const [kaynak, setKaynak] = useState(kartlar);
  const [islenen, setIslenen] = useState<Set<string>>(() => new Set());
  const [sayac, setSayac] = useState({ onay: 0, duzeltme: 0 });
  // Her karar için bir geri alma bildirimi; en yenisi üstte.
  const [geriAlinabilirler, setGeriAlinabilirler] = useState<GeriAlinabilir[]>([]);
  const [hata, setHata] = useState<string>();
  const [urller, setUrller] = useState<Record<string, string[] | null>>({});
  const [sayfa, setSayfa] = useState(0);
  const [goruntuleyici, setGoruntuleyici] = useState<number | null>(null);
  const [notAcik, setNotAcik] = useState(false);
  const [not, setNot] = useState("");
  // Onaylarken isteğe bağlı puan (0-100); her kartta boş başlar.
  const [puan, setPuan] = useState("");
  const [notHatasi, setNotHatasi] = useState<string>();
  const [dx, setDx] = useState(0);
  const [surukleniyor, setSurukleniyor] = useState(false);
  const [cikis, setCikis] = useState<"sag" | "sol" | null>(null);
  const [genislik, setGenislik] = useState(320);
  const istenen = useRef(new Set<string>());
  const surukleme = useRef<{ x: number; y: number; aktif: boolean } | null>(null);
  const tiklamaEngeli = useRef(false);

  // Canlı yenileme sunucudan güncel kuyruğu getirdiğinde istemcideki kuyrukla birleştirilir.
  if (kartlar !== kaynak) {
    setKaynak(kartlar);
    setKuyruk((k) => kuyruguEsitle(k, kartlar, islenen));
  }

  const ust = kuyruk[0];
  const sonraki = kuyruk[1];

  // Üstteki ve sıradaki kartın fotoğraf adresleri istenir (imzalı adresler kısa ömürlü olduğu için hepsi baştan alınmaz).
  useEffect(() => {
    for (const kart of [ust, sonraki]) {
      if (!kart || kart.fotoSayisi === 0 || kart.teslimId in urller || istenen.current.has(kart.teslimId)) continue;
      istenen.current.add(kart.teslimId);
      fotoUrlAction(kart.teslimId)
        .then((u) => setUrller((m) => ({ ...m, [kart.teslimId]: u })))
        .catch(() => setUrller((m) => ({ ...m, [kart.teslimId]: null })));
    }
  }, [ust, sonraki, urller]);

  const bildirimiKaldir = (teslimId: string) =>
    setGeriAlinabilirler((l) => l.filter((g) => g.kart.teslimId !== teslimId));

  function kartiGeriKoy(kart: IncelemeKarti) {
    setKuyruk((k) => [kart, ...k.filter((x) => x.teslimId !== kart.teslimId)]);
    setIslenen((s) => {
      const y = new Set(s);
      y.delete(kart.teslimId);
      return y;
    });
    // Eski imzalı adresin süresi dolmuş olabilir; kart yeniden göründüğünde yenisi alınır.
    istenen.current.delete(kart.teslimId);
    setUrller((m) => {
      const y = { ...m };
      delete y[kart.teslimId];
      return y;
    });
    setSayfa(0);
  }

  function karar(durum: Karar, notMetni?: string) {
    const kart = kuyruk[0];
    if (!kart || cikis) return;
    const verilenPuan = durum === "onaylandi" && puan.trim() !== "" ? Number(puan) : null;
    if (verilenPuan !== null && !(Number.isInteger(verilenPuan) && verilenPuan >= 0 && verilenPuan <= 100)) {
      setHata("Puan 0 ile 100 arasında bir tam sayı olmalı (boş da bırakılabilir).");
      return;
    }
    setHata(undefined);
    setCikis(durum === "onaylandi" ? "sag" : "sol");
    const sayacAlani = durum === "onaylandi" ? "onay" : "duzeltme";

    setTimeout(() => {
      setKuyruk((k) => k.filter((x) => x.teslimId !== kart.teslimId));
      setIslenen((s) => new Set(s).add(kart.teslimId));
      setSayac((s) => ({ ...s, [sayacAlani]: s[sayacAlani] + 1 }));
      setGeriAlinabilirler((l) => [
        { kart, durum, puan: verilenPuan },
        ...l.filter((g) => g.kart.teslimId !== kart.teslimId),
      ]);
      setPuan("");
      setCikis(null);
      setDx(0);
      setSayfa(0);
    }, CIKIS_MS);

    hizliKararAction(kart.teslimId, durum, notMetni, verilenPuan)
      .catch(() => ({ hata: "Bağlantı hatası. Karar kaydedilemedi, tekrar deneyin." }))
      .then((sonuc) => {
        if (!sonuc?.hata) return;
        // Kayıt başarısız: kart en öne döner, sayaç ve geri alma geri çekilir.
        setTimeout(() => {
          kartiGeriKoy(kart);
          setSayac((s) => ({ ...s, [sayacAlani]: Math.max(0, s[sayacAlani] - 1) }));
          bildirimiKaldir(kart.teslimId);
          setHata(sonuc.hata);
        }, CIKIS_MS);
      });
  }

  async function geriAl({ kart, durum }: GeriAlinabilir) {
    bildirimiKaldir(kart.teslimId);
    setHata(undefined);
    const sonuc = await kararGeriAlAction(kart.teslimId, durum).catch(() => ({
      hata: "Bağlantı hatası. Geri alınamadı.",
    }));
    if (sonuc?.hata) return setHata(sonuc.hata);
    kartiGeriKoy(kart);
    const alan = durum === "onaylandi" ? "onay" : "duzeltme";
    setSayac((s) => ({ ...s, [alan]: Math.max(0, s[alan] - 1) }));
  }

  function duzeltmePaneliniAc() {
    setNot("");
    setNotHatasi(undefined);
    setNotAcik(true);
  }

  function duzeltmeGonder() {
    const metin = not.trim();
    if (!metin) return setNotHatasi("Öğrencinin neyi düzelteceğini kısaca yazın.");
    setNotAcik(false);
    karar("duzeltilmeli", metin);
  }

  // Klavye: sağ ok onaylar, sol ok düzeltme panelini açar (panel veya görüntüleyici açıkken çalışmaz).
  useEffect(() => {
    function tus(e: KeyboardEvent) {
      if (!ust || notAcik || goruntuleyici !== null || cikis) return;
      const hedef = e.target as HTMLElement | null;
      if (hedef?.closest("input, textarea, [contenteditable=true]")) return;
      if (e.key === "ArrowRight") karar("onaylandi");
      if (e.key === "ArrowLeft") duzeltmePaneliniAc();
    }
    window.addEventListener("keydown", tus);
    return () => window.removeEventListener("keydown", tus);
  });

  function parmakBasti(e: React.PointerEvent<HTMLDivElement>) {
    if (cikis || e.button !== 0) return;
    tiklamaEngeli.current = false;
    surukleme.current = { x: e.clientX, y: e.clientY, aktif: false };
    setGenislik(e.currentTarget.offsetWidth);
  }

  function parmakHareket(e: React.PointerEvent<HTMLDivElement>) {
    const s = surukleme.current;
    if (!s) return;
    const farkX = e.clientX - s.x;
    const farkY = e.clientY - s.y;
    if (!s.aktif) {
      if (Math.abs(farkX) > SURUKLEME_ESIGI && Math.abs(farkX) > Math.abs(farkY)) {
        s.aktif = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        setSurukleniyor(true);
      } else if (Math.abs(farkY) > SURUKLEME_ESIGI) {
        // Dikey hareket: sayfa kaydırılıyor, kart sürüklenmez.
        surukleme.current = null;
        return;
      } else {
        return;
      }
    }
    setDx(farkX);
  }

  function parmakKalkti(e: React.PointerEvent<HTMLDivElement>) {
    const s = surukleme.current;
    surukleme.current = null;
    if (!s?.aktif) return;
    tiklamaEngeli.current = true;
    setSurukleniyor(false);
    const fark = e.clientX - s.x;
    const esik = e.currentTarget.offsetWidth * KARAR_ESIGI;
    if (fark > esik) return karar("onaylandi");
    setDx(0);
    if (fark < -esik) duzeltmePaneliniAc();
  }

  function parmakIptal() {
    surukleme.current = null;
    setSurukleniyor(false);
    setDx(0);
  }

  const toplamKarar = sayac.onay + sayac.duzeltme;

  if (!ust) {
    return (
      <div className="space-y-4">
        <FormMesaji hata={hata} />
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <CheckCheck className="size-10 text-primary" aria-hidden />
            <p className="text-lg font-semibold">Bekleyen teslim kalmadı</p>
            <p className="text-sm text-muted-foreground">
              {toplamKarar === 0
                ? bosMetin
                : `${sayac.onay} teslim onaylandı, ${sayac.duzeltme} teslim için düzeltme istendi.`}
            </p>
            <Button asChild className="mt-2">
              <Link href={geriDon.href}>{geriDon.etiket}</Link>
            </Button>
          </CardContent>
        </Card>
        <GeriAlBildirimleri
          liste={geriAlinabilirler}
          sureMs={KARAR_BILDIRIM_GECIKMESI_MS}
          onGeriAl={geriAl}
          onKapat={(g) => bildirimiKaldir(g.kart.teslimId)}
        />
      </div>
    );
  }

  const fotolar = urller[ust.teslimId];
  const gecerliSayfa = fotolar ? Math.min(sayfa, fotolar.length - 1) : 0;
  const guc = Math.min(1, Math.abs(dx) / (genislik * KARAR_ESIGI));
  // Çok sayfalı kartta altta sayfa şeridi olduğu için fotoğraf biraz kısalır; düğmeler ekranda kalır.
  const fotoYuksekligi =
    ust.fotoSayisi > 1 ? "h-[30dvh] max-h-[30rem] sm:h-[42dvh]" : "h-[36dvh] max-h-[34rem] sm:h-[50dvh]";
  const donus = cikis ? (cikis === "sag" ? 18 : -18) : dx / 18;
  const kayma = cikis ? (cikis === "sag" ? "120%" : "-120%") : `${dx}px`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>
          <span className="font-medium text-foreground tabular-nums">{kuyruk.length}</span> teslim bekliyor
        </span>
        {toplamKarar > 0 && (
          <span className="tabular-nums">
            {sayac.onay} onaylandı · {sayac.duzeltme} düzeltme
          </span>
        )}
      </div>

      <FormMesaji hata={hata} />

      <div className="relative">
        {/* Sıradaki kart: üstteki kaydırılırken altından görünür ve kaydırdıkça tam boyuta büyür. */}
        {sonraki && (
          <SiradakiKart
            kart={sonraki}
            fotolar={urller[sonraki.teslimId]}
            olcek={cikis ? 1 : 0.95 + 0.05 * guc}
            gecis={surukleniyor ? "none" : `transform ${CIKIS_MS}ms ease-out`}
          />
        )}

        <div
          onPointerDown={parmakBasti}
          onPointerMove={parmakHareket}
          onPointerUp={parmakKalkti}
          onPointerCancel={parmakIptal}
          onClickCapture={(e) => {
            if (tiklamaEngeli.current) {
              tiklamaEngeli.current = false;
              e.stopPropagation();
              e.preventDefault();
            }
          }}
          className="relative select-none"
          style={{
            touchAction: "pan-y",
            transform: `translateX(${kayma}) rotate(${donus}deg)`,
            opacity: cikis ? 0 : 1,
            transition: surukleniyor ? "none" : `transform ${CIKIS_MS}ms ease-out, opacity ${CIKIS_MS}ms ease-out`,
          }}
        >
          <Card
            className="gap-4 overflow-hidden"
            style={{
              boxShadow:
                dx === 0
                  ? undefined
                  : `0 0 0 2px color-mix(in oklab, var(${dx > 0 ? "--primary" : "--destructive"}) ${Math.round(guc * 100)}%, transparent)`,
            }}
          >
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <CardTitle className="truncate">{ust.ogrenciAdi}</CardTitle>
                {/* Birden çok ödevin karıştığı kuyrukta hangi ödev olduğu yazılır. */}
                {ust.odevEtiketi && <p className="text-sm font-medium break-words">{ust.odevEtiketi}</p>}
                <CardDescription>
                  {ust.okulNo} · Gönderim: {tarihYaz(ust.gonderim)}
                </CardDescription>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                {ust.gec && <GecRozeti />}
                {ust.fotoSayisi > 1 && <Badge variant="secondary">{ust.fotoSayisi} sayfa</Badge>}
              </div>
            </CardHeader>

            <CardContent className="space-y-3">
              <div className="relative">
                {ust.fotoSayisi === 0 || fotolar?.length === 0 ? (
                  <FotoYok metin="Fotoğraf saklama süresi dolduğu için silindi." />
                ) : fotolar === null ? (
                  <FotoYok metin="Fotoğraf açılamadı." />
                ) : fotolar === undefined ? (
                  <FotoIskeleti className={fotoYuksekligi} />
                ) : (
                  <button
                    type="button"
                    onClick={() => setGoruntuleyici(gecerliSayfa)}
                    className="group relative block w-full cursor-zoom-in overflow-hidden rounded-lg border bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    aria-label={`${ust.ogrenciAdi} teslim fotoğrafı${fotolar.length > 1 ? `, sayfa ${gecerliSayfa + 1}` : ""}: büyüt`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- imzalı adres, görüntü optimizasyonundan geçmemeli */}
                    <img
                      src={fotolar[gecerliSayfa]}
                      alt=""
                      draggable={false}
                      className={`w-full object-contain ${fotoYuksekligi}`}
                    />
                    <BuyutecIsareti />
                  </button>
                )}

                {/* Kaydırma yönünü gösteren etiketler */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute top-3 left-3 rounded-md border-2 border-primary bg-background/90 px-2 py-1 text-sm font-semibold text-primary"
                  style={{ opacity: dx > 0 ? guc : 0, transform: "rotate(-8deg)" }}
                >
                  Onayla
                </span>
                <span
                  aria-hidden
                  className="pointer-events-none absolute top-3 right-3 rounded-md border-2 border-destructive bg-background/90 px-2 py-1 text-sm font-semibold text-destructive"
                  style={{ opacity: dx < 0 ? guc : 0, transform: "rotate(8deg)" }}
                >
                  Düzeltme iste
                </span>
              </div>

              {fotolar && fotolar.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Sayfalar">
                  {fotolar.map((u, i) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setSayfa(i)}
                      aria-label={`Sayfa ${i + 1}`}
                      aria-current={i === gecerliSayfa}
                      className={`relative size-14 shrink-0 overflow-hidden rounded-md border-2 transition-opacity ${
                        i === gecerliSayfa ? "border-primary" : "border-transparent opacity-60 hover:opacity-100"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- imzalı adres */}
                      <img src={u} alt="" draggable={false} className="size-full object-cover" />
                      <span className="absolute right-0.5 bottom-0.5 rounded bg-background/85 px-1 text-[0.65rem] font-medium tabular-nums">
                        {i + 1}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_4.5rem_1fr] gap-2 pt-2 sm:grid-cols-[1fr_6rem_1fr] sm:gap-3">
        <Button
          variant="outline"
          className="h-12 border-destructive/40 px-2 text-base text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={duzeltmePaneliniAc}
          disabled={!!cikis}
        >
          <MessageSquareWarning data-icon="inline-start" />
          <span className="truncate">Düzeltme iste</span>
        </Button>
        {/* İsteğe bağlı puan: onaylarken (düğme, sağa kaydırma veya Enter) kaydedilir. */}
        <Input
          type="number"
          inputMode="numeric"
          min={0}
          max={100}
          step={1}
          value={puan}
          onChange={(e) => setPuan(e.target.value.slice(0, 3))}
          onKeyDown={(e) => {
            if (e.key === "Enter") karar("onaylandi");
          }}
          placeholder="Puan"
          aria-label="Puan (isteğe bağlı, 0-100)"
          title="İsteğe bağlı puan (0-100)"
          className="h-12 [appearance:textfield] px-1 text-center text-base [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <Button className="h-12 px-2 text-base" onClick={() => karar("onaylandi")} disabled={!!cikis}>
          <Check data-icon="inline-start" />
          Onayla
        </Button>
      </div>
      <p className="text-center text-xs text-muted-foreground">
        Onaylamak için kartı sağa, düzeltme istemek için sola kaydırın. Puan isteğe bağlıdır (0-100). Klavyede sağ ve
        sol ok tuşları da çalışır.
      </p>

      <Dialog open={notAcik} onOpenChange={setNotAcik}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Düzeltme iste</DialogTitle>
            <DialogDescription>{ust.ogrenciAdi} bu notu görecek ve ödevini yeniden gönderebilecek.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              duzeltmeGonder();
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="duzeltme-notu">Not</Label>
              <Textarea
                id="duzeltme-notu"
                value={not}
                onChange={(e) => {
                  setNot(e.target.value);
                  setNotHatasi(undefined);
                }}
                rows={3}
                maxLength={500}
                autoFocus
                className="text-base md:text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {HAZIR_NOTLAR.map((n) => (
                <Button
                  key={n}
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="h-auto py-1.5 whitespace-normal"
                  onClick={() => {
                    setNot(n);
                    setNotHatasi(undefined);
                  }}
                >
                  {n}
                </Button>
              ))}
            </div>
            <FormMesaji hata={notHatasi} />
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setNotAcik(false)}>
                Vazgeç
              </Button>
              <Button type="submit" variant="destructive">
                <MessageSquareWarning data-icon="inline-start" />
                Düzeltme iste
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {fotolar && fotolar.length > 0 && (
        <FotoGoruntuleyici
          fotolar={fotolar}
          alt={`${ust.ogrenciAdi} teslim fotoğrafı`}
          acikSayfa={goruntuleyici}
          onKapat={() => setGoruntuleyici(null)}
        />
      )}
      <GeriAlBildirimleri
        liste={geriAlinabilirler}
        sureMs={KARAR_BILDIRIM_GECIKMESI_MS}
        onGeriAl={geriAl}
        onKapat={(g) => bildirimiKaldir(g.kart.teslimId)}
      />
    </div>
  );
}

/** Yığında üstteki kartın altındaki kart: yalnızca görünüm, etkileşim yok. Fotoğrafları önceden yüklenmiş olur. */
function SiradakiKart({
  kart,
  fotolar,
  olcek,
  gecis,
}: {
  kart: IncelemeKarti;
  fotolar: string[] | null | undefined;
  olcek: number;
  gecis: string;
}) {
  const yukseklik =
    kart.fotoSayisi > 1 ? "h-[30dvh] max-h-[30rem] sm:h-[42dvh]" : "h-[36dvh] max-h-[34rem] sm:h-[50dvh]";
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 origin-top"
      style={{ transform: `scale(${olcek})`, transition: gecis }}
    >
      <Card className="h-full gap-4 overflow-hidden">
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <CardTitle className="truncate">{kart.ogrenciAdi}</CardTitle>
            {kart.odevEtiketi && <p className="text-sm font-medium break-words">{kart.odevEtiketi}</p>}
            <CardDescription>
              {kart.okulNo} · Gönderim: {tarihYaz(kart.gonderim)}
            </CardDescription>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            {kart.gec && <GecRozeti />}
            {kart.fotoSayisi > 1 && <Badge variant="secondary">{kart.fotoSayisi} sayfa</Badge>}
          </div>
        </CardHeader>
        <CardContent>
          {kart.fotoSayisi === 0 || fotolar?.length === 0 ? (
            <FotoYok metin="Fotoğraf saklama süresi dolduğu için silindi." />
          ) : fotolar === null ? (
            <FotoYok metin="Fotoğraf açılamadı." />
          ) : fotolar === undefined ? (
            <FotoIskeleti className={yukseklik} />
          ) : (
            <div className="overflow-hidden rounded-lg border bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element -- imzalı adres */}
              <img src={fotolar[0]} alt="" draggable={false} className={`w-full object-contain ${yukseklik}`} />
              {/* Diğer sayfalar da önbelleğe alınır; kart üste gelince bekletmez. */}
              {fotolar.slice(1).map((u) => (
                // eslint-disable-next-line @next/next/no-img-element -- yalnızca önbelleğe almak için, görünmez
                <img key={u} src={u} alt="" className="hidden" />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function FotoYok({ metin }: { metin: string }) {
  return (
    <div className="flex h-40 items-center justify-center gap-2 rounded-lg border border-dashed text-sm text-muted-foreground">
      <ImageOff className="size-4" aria-hidden />
      {metin}
    </div>
  );
}
