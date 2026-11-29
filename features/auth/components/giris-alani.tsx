import { Skeleton } from "@/components/ui/skeleton";
import { turnstileIstemciAyari } from "@/lib/turnstile";
import { OgrenciGirisFormu } from "./ogrenci-giris-formu";
import { PersonelGirisFormu } from "./personel-giris-formu";

// Giriş formları güvenlik doğrulaması ayarını (sistem panelinden açılıp kapatılır) sunucudan alır.
// Sayfalarda Suspense içinde kullanılır; ayar gelene kadar GirisFormuIskeleti görünür.

export async function PersonelGirisAlani() {
  return <PersonelGirisFormu turnstile={await turnstileIstemciAyari()} />;
}

export async function OgrenciGirisAlani() {
  return <OgrenciGirisFormu turnstile={await turnstileIstemciAyari()} />;
}

export function GirisFormuIskeleti({ alan = 2 }: { alan?: number }) {
  const i = "bg-border/70";
  return (
    <div className="space-y-5" role="status" aria-label="Yükleniyor">
      {Array.from({ length: alan }, (_, k) => (
        <div key={k} className="space-y-2">
          <Skeleton className={`h-3.5 w-24 ${i}`} />
          <Skeleton className={`h-11 w-full ${i}`} />
        </div>
      ))}
      <Skeleton className={`h-11 w-full ${i}`} />
    </div>
  );
}
