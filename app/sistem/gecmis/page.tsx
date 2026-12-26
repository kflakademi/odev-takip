import type { Metadata } from "next";
import Link from "next/link";
import { History, LogIn } from "lucide-react";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { GirisGecmisiIcerigi } from "@/features/auth/components/giris-gecmisi-icerigi";
import { GecmisIcerigi } from "@/features/gecmis/components/gecmis-icerigi";
import { personelGerekli } from "@/lib/auth/guard";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Geçmiş" };

const TABAN = "/sistem/gecmis";

const SEKMELER = [
  {
    deger: "islem",
    etiket: "İşlem geçmişi",
    ikon: History,
    aciklama:
      "Şifre işlemleri, öğrenci, öğretmen, sınıf, atama ve ödev değişiklikleri, ödev gönderimleri ve öğretmen kararları. Kayıtlar bir yıl saklanır.",
  },
  {
    deger: "giris",
    etiket: "Giriş geçmişi",
    ikon: LogIn,
    aciklama: "Başarılı girişler: kim, ne zaman, hangi cihazdan. Kayıtlar 90 gün saklanır.",
  },
] as const;

/** Sistem panelinde işlem geçmişi ve giriş geçmişi tek sayfada; üstteki sekmeyle aralarında geçilir. */
export default async function GecmisSayfasi(props: PageProps<"/sistem/gecmis">) {
  const sp = await props.searchParams;
  await personelGerekli("sistem");
  const sekme = SEKMELER.find((s) => s.deger === sp.sekme) ?? SEKMELER[0];

  return (
    <>
      <SayfaBasligi baslik="Geçmiş" aciklama={sekme.aciklama} geri={{ href: "/sistem", etiket: "Sistem durumu" }} />
      <nav aria-label="Geçmiş türü" className="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 sm:inline-grid">
        {SEKMELER.map((s) => {
          const aktif = s.deger === sekme.deger;
          return (
            <Link
              key={s.deger}
              href={s.deger === "islem" ? TABAN : `${TABAN}?sekme=${s.deger}`}
              aria-current={aktif ? "page" : undefined}
              className={cn(
                "flex h-9 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                aktif ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <s.ikon className="size-4 shrink-0" aria-hidden />
              {s.etiket}
            </Link>
          );
        })}
      </nav>
      {sekme.deger === "giris" ? (
        <GirisGecmisiIcerigi taban={TABAN} sabit={{ sekme: "giris" }} sp={sp} />
      ) : (
        <GecmisIcerigi taban={TABAN} sp={sp} />
      )}
    </>
  );
}
