"use client";

import { useActionState, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, FileText, Image as ImageIcon, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormMesaji } from "@/components/shared/form-mesaji";
import { TarihSaatSecici } from "@/components/shared/tarih-saat-secici";
import { VARSAYILAN_FOTO } from "@/lib/storage/sinirlar";
import { tarihYaz, yerelTarihtenIso } from "@/lib/tarih";
import { cn, boyutYaz } from "@/lib/utils";
import { odevOlusturAction } from "../actions";
import { EkSecici, type SeciliEk } from "./ek-secici";
import { FotoSayisiKartlari } from "./foto-sayisi-kartlari";
import { GecTeslimAnahtari } from "./gec-teslim-anahtari";
import { SinifSecici, type SinifSecenegi } from "./sinif-secici";

// Telefon ve tablette 44 px yükseklik ve 16 px yazı (dokunması kolay, iOS otomatik yakınlaştırmaz);
// geniş ekranda (lg) kompakt boyut.
const ALAN = "h-11 text-base md:text-base lg:h-9 lg:text-sm";

const ADIMLAR = [
  { baslik: "Sınıflar", aciklama: "Ödevi hangi sınıflara vereceğinizi seçin." },
  { baslik: "Ödev", aciklama: "Öğrencilerin göreceği başlık ve açıklama." },
  { baslik: "Fotoğraf", aciklama: "Öğrenci en fazla kaç sayfa fotoğrafı gönderebilsin?" },
  { baslik: "Son tarih", aciklama: "Bu tarih ve saatten sonra teslim alınmaz." },
  { baslik: "Dosyalar", aciklama: "İsteğe bağlı: yönerge fotoğrafı veya PDF ekleyin." },
  { baslik: "Özet", aciklama: "Bilgileri kontrol edip ödevi yayınlayın." },
] as const;
const SON = ADIMLAR.length - 1;

/**
 * Yeni ödev, adım adım: sınıflar → başlık ve açıklama → fotoğraf sayısı → son tarih → dosyalar → özet.
 * Bütün adımlar formda kalır (yalnızca görünen değişir), böylece geri dönünce girilenler kaybolmaz;
 * ödev son adımdaki "Ödevi yayınla" ile tek seferde gönderilir.
 */
