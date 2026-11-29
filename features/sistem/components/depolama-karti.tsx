import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OranCubugu } from "@/components/shared/oran-cubugu";
import type { SistemDurumu } from "../service";
import { boyutYaz } from "./durum-bilesenleri";

const TABLO_ADI: Record<string, string> = {
  ogrenciler: "Öğrenciler",
  ogretmenler: "Personel hesapları",
  siniflar: "Sınıflar",
  dersler: "Dersler",
  ders_atamalari: "Ders atamaları",
  odevler: "Ödevler",
  teslimler: "Teslimler",
  islem_gecmisi: "İşlem geçmişi",
  giris_denemeleri: "Giriş denemeleri",
  bildirim_abonelikleri: "Bildirim abonelikleri",
  sistem_ayarlari: "Sistem ayarları",
};

/** Doluluk yüzdesi; çok küçük ama sıfır olmayan kullanım %0 değil %1 görünür. */
function doluluk(kullanilan: number, sinir: number): number {
  if (kullanilan <= 0) return 0;
  return Math.min(100, Math.max(1, Math.round((kullanilan / sinir) * 100)));
}

/** Veritabanı ve dosya deposunun plan sınırına göre doluluğu, tabloların kayıt sayısı ve boyutu. */
export function DepolamaKarti({
  veritabani,
  depo,
  sinirlar,
}: {
  veritabani: SistemDurumu["veritabani"];
  depo: SistemDurumu["depo"];
  sinirlar: { veritabaniBayt: number; depoBayt: number };
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Depolama alanı</CardTitle>
        <CardDescription>
          Supabase ücretsiz plan sınırlarına göre doluluk: veritabanı {boyutYaz(sinirlar.veritabaniBayt)}, dosya deposu{" "}
          {boyutYaz(sinirlar.depoBayt)}.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-2">
            {veritabani ? (
              <>
                <OranCubugu
                  oran={doluluk(veritabani.toplam, sinirlar.veritabaniBayt)}
                  etiket={`Veritabanı · ${boyutYaz(veritabani.toplam)} / ${boyutYaz(sinirlar.veritabaniBayt)}`}
                />
                <p className="text-xs text-muted-foreground">Tablolar, indeksler ve sistemin kendi kayıtları dahil.</p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Veritabanı boyutu okunamadı.</p>
            )}
          </div>
          <div className="space-y-2">
            <OranCubugu
              oran={doluluk(depo.bayt, sinirlar.depoBayt)}
              etiket={`Dosya deposu · ${boyutYaz(depo.bayt)} / ${boyutYaz(sinirlar.depoBayt)}`}
            />
            <p className="text-xs text-muted-foreground">
              {depo.dosya === 0
                ? "Saklanan teslim fotoğrafı yok."
                : `${depo.dosya} teslim fotoğrafı · ortalama ${boyutYaz(Math.round(depo.bayt / depo.dosya))}`}
            </p>
          </div>
        </div>

        {veritabani && veritabani.tablolar.length > 0 && (
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tablo</TableHead>
                  <TableHead className="text-right">Kayıt</TableHead>
                  <TableHead className="text-right">Boyut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {veritabani.tablolar.map((t) => (
                  <TableRow key={t.ad}>
                    <TableCell className="whitespace-normal">
                      <div className="font-medium">{TABLO_ADI[t.ad] ?? t.ad}</div>
                      <div className="font-mono text-xs text-muted-foreground">{t.ad}</div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{t.satir.toLocaleString("tr-TR")}</TableCell>
                    <TableCell className="text-right tabular-nums">{boyutYaz(t.bayt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
