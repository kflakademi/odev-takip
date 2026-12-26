import Link from "next/link";
import { ChevronRight, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BosDurum } from "@/components/shared/bos-durum";
import type { Rol } from "@/lib/db/types";
import { girisGecmisi } from "../giris-gecmisi";
import { GirisListesi, ROL_ETIKETI } from "./giris-listesi";

const ROLLER = Object.keys(ROL_ETIKETI) as Rol[];

/**
 * Giriş geçmişi listesi (rol süzgeci ve sayfalama), sayfa başlığı olmadan; sistem panelinin Geçmiş sayfasında
 * kullanılır. Yetki kontrolü sayfada yapılır.
 */
export async function GirisGecmisiIcerigi({
  taban,
  sabit = {},
  sp,
}: {
  taban: string;
  /** Her bağlantıda korunacak parametreler (ör. sekme). */
  sabit?: Record<string, string>;
  sp: Record<string, string | string[] | undefined>;
}) {
  const adres = (rol?: Rol, once?: string) => {
    const q = new URLSearchParams(sabit);
    if (rol) q.set("rol", rol);
    if (once) q.set("once", once);
    const s = q.toString();
    return s ? `${taban}?${s}` : taban;
  };
  const rol = ROLLER.find((r) => r === sp.rol);
  const once = typeof sp.once === "string" && !Number.isNaN(Date.parse(sp.once)) ? sp.once : undefined;
  const { kayitlar, sonraki } = await girisGecmisi({ rol, once });

  return (
    <>
      <nav className="mb-4 flex flex-wrap gap-2" aria-label="Rol">
        <Button asChild size="sm" variant={!rol ? "secondary" : "ghost"}>
          <Link href={adres()}>Tümü</Link>
        </Button>
        {ROLLER.map((r) => (
          <Button key={r} asChild size="sm" variant={rol === r ? "secondary" : "ghost"}>
            <Link href={adres(r)}>{ROL_ETIKETI[r]}</Link>
          </Button>
        ))}
      </nav>

      {kayitlar.length === 0 ? (
        <BosDurum
          ikon={LogIn}
          baslik={once ? "Daha eski kayıt yok" : "Henüz kayıt yok"}
          aciklama={once ? undefined : "Başarılı girişler burada listelenecek."}
        />
      ) : (
        <GirisListesi kayitlar={kayitlar} />
      )}

      {(sonraki || once) && (
        <div className="mt-4 flex flex-wrap justify-between gap-2">
          {once ? (
            <Button asChild variant="ghost">
              <Link href={adres(rol)}>En yeni kayıtlara dön</Link>
            </Button>
          ) : (
            <span />
          )}
          {sonraki && (
            <Button asChild variant="outline">
              <Link href={adres(rol, sonraki)}>
                Daha eski kayıtlar
                <ChevronRight data-icon="inline-end" />
              </Link>
            </Button>
          )}
        </div>
      )}
    </>
  );
}