export function OdevFormu({
  atamalar,
  varsayilanAtama,
  varsayilanSonTarih,
}: {
  atamalar: SinifSecenegi[];
  varsayilanAtama?: string;
  varsayilanSonTarih: string;
}) {
  const [durum, eylem, bekliyor] = useActionState(odevOlusturAction, undefined);
  const form = useRef<HTMLFormElement>(null);
  const [adim, setAdim] = useState(0);
  const [adimHatasi, setAdimHatasi] = useState<string>();
  // Tek sınıfa ders veren öğretmende o sınıf baştan seçili gelir.
  const [secili, setSecili] = useState<Set<string>>(
    () =>
      new Set(
        varsayilanAtama && atamalar.some((a) => a.deger === varsayilanAtama)
          ? [varsayilanAtama]
          : atamalar.length === 1
            ? [atamalar[0].deger]
            : [],
      ),
  );
  const [baslik, setBaslik] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [maksFoto, setMaksFoto] = useState(VARSAYILAN_FOTO);
  const [sonTarih, setSonTarih] = useState(varsayilanSonTarih);
  const [ekler, setEkler] = useState<SeciliEk[]>([]);
  const [gecTeslim, setGecTeslim] = useState(false);
  const sayi = secili.size;

  /** Formdaki son tarih (takvim bileşeni değeri gizli alanda tutar). */
  const formSonTarihi = () => String(new FormData(form.current!).get("sonTarih") ?? "");

  /** Adımın girdisini denetler; sorun varsa mesajını döner. */
  function adimSorunu(i: number): string | undefined {
    if (i === 0 && sayi === 0) return "Ödevin verileceği en az bir sınıf seçin.";
    if (i === 1 && !baslik.trim()) return "Ödev başlığını yazın.";
    if (i === 3) {
      const deger = formSonTarihi();
      if (!deger || new Date(yerelTarihtenIso(deger)).getTime() <= Date.now()) {
        return "Son tarih geçmiş bir zaman olamaz. İleri bir tarih ve saat seçin.";
      }
    }
  }

  function git(hedef: number) {
    setAdimHatasi(undefined);
    setAdim(hedef);
    // Telefonda yeni adımın başı görünsün.
    form.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function devam() {
    const sorun = adimSorunu(adim);
    if (sorun) return setAdimHatasi(sorun);
    if (adim === 3) setSonTarih(formSonTarihi());
    git(adim + 1);
  }

  // Seçilen dosyalar (fotoğraflar tarayıcıda küçültülmüş hâliyle) gönderimde forma eklenir.
  const gonder = (fd: FormData) => {
    ekler.forEach((e) => fd.append("ek", e.blob, e.ad));
    eylem(fd);
  };

  const seciliSiniflar = atamalar.filter((a) => secili.has(a.deger));

  return (
    <form
      ref={form}
      action={gonder}
      className="scroll-mt-20 space-y-5"
      onKeyDown={(e) => {
        // Ara adımlarda Enter formu göndermez, sonraki adıma geçer (açıklama alanında satır başı olarak kalır).
        if (e.key === "Enter" && adim < SON && !(e.target instanceof HTMLTextAreaElement)) {
          e.preventDefault();
          devam();
        }
      }}
    >
      <AdimGostergesi adim={adim} />

      <div>
        <h2 className="text-lg font-semibold">{ADIMLAR[adim].baslik}</h2>
        <p className="text-sm text-muted-foreground">{ADIMLAR[adim].aciklama}</p>
      </div>

      {/* 1. Sınıflar */}
      <fieldset className={cn("min-w-0 space-y-2", adim !== 0 && "hidden")}>
        <div className="flex items-baseline justify-end gap-2">
          <legend className="sr-only">Sınıflar</legend>
          <span className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
            {sayi === 0 ? "Sınıf seçin" : `${sayi} sınıf seçildi`}
          </span>
        </div>
        <SinifSecici secenekler={atamalar} secili={secili} onDegis={setSecili} />
        <p className="text-xs text-muted-foreground">
          Birden fazla sınıf seçerseniz her sınıfa ayrı ödev verilir; teslimler ayrı izlenir.
        </p>
      </fieldset>

      {/* 2. Başlık ve açıklama */}
      <div className={cn("space-y-4", adim !== 1 && "hidden")}>
        <div className="space-y-2">
          <Label htmlFor="baslik">Başlık</Label>
          <Input
            id="baslik"
            name="baslik"
            value={baslik}
            onChange={(e) => setBaslik(e.target.value)}
            maxLength={200}
            placeholder="ör. Sayfa 45-50 soruları"
            className={ALAN}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="aciklama">
            Açıklama <span className="font-normal text-muted-foreground">(isteğe bağlı)</span>
          </Label>
          <Textarea
            id="aciklama"
            name="aciklama"
            value={aciklama}
            onChange={(e) => setAciklama(e.target.value)}
            rows={5}
            maxLength={2000}
            placeholder="Öğrencilere not"
            className="min-h-32 text-base md:text-base lg:text-sm"
          />
        </div>
      </div>

      {/* 3. Fotoğraf sayısı */}
      <div className={cn("space-y-3", adim !== 2 && "hidden")}>
        <FotoSayisiKartlari deger={maksFoto} onDegis={setMaksFoto} />
        <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
          Öğrenci bu ödev için <span className="font-medium text-foreground">en fazla {maksFoto} sayfa</span> fotoğrafı
          gönderebilir. Daha az sayfa göndermesi de mümkündür.
        </p>
      </div>

      {/* 4. Son tarih */}
      <div className={cn("space-y-4", adim !== 3 && "hidden")}>
        <div className="space-y-2">
          <Label htmlFor="sonTarih">Son tarih ve saat</Label>
          <TarihSaatSecici id="sonTarih" name="sonTarih" varsayilan={varsayilanSonTarih} />
        </div>
        <GecTeslimAnahtari id="gecTeslim" acik={gecTeslim} onDegis={setGecTeslim} />
      </div>

      {/* 5. Dosyalar */}
      <div className={cn(adim !== 4 && "hidden")}>
        <EkSecici ekler={ekler} onDegis={setEkler} baslikGizli />
      </div>

      {/* 6. Özet */}
      {adim === SON && (
        <dl className="divide-y rounded-lg border">
          <OzetSatiri etiket="Sınıflar" onDuzenle={() => git(0)}>
            <ul className="flex flex-wrap gap-1.5">
              {seciliSiniflar.map((s) => (
                <li key={s.deger} className="rounded-md bg-muted px-2 py-0.5 text-sm">
                  {s.sinifAdi} <span className="text-muted-foreground">· {s.dersAdi}</span>
                </li>
              ))}
            </ul>
          </OzetSatiri>
          <OzetSatiri etiket="Ödev" onDuzenle={() => git(1)}>
            <p className="font-medium break-words">{baslik.trim()}</p>
            <p className="text-sm break-words whitespace-pre-line text-muted-foreground">
              {aciklama.trim() || "Açıklama yok"}
            </p>
          </OzetSatiri>
          <OzetSatiri etiket="Fotoğraf" onDuzenle={() => git(2)}>
            En fazla {maksFoto} sayfa
          </OzetSatiri>
          <OzetSatiri etiket="Son tarih" onDuzenle={() => git(3)}>
            {tarihYaz(yerelTarihtenIso(sonTarih))}
            <p className="text-xs text-muted-foreground">
              {gecTeslim ? "Geç teslim açık: süre geçince de gönderilebilir." : "Süre geçince teslim alınmaz."}
            </p>
          </OzetSatiri>
          <OzetSatiri etiket="Dosyalar" onDuzenle={() => git(4)}>
            {ekler.length === 0 ? (
              <span className="text-muted-foreground">Dosya eklenmedi</span>
            ) : (
              <ul className="space-y-1">
                {ekler.map((e) => (
                  <li key={e.id} className="flex min-w-0 items-center gap-2 text-sm">
                    {e.tur === "pdf" ? (
                      <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    ) : (
                      <ImageIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    )}
                    <span className="truncate">{e.ad}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{boyutYaz(e.blob.size)}</span>
                  </li>
                ))}
              </ul>
            )}
          </OzetSatiri>
        </dl>
      )}

      <FormMesaji hata={adimHatasi ?? (adim === SON ? durum?.hata : undefined)} />

      <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-between">
        {adim > 0 ? (
          <Button type="button" variant="outline" className={ALAN} onClick={() => git(adim - 1)} disabled={bekliyor}>
            <ArrowLeft data-icon="inline-start" />
            Geri
          </Button>
        ) : (
          <span className="hidden sm:block" />
        )}
        {adim < SON ? (
          // Ayrı anahtarlar: "Devam et"e basılınca aynı düğme "Yayınla"ya dönüşüp formu göndermesin.
          <Button key="devam" type="button" className={ALAN} onClick={devam}>
            {adim === 4 && ekler.length === 0 ? "Dosya eklemeden devam et" : "Devam et"}
            <ArrowRight data-icon="inline-end" />
          </Button>
        ) : (
          <Button key="yayinla" type="submit" className={ALAN} disabled={bekliyor}>
            <Send data-icon="inline-start" />
            {bekliyor ? "Yayınlanıyor..." : sayi > 1 ? `Ödevi ${sayi} sınıfta yayınla` : "Ödevi yayınla"}
          </Button>
        )}
      </div>
    </form>
  );
}

/** Üstte adım çubuğu: telefonda "Adım 2 / 6" ve ilerleme, geniş ekranda adım adları da görünür. */
function AdimGostergesi({ adim }: { adim: number }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-muted-foreground sm:hidden">
        <span>
          Adım <span className="font-medium text-foreground tabular-nums">{adim + 1}</span> / {ADIMLAR.length}
        </span>
        <span>{ADIMLAR[adim].baslik}</span>
      </div>
      <ol className="grid grid-cols-6 gap-1.5" aria-label="Adımlar">
        {ADIMLAR.map((a, i) => (
          <li key={a.baslik} aria-current={i === adim ? "step" : undefined} className="space-y-1.5">
            <span
              className={cn(
                "block h-1.5 rounded-full transition-colors",
                i < adim ? "bg-primary" : i === adim ? "bg-primary/70" : "bg-muted-foreground/20",
              )}
            />
            <span
              className={cn(
                "hidden items-center gap-1 text-xs sm:flex",
                i === adim ? "font-medium text-foreground" : "text-muted-foreground",
              )}
            >
              {i < adim && <Check className="size-3 text-primary" aria-hidden />}
              {a.baslik}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function OzetSatiri({
  etiket,
  onDuzenle,
  children,
}: {
  etiket: string;
  onDuzenle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 px-3 py-3">
      <div className="min-w-0 flex-1 space-y-1">
        <dt className="text-xs font-medium text-muted-foreground">{etiket}</dt>
        <dd className="min-w-0 text-sm">{children}</dd>
      </div>
      <Button type="button" variant="ghost" size="sm" className="shrink-0" onClick={onDuzenle}>
        Değiştir
      </Button>
    </div>
  );
}
