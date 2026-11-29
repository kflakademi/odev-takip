import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClipboardList, School } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BosDurum } from "@/components/shared/bos-durum";
import { OranCubugu } from "@/components/shared/oran-cubugu";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { SifreSifirlaButonu } from "@/features/auth/components/sifre-sifirla-butonu";
import { DersOzetKartlari, OgrenciOdevGecmisi } from "@/features/siniflar/components/ogrenci-gecmisi";
import { ogrenciGecmisi } from "@/features/siniflar/service";
import { personelGerekli } from "@/lib/auth/guard";
import type { OdevAciliyeti } from "@/lib/odev-durumu";
import { yuzde } from "@/lib/tarih";
import { uuidSchema } from "@/lib/validations";

export const metadata: Metadata = { title: "Öğrenci geçmişi" };

const DURUMLAR: { deger: string; etiket: string; kapsar: OdevAciliyeti[] }[] = [
  { deger: "yapilacak", etiket: "Süresi devam eden", kapsar: ["yaklasan", "yapilacak"] },
  { deger: "bekliyor", etiket: "Onay bekleyen", kapsar: ["bekliyor"] },
  { deger: "tamamlandi", etiket: "Onaylanan", kapsar: ["tamamlandi"] },
  { deger: "gecikti", etiket: "Süresi geçen", kapsar: ["gecikti"] },
];

export default async function OgrenciGecmisiSayfasi(props: PageProps<"/idare/ogrenciler/[ogrenciId]">) {
  const [{ ogrenciId }, sp] = await Promise.all([props.params, props.searchParams]);
  await personelGerekli("idare");
  const veri = uuidSchema.safeParse(ogrenciId).success ? await ogrenciGecmisi(ogrenciId) : null;
  if (!veri) notFound();
  const { ogrenci, satirlar, dersler, sinifId } = veri;
  const ad = `${ogrenci.ad} ${ogrenci.soyad}`;

  const ders = dersler.find((d) => d.dersId === sp.ders)?.dersId;
  const durum = DURUMLAR.find((d) => d.deger === sp.durum);
  const gorunen = satirlar.filter(
    (s) => (!ders || s.ders.id === ders) && (!durum || durum.kapsar.includes(s.aciliyet)),
  );
  const adres = (yeni: { ders?: string; durum?: string }) => {
    const q = new URLSearchParams();
    if (yeni.ders) q.set("ders", yeni.ders);
    if (yeni.durum) q.set("durum", yeni.durum);
    const s = q.toString();
    return `/idare/ogrenciler/${ogrenci.id}${s ? `?${s}` : ""}`;
  };

  const teslimEdilen = satirlar.filter((s) => s.teslim).length;
  const geciken = satirlar.filter((s) => s.aciliyet === "gecikti").length;

  return (
    <>
      <SayfaBasligi
        baslik={ad}
        aciklama={
          <>
            {ogrenci.okul_no} · {ogrenci.sinifAdi}
            <Badge variant={ogrenci.sifreBelirlendi ? "secondary" : "outline"} className="ml-2 align-middle">
              {ogrenci.sifreBelirlendi ? "Aktif" : "Şifre belirlenmedi"}
            </Badge>
          </>
        }
        geri={{ href: "/idare/ogrenciler", etiket: "Öğrenciler" }}
        eylem={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href={`/idare/yonetim/siniflar/${sinifId}`}>
                <School data-icon="inline-start" />
                Sınıfı yönet
              </Link>
            </Button>
            {ogrenci.sifreBelirlendi && <SifreSifirlaButonu ogrenciId={ogrenci.id} ogrenciAdi={ad} />}
          </div>
        }
      />

      <div className="space-y-6">
        <Card>
          <CardContent className="space-y-3">
            <OranCubugu
              oran={yuzde(teslimEdilen, satirlar.length)}
              etiket={`Genel teslim oranı (${teslimEdilen}/${satirlar.length})`}
            />
            <p className="text-sm text-muted-foreground">
              {satirlar.length === 0
                ? "Öğrencinin sınıfına henüz ödev verilmedi."
                : geciken === 0
                  ? "Süresi içinde tamamlanmayan ödevi yok."
                  : `${geciken} ödevi süresi içinde teslim etmedi veya istenen düzeltmeyi yapmadı.`}
            </p>
          </CardContent>
        </Card>

        {dersler.length > 0 && (
          <section className="space-y-3" aria-labelledby="dersler-basligi">
            <h2 id="dersler-basligi" className="text-lg font-semibold">
              Dersler
            </h2>
            <DersOzetKartlari dersler={dersler} />
          </section>
        )}

        <section className="space-y-3" aria-labelledby="odevler-basligi">
          <h2 id="odevler-basligi" className="text-lg font-semibold">
            Ödevler
          </h2>
          {dersler.length > 1 && (
            <nav className="flex flex-wrap gap-2" aria-label="Ders filtresi">
              <Button asChild size="sm" variant={!ders ? "secondary" : "ghost"}>
                <Link href={adres({ durum: durum?.deger })}>Tüm dersler</Link>
              </Button>
              {dersler.map((d) => (
                <Button key={d.dersId} asChild size="sm" variant={ders === d.dersId ? "secondary" : "ghost"}>
                  <Link href={adres({ ders: d.dersId, durum: durum?.deger })}>{d.dersAdi}</Link>
                </Button>
              ))}
            </nav>
          )}
          <nav className="flex flex-wrap gap-2" aria-label="Durum filtresi">
            <Button asChild size="sm" variant={!durum ? "secondary" : "ghost"}>
              <Link href={adres({ ders })}>Tümü</Link>
            </Button>
            {DURUMLAR.map((d) => (
              <Button key={d.deger} asChild size="sm" variant={durum?.deger === d.deger ? "secondary" : "ghost"}>
                <Link href={adres({ ders, durum: d.deger })}>
                  {d.etiket}
                  <span className="text-muted-foreground tabular-nums">
                    {satirlar.filter((s) => (!ders || s.ders.id === ders) && d.kapsar.includes(s.aciliyet)).length}
                  </span>
                </Link>
              </Button>
            ))}
          </nav>
          {gorunen.length === 0 ? (
            <BosDurum ikon={ClipboardList} baslik="Bu filtrede ödev yok" />
          ) : (
            <OgrenciOdevGecmisi satirlar={gorunen} />
          )}
        </section>
      </div>
    </>
  );
}
