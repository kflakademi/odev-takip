import type { ReactNode } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

// Sayfa yükleme iskeletleri. Her parça gerçek bileşenin (SayfaBasligi, kart listeleri, tablolar,
// formlar) ölçülerini taklit eder; içerik gelince sayfa yerinden oynamaz.
// Temada `muted` sayfa zeminiyle aynı renk olduğundan iskelette kenarlık rengi kullanılır.

function I({ className = "" }: { className?: string }) {
  return <Skeleton className={`bg-border/70 ${className}`} />;
}

/** Ekran okuyuculara yüklendiğini bildiren kapsayıcı. */
export function Iskelet({ children }: { children: ReactNode }) {
  return (
    <div role="status" aria-busy="true" aria-label="Yükleniyor">
      {children}
      <span className="sr-only">Yükleniyor</span>
    </div>
  );
}

export function BaslikIskeleti({
  geri = false,
  eylem = 0,
  aciklama = true,
}: {
  geri?: boolean;
  eylem?: number;
  aciklama?: boolean;
}) {
  return (
    <div className="mb-6 space-y-3">
      {geri && <I className="h-4 w-24" />}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <I className="h-7 w-52" />
          {aciklama && <I className="h-4 w-72 max-w-full" />}
        </div>
        {eylem > 0 && (
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: eylem }, (_, i) => (
              <I key={i} className="h-8 w-28" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Ders ve ödev kartlarının listesi (öğrenci sayfaları). */
export function KartListesiIskeleti({ adet = 4 }: { adet?: number }) {
  return (
    <ul className="grid gap-3">
      {Array.from({ length: adet }, (_, i) => (
        <li key={i}>
          <Card>
            <CardHeader className="flex flex-row items-center gap-3">
              <div className="min-w-0 flex-1 space-y-2">
                <I className="h-5 w-3/5" />
                <I className="h-4 w-2/5" />
                <I className="h-5 w-24 rounded-full" />
              </div>
              <I className="size-5 shrink-0" />
            </CardHeader>
          </Card>
        </li>
      ))}
    </ul>
  );
}

/** Öğrenci ana sayfasındaki ders kutuları: her ekranda iki sütun. */
export function DersKutulariIskeleti({ adet = 4 }: { adet?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-3">
      {Array.from({ length: adet }, (_, i) => (
        <li key={i}>
          <Card className="gap-3 px-4">
            <div className="flex items-start justify-between">
              <I className="size-10 rounded-lg" />
              <I className="size-5" />
            </div>
            <div className="space-y-1.5">
              <I className="h-5 w-3/4" />
              <I className="h-4 w-1/3" />
            </div>
            <I className="h-5 w-20 rounded-full" />
          </Card>
        </li>
      ))}
    </ul>
  );
}

/** Öğretmen ana sayfasındaki ders/sınıf kartları. */
export function KartIzgarasiIskeleti({ adet = 4 }: { adet?: number }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: adet }, (_, i) => (
        <li key={i}>
          <Card className="h-full">
            <CardHeader className="space-y-2">
              <I className="h-5 w-1/2" />
              <I className="h-4 w-1/3" />
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between">
                <I className="h-3 w-20" />
                <I className="h-3 w-8" />
              </div>
              <I className="h-1.5 w-full rounded-full" />
              <div className="flex gap-2 pt-3">
                <I className="h-7 w-20" />
                <I className="h-7 w-24" />
              </div>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}

/** Tablo kartı; ilk sütun iki satırlı (ad + alt bilgi), son sütun buton. */
export function TabloIskeleti({
  satir = 5,
  sutun = 4,
  baslik = false,
  className = "",
}: {
  satir?: number;
  sutun?: number;
  baslik?: boolean;
  className?: string;
}) {
  return (
    <Card className={`gap-0 py-0 ${className}`}>
      {baslik && (
        <CardHeader className="space-y-2 py-4">
          <I className="h-5 w-40" />
          <I className="h-4 w-64 max-w-full" />
        </CardHeader>
      )}
      <div className="divide-y">
        <div className="flex items-center gap-4 px-3 py-3">
          {Array.from({ length: sutun }, (_, i) => (
            <I key={i} className={`h-4 ${i === 0 ? "w-24 flex-1 sm:flex-none" : i === sutun - 1 ? "ml-auto w-12" : "hidden w-20 sm:block"}`} />
          ))}
        </div>
        {Array.from({ length: satir }, (_, r) => (
          <div key={r} className="flex items-center gap-4 px-3 py-3">
            <div className="flex-1 space-y-1.5 sm:flex-none sm:basis-1/3">
              <I className="h-4 w-36 max-w-full" />
              <I className="h-3 w-20" />
            </div>
            {Array.from({ length: Math.max(0, sutun - 2) }, (_, c) => (
              <I key={c} className="hidden h-4 w-20 sm:block" />
            ))}
            <I className="ml-auto h-7 w-20" />
          </div>
        ))}
      </div>
    </Card>
  );
}

/** Başlıklı form kartı (ayarlar, ödev formu, yönetim formları). `alan` 0 ise yalnızca başlık ve düğme (ör. bildirim kartı). */
export function FormKartiIskeleti({ alan = 3, izgara = false }: { alan?: number; izgara?: boolean }) {
  return (
    <Card>
      <CardHeader className="space-y-2">
        <I className="h-5 w-36" />
        <I className="h-4 w-60 max-w-full" />
      </CardHeader>
      <CardContent className="space-y-4">
        {alan > 0 && (
          <div className={izgara ? "grid gap-4 sm:grid-cols-2" : "space-y-4"}>
            {Array.from({ length: alan }, (_, i) => (
              <div key={i} className="space-y-2">
                <I className="h-4 w-24" />
                <I className="h-10 w-full" />
              </div>
            ))}
          </div>
        )}
        <I className="h-9 w-32" />
      </CardContent>
    </Card>
  );
}

/** İdare genel bakışındaki dört sayı kartı. */
export function IstatistikIskeleti() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <Card key={i} className="gap-1">
          <CardHeader className="space-y-2">
            <I className="h-4 w-16" />
            <I className="h-7 w-12" />
          </CardHeader>
        </Card>
      ))}
    </div>
  );
}

