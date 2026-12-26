import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { LogOut, UserRound, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { sistemAyarlari } from "@/lib/ayarlar";
import { mevcutOgrenci, mevcutPersonel } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Bakım çalışması", robots: { index: false } };

const VARSAYILAN_MESAJ =
  "Sistem şu anda geçici olarak bakımdadır. Kısa süre içinde yeniden hizmetinizde olacağız. Anlayışınız için teşekkür ederiz.";

/** Sistem panelinde özel bir bakım mesajı yazıldıysa o gösterilir. */
async function BakimMesaji() {
  const { bakim } = await sistemAyarlari();
  return <Mesaj metin={bakim.mesaj.trim() || VARSAYILAN_MESAJ} />;
}

const ROL_ADI = { ogretmen: "Öğretmen", idare: "İdare", sistem: "Sistem yöneticisi" } as const;

/**
 * Bakım sırasında giriş yapmış biri (ör. idare) bu ekranda kalmasın: kim olarak girildiği yazılır ve
 * çıkış yapılabilir. Çıkış /cikis adresinden yapılır; bu adres bakımda da açıktır.
 */
async function OturumBilgisi() {
  const [personel, ogrenci] = await Promise.all([mevcutPersonel(), mevcutOgrenci()]);
  const kim = personel
    ? { ad: personel.ad_soyad, rol: ROL_ADI[personel.rol], cikis: "/cikis?hedef=personel" }
    : ogrenci
      ? { ad: `${ogrenci.ad} ${ogrenci.soyad}`, rol: "Öğrenci", cikis: "/cikis" }
      : null;
  if (!kim) return null;
  return (
    <div className="w-full space-y-3 rounded-lg bg-muted p-3 text-left">
      <p className="flex items-start gap-2 text-sm">
        <UserRound className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span>
          <span className="font-medium">{kim.ad}</span> ({kim.rol}) olarak giriş yaptınız. Bakım bitince paneliniz açılır.
        </span>
      </p>
      <Button asChild variant="outline" className="h-11 w-full text-base sm:h-9 sm:text-sm">
        <Link href={kim.cikis} prefetch={false}>
          <LogOut data-icon="inline-start" />
          Çıkış yap
        </Link>
      </Button>
    </div>
  );
}

function Mesaj({ metin }: { metin: string }) {
  return <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">{metin}</p>;
}

/** Bakım modunda her adres bu sayfayı gösterir; yönlendirmeyi proxy.ts yapar. */
export default function BakimSayfasi() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md text-center">
        <CardContent className="flex flex-col items-center gap-4 py-6">
          <div className="flex items-center gap-2 font-semibold">
            <Image src="/logo.png" alt="" width={24} height={24} className="size-6" priority />
            KFL Ödev Takip
          </div>
          <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Wrench className="size-7" aria-hidden />
          </span>
          <div className="space-y-2">
            <h1 className="text-xl font-semibold tracking-tight">Bakım çalışması</h1>
            <Suspense fallback={<Mesaj metin={VARSAYILAN_MESAJ} />}>
              <BakimMesaji />
            </Suspense>
          </div>
          <p className="text-xs text-muted-foreground">Ödevlerin ve teslimlerin güvende, hiçbir veri kaybolmayacak.</p>
          <Suspense fallback={null}>
            <OturumBilgisi />
          </Suspense>
          <Link href="/giris/personel" className="text-xs text-muted-foreground/70 underline-offset-4 hover:underline">
            Sistem yöneticisi girişi
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
