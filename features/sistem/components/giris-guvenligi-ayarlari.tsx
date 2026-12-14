"use client";

import { useActionState, useState, useTransition } from "react";
import { SifreGirdisi } from "@/components/shared/sifre-girdisi";
import { LoaderCircle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { FormMesaji } from "@/components/shared/form-mesaji";
import { TurnstileKutusu } from "@/components/shared/turnstile-kutusu";
import type { FormDurumu } from "@/lib/validations";
import { girisSiniriAyarlaAction, turnstileAcikAyarlaAction, turnstileAnahtarKaydetAction } from "../actions";

const SECICI = "w-full text-base data-[size=default]:h-11 sm:text-sm sm:data-[size=default]:h-9";

/** Deneme hakkı ve kilit süresi; "Kaydet" ile uygulanır. */
export function DenemeSiniriAyari({
  deneme,
  sureDk,
  denemeSecenekleri,
  sureSecenekleri,
}: {
  deneme: number;
  sureDk: number;
  denemeSecenekleri: readonly number[];
  sureSecenekleri: readonly number[];
}) {
  const [secDeneme, setSecDeneme] = useState(String(deneme));
  const [secSure, setSecSure] = useState(String(sureDk));
  const [sonuc, setSonuc] = useState<FormDurumu>();
  const [bekliyor, baslat] = useTransition();
  const degisti = secDeneme !== String(deneme) || secSure !== String(sureDk);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="deneme-hakki">Deneme hakkı</Label>
          <Select value={secDeneme} onValueChange={setSecDeneme}>
            <SelectTrigger id="deneme-hakki" className={SECICI}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {denemeSecenekleri.map((n) => (
                <SelectItem key={n} value={String(n)} className="py-2.5 text-base sm:py-1.5 sm:text-sm">
                  {n} hatalı deneme
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="kilit-suresi">Kilit süresi</Label>
          <Select value={secSure} onValueChange={setSecSure}>
            <SelectTrigger id="kilit-suresi" className={SECICI}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sureSecenekleri.map((n) => (
                <SelectItem key={n} value={String(n)} className="py-2.5 text-base sm:py-1.5 sm:text-sm">
                  {n} dakika
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <FormMesaji hata={sonuc?.hata} mesaj={sonuc?.mesaj} />
      <Button
        className="h-11 w-full text-base sm:h-9 sm:w-auto sm:text-sm"
        disabled={bekliyor || !degisti}
        onClick={() => {
          setSonuc(undefined);
          baslat(async () =>
            setSonuc(
              await girisSiniriAyarlaAction(Number(secDeneme), Number(secSure)).catch(() => ({
                hata: "Bağlantı hatası, kaydedilemedi.",
              })),
            ),
          );
        }}
      >
        {bekliyor && <LoaderCircle className="animate-spin" data-icon="inline-start" />}
        Kaydet
      </Button>
    </div>
  );
}

/**
 * Turnstile: açma/kapama ve anahtar değiştirme. Yeni anahtarlar, yeni site anahtarıyla açılan kutu onaylanıp
 * sunucu tarafından doğrulanmadan kaydedilmez. Gizli anahtar sayfaya gelmez; yalnızca son 4 hanesi gösterilir.
 */
export function TurnstileAyari({
  acik,
  siteKey,
  gizliSon4,
  gelistirme,
}: {
  acik: boolean;
  siteKey: string;
  gizliSon4: string;
  /** Geliştirme ortamında .env.local'daki test anahtarları kullanılır. */
  gelistirme: boolean;
}) {
  const anahtarVar = Boolean(siteKey && gizliSon4);
  const [secili, setSecili] = useState(acik);
  const [anahtarSonuc, setAnahtarSonuc] = useState<FormDurumu>();
  const [degisiyor, baslat] = useTransition();

  const [yeniSite, setYeniSite] = useState(siteKey);
  const [testSite, setTestSite] = useState<string | null>(null);
  const [dogrulandi, setDogrulandi] = useState(false);
  const [durum, gonder, kaydediliyor] = useActionState(async (onceki: FormDurumu, fd: FormData) => {
    const s = await turnstileAnahtarKaydetAction(onceki, fd);
    if (s?.tamam) setTestSite(null);
    return s;
  }, undefined);

  function anahtarDegistir(yeni: boolean) {
    setSecili(yeni);
    setAnahtarSonuc(undefined);
    baslat(async () => {
      const s = await turnstileAcikAyarlaAction(yeni).catch(() => ({ hata: "Bağlantı hatası, kaydedilemedi." }));
      if (s?.hata) setSecili(!yeni);
      setAnahtarSonuc(s);
    });
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
          <div className="space-y-0.5">
            <Label htmlFor="turnstile-acik" className="text-sm">
              Giriş doğrulaması
            </Label>
            <p className="text-xs text-muted-foreground">
              Açıkken öğrenci ve personel girişinde Cloudflare güvenlik kutusu çıkar; çoğu kullanıcı tek dokunuşla veya
              hiç fark etmeden geçer.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {degisiyor && <LoaderCircle className="size-4 animate-spin text-muted-foreground" aria-label="Kaydediliyor" />}
            <Switch
              id="turnstile-acik"
              checked={secili}
              onCheckedChange={anahtarDegistir}
              disabled={degisiyor || (!anahtarVar && !secili)}
            />
          </div>
        </div>
        {!anahtarVar && <p className="text-xs text-muted-foreground">Açabilmek için önce aşağıdan anahtarları doğrulayıp kaydedin.</p>}
        <FormMesaji hata={anahtarSonuc?.hata} />
      </div>

      <form action={gonder} className="space-y-4">
        <p className="text-sm font-medium">Anahtarlar</p>
        {gelistirme && (
          <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
            Geliştirme ortamı: girişlerde .env.local içindeki Cloudflare test anahtarları kullanılıyor.
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="turnstile-site">Site anahtarı</Label>
            <Input
              id="turnstile-site"
              name="siteKey"
              value={yeniSite}
              onChange={(e) => {
                setYeniSite(e.target.value.trim());
                setTestSite(null);
              }}
              autoComplete="off"
              spellCheck={false}
              className="h-11 font-mono text-base sm:text-sm"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="turnstile-gizli">Gizli anahtar</Label>
            <SifreGirdisi
              id="turnstile-gizli"
              name="secretKey"
              autoComplete="new-password"
              placeholder={gizliSon4 ? `Kayıtlı: ....${gizliSon4}` : "Gizli anahtar"}
              className="h-11 font-mono text-base sm:text-sm"
            />
            <p className="text-xs text-muted-foreground">Değiştirmeyecekseniz boş bırakın.</p>
          </div>
        </div>

        {testSite ? (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">Kutunun onaylanmasını bekleyin, ardından kaydedin.</p>
            <TurnstileKutusu key={testSite} siteKey={testSite} sifirla={durum} onHazir={setDogrulandi} />
          </div>
        ) : null}

        <FormMesaji hata={durum?.hata} mesaj={durum?.mesaj} />
        <div className="flex flex-wrap gap-2">
          {!testSite ? (
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full text-base sm:h-9 sm:w-auto sm:text-sm"
              disabled={!yeniSite}
              onClick={() => {
                setDogrulandi(false);
                setTestSite(yeniSite);
              }}
            >
              <ShieldCheck data-icon="inline-start" />
              Anahtarları doğrula
            </Button>
          ) : (
            <Button
              type="submit"
              className="h-11 w-full text-base sm:h-9 sm:w-auto sm:text-sm"
              disabled={kaydediliyor || !dogrulandi}
            >
              {kaydediliyor && <LoaderCircle className="animate-spin" data-icon="inline-start" />}
              Doğrulandıysa kaydet
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