/** Metin ve oran çubuğu içeren kart (ödev açıklaması, genel teslim oranı). */
export function DetayKartiIskeleti({ cubuk = false }: { cubuk?: boolean }) {
  return (
    <Card>
      <CardContent className="space-y-3">
        <I className="h-4 w-full" />
        <I className="h-4 w-4/5" />
        {cubuk && (
          <div className="space-y-2 pt-2">
            <div className="flex justify-between">
              <I className="h-3 w-24" />
              <I className="h-3 w-8" />
            </div>
            <I className="h-1.5 w-full rounded-full" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Filtre veya arama satırı (yan yana küçük butonlar). */
export function FiltreIskeleti({ adet = 4 }: { adet?: number }) {
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {Array.from({ length: adet }, (_, i) => (
        <I key={i} className="h-7 w-24" />
      ))}
    </div>
  );
}

/** Fotoğraf alanı yer tutucusu. */
export function FotoIskeleti({ className = "h-72" }: { className?: string }) {
  return <I className={`w-full rounded-lg ${className}`} />;
}

/** Yeni ödev formu: sınıf kutucukları ve diğer alanlar, gerçek formla aynı boyutlarda (telefon/tablette 44 px, geniş ekranda kompakt). */
export function OdevFormuIskeleti() {
  const alan = "h-11 w-full lg:h-9";
  return (
    <Card>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <div className="flex justify-between">
            <I className="h-3.5 w-16" />
            <I className="h-3 w-20" />
          </div>
          <I className="h-3 w-24" />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <I key={i} className="h-12 lg:h-10" />
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <I className="h-3.5 w-24" />
          <I className={alan} />
        </div>
        <div className="space-y-2">
          <I className="h-3.5 w-20" />
          <I className="h-28 w-full" />
        </div>
        <div className="space-y-2">
          <I className="h-3.5 w-36" />
          <I className={alan} />
          <I className="h-3 w-64 max-w-full" />
        </div>
        <div className="space-y-2">
          <I className="h-3.5 w-16" />
          <div className="flex flex-col gap-2 sm:flex-row">
            <I className={`${alan} sm:flex-1`} />
            <I className="h-11 w-full sm:w-36 lg:h-9" />
          </div>
        </div>
        <I className="h-11 w-full lg:h-9 lg:w-32" />
      </CardContent>
    </Card>
  );
}

/** Öğrenci takvimi: ay görünümü ve seçili günün ödevleri (geniş ekranda yan yana). */
export function TakvimIskeleti() {
  return (
    <div className="grid gap-4 lg:grid-cols-[22rem_1fr] lg:items-start">
      <Card>
        <CardContent className="space-y-3">
          <I className="mx-auto h-6 w-32" />
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: 35 }, (_, i) => (
              <I key={i} className="aspect-square" />
            ))}
          </div>
        </CardContent>
      </Card>
      <div className="space-y-3">
        <I className="h-6 w-48" />
        <KartListesiIskeleti adet={2} />
      </div>
    </div>
  );
}

/** Öğrenci ödev listesindeki dört durum seçeneği: telefonda 2x2, geniş ekranda tek satır. */
export function DurumSecenekleriIskeleti() {
  return (
    <div className="mb-4 grid grid-cols-2 gap-2 sm:flex">
      {Array.from({ length: 4 }, (_, i) => (
        <I key={i} className="h-10 sm:h-9 sm:w-28" />
      ))}
    </div>
  );
}
