"use client";

import { useState, useTransition } from "react";
import { Bell, BellOff, BellRing, CircleCheck, LoaderCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FormMesaji } from "@/components/shared/form-mesaji";
import type { FormDurumu } from "@/lib/validations";
import { denemeBildirimiAction } from "../actions";
import { useBildirim } from "./use-bildirim";

const ACIKLAMA = {
  ogrenci: "Yeni ödev verildiğinde, öğretmenin ödevini onayladığında veya düzeltme istediğinde ve son gün yaklaştığında bu cihaza bildirim gelir.",
  ogretmen: "Ödevlerinize yeni teslim geldiğinde bu cihaza bildirim gelir; bildirime dokununca kaydırarak inceleme açılır.",
};

function Bilgi({ children }: { children: React.ReactNode }) {
  return <div className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">{children}</div>;
}

/** Ayarlar sayfasındaki bildirim kartı: bu cihaz için bildirimleri açar, kapatır ve dener. */
export function BildirimAyari({ rol }: { rol: "ogrenci" | "ogretmen" }) {
  const { durum, mesgul, hata, ac, kapat } = useBildirim();
  const [deneme, setDeneme] = useState<FormDurumu>();
  const [deneniyor, denemeBaslat] = useTransition();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="size-4" aria-hidden />
          Bildirimler
        </CardTitle>
        <CardDescription>{ACIKLAMA[rol]}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {durum === "yukleniyor" && <Skeleton className="h-11 w-full bg-border/70 sm:w-48" />}

        {durum === "kapali-sistem" && <Bilgi>Bildirimler henüz okul tarafından etkinleştirilmedi.</Bilgi>}

        {durum === "desteklenmiyor" && (
          <Bilgi>
            Bu tarayıcı bildirimleri desteklemiyor. Chrome, Edge, Firefox veya Safari&apos;nin güncel sürümünü deneyin.
          </Bilgi>
        )}

        {durum === "ana-ekran-gerekli" && (
          <Bilgi>
            <p className="mb-2 font-medium text-foreground">iPhone ve iPad&apos;de bildirim almak için:</p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>Safari&apos;de alttaki Paylaş düğmesine dokunun.</li>
              <li>&quot;Ana Ekrana Ekle&quot; seçeneğini seçin.</li>
              <li>Ana ekrandaki KFL Ödev simgesinden açıp giriş yapın ve bu sayfadan bildirimleri açın.</li>
            </ol>
          </Bilgi>
        )}

        {durum === "reddedildi" && (
          <Bilgi>
            Bu tarayıcıda bildirim izni reddedilmiş. Adres çubuğundaki site ayarlarından bildirimlere izin verip sayfayı
            yenileyin.
          </Bilgi>
        )}

        {durum === "kapali" && (
          <Button className="h-11 w-full text-base sm:w-auto" onClick={ac} disabled={mesgul}>
            {mesgul ? <LoaderCircle className="animate-spin" data-icon="inline-start" /> : <BellRing data-icon="inline-start" />}
            Bildirimleri aç
          </Button>
        )}

        {durum === "acik" && (
          <>
            <p className="flex items-center gap-2 text-sm">
              <CircleCheck className="size-4 text-primary" aria-hidden />
              Bu cihazda bildirimler açık.
            </p>
            <div className="grid gap-2 sm:flex">
              <Button
                variant="outline"
                className="h-11 text-base sm:h-9 sm:text-sm"
                disabled={mesgul || deneniyor}
                onClick={() => denemeBaslat(async () => setDeneme(await denemeBildirimiAction()))}
              >
                {deneniyor ? <LoaderCircle className="animate-spin" data-icon="inline-start" /> : <Send data-icon="inline-start" />}
                Deneme bildirimi gönder
              </Button>
              <Button
                variant="ghost"
                className="h-11 text-base sm:h-9 sm:text-sm"
                disabled={mesgul}
                onClick={() => {
                  setDeneme(undefined);
                  kapat();
                }}
              >
                <BellOff data-icon="inline-start" />
                Bu cihazda kapat
              </Button>
            </div>
          </>
        )}

        <FormMesaji hata={hata ?? deneme?.hata} mesaj={deneme?.mesaj} />
      </CardContent>
    </Card>
  );
}
