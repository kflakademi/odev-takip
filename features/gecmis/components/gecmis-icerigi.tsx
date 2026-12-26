import Link from "next/link";
import { ChevronRight, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BosDurum } from "@/components/shared/bos-durum";
import { ISLEM_TURLERI, islemGecmisi } from "../service";
import { GecmisListesi } from "./gecmis-listesi";

/**
 * İşlem geçmişi listesi (tür süzgeci ve sayfalama), sayfa başlığı olmadan. İdare panelinde ve sistem panelinin
 * Geçmiş sayfasında kullanılır; yetki kontrolü sayfada yapılır.
 */
export async function GecmisIcerigi({
  taban,
  sabit = {},
  sp,
}: {
  /** Sayfanın adresi; süzgeç ve sayfalama bağlantıları buna göre kurulur. */
  taban: string;
  /** Her bağlantıda korunacak parametreler (ör. sekme). */
  sabit?: Record<string, string>;
  sp: Record<string, string | string[] | undefined>;
}) {
  const adres = (tur?: string, once?: string) => {
    const q = new URLSearchParams(sabit);
    if (tur) q.set("tur", tur);
    if (once) q.set("once", once);
    const s = q.toString();
    return s ? `${taban}?${s}` : taban;
  };
  const tur = ISLEM_TURLERI.find((t) => t.deger === sp.tur)?.deger;
  const once = typeof sp.once === "string" && !Number.isNaN(Date.parse(sp.once)) ? sp.once : undefined;
  const { kayitlar, sonraki } = await islemGecmisi({ tur, once });

  return (
    <>
      <nav className="mb-4 flex flex-wrap gap-2" aria-label="İşlem türü">
        <Button asChild size="sm" variant={!tur ? "secondary" : "ghost"}>
          <Link href={adres()}>Tümü</Link>
        </Button>
        {ISLEM_TURLERI.map((t) => (
          <Button key={t.deger} asChild size="sm" variant={tur === t.deger ? "secondary" : "ghost"}>
            <Link href={adres(t.deger)}>{t.etiket}</Link>
          </Button>
        ))}
      </nav>

      {kayitlar.length === 0 ? (
        <BosDurum
          ikon={History}
          baslik={once ? "Daha eski kayıt yok" : "Henüz kayıt yok"}
          aciklama={once ? undefined : "Yapılan değişiklikler burada listelenecek."}
        />
      ) : (
        <GecmisListesi kayitlar={kayitlar} />
      )}

      {(sonraki || once) && (
        <div className="mt-4 flex flex-wrap justify-between gap-2">
          {once ? (
            <Button asChild variant="ghost">
              <Link href={adres(tur)}>En yeni kayıtlara dön</Link>
            </Button>
          ) : (
            <span />
          )}
          {sonraki && (
            <Button asChild variant="outline">
              <Link href={adres(tur, sonraki)}>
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
