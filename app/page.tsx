import Image from "next/image";
import Link from "next/link";
import { ChevronRight, GraduationCap, School } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const SECENEKLER = [
  {
    href: "/giris/ogrenci",
    ikon: GraduationCap,
    baslik: "Öğrenci",
    aciklama: "Okul numaranla giriş yap, ödevlerini yükle.",
  },
  {
    href: "/giris/personel",
    ikon: School,
    baslik: "Öğretmen / İdare",
    aciklama: "Kullanıcı adı ve şifre ile giriş yapın.",
  },
];

export default function AnaSayfa() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-4 py-12">
      <div className="kareli-zemin" aria-hidden />
      <div className="space-y-2 text-center">
        <Image src="/logo.png" alt="Keşan Fen Lisesi logosu" width={64} height={64} className="mx-auto size-16" priority />
        <h1 className="text-2xl font-semibold tracking-tight">KFL Ödev Takip</h1>
        <p className="text-sm text-muted-foreground">Devam etmek için giriş türünü seçin.</p>
      </div>
      <nav className="grid gap-3" aria-label="Giriş türü">
        {SECENEKLER.map(({ href, ikon: Ikon, baslik, aciklama }) => (
          <Link key={href} href={href} className="group rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <Card className="transition-colors group-hover:bg-accent/40">
              <CardHeader className="flex flex-row items-center gap-4">
                <div className="rounded-lg bg-accent p-2.5 text-accent-foreground">
                  <Ikon className="size-6" aria-hidden />
                </div>
                <div className="flex-1 space-y-1">
                  <CardTitle>{baslik}</CardTitle>
                  <CardDescription>{aciklama}</CardDescription>
                </div>
                <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
              </CardHeader>
            </Card>
          </Link>
        ))}
      </nav>
    </main>
  );
}
