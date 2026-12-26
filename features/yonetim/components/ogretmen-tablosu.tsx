import { Trash2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { HesapDuzenleButonu } from "@/components/shared/hesap-duzenle-butonu";
import { OnayliIslemButonu } from "@/components/shared/onayli-islem-butonu";
import { SifreBelirleButonu } from "@/components/shared/sifre-belirle-butonu";
import { ogretmenDuzenleAction, ogretmenSifreBelirleAction, ogretmenSilAction } from "../actions";
import type { YonetimVerisi } from "../service";

function silmeAciklamasi(o: YonetimVerisi["ogretmenler"][number]): string {
  const temel = `${o.ad_soyad} adlı öğretmenin hesabı ve ders atamaları kalıcı olarak silinir.`;
  if (o.odevSayisi === 0) return `${temel} Bu işlem geri alınamaz.`;
  return `${temel} Verdiği ${o.odevSayisi} ödev, bu ödevlere yapılan ${o.teslimSayisi} teslim ve teslim fotoğrafları da silinir; öğrencilerin bu ödevlerdeki kayıtları kaybolur. Bu işlem geri alınamaz.`;
}

export function OgretmenTablosu({ ogretmenler }: { ogretmenler: YonetimVerisi["ogretmenler"] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Öğretmen</TableHead>
          <TableHead className="hidden md:table-cell">Kullanıcı adı</TableHead>
          <TableHead className="hidden text-right sm:table-cell">Atama</TableHead>
          <TableHead className="hidden text-right sm:table-cell">Ödev</TableHead>
          <TableHead className="text-right">İşlem</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {ogretmenler.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center text-muted-foreground">
              Öğretmen yok
            </TableCell>
          </TableRow>
        ) : (
          ogretmenler.map((o) => (
            <TableRow key={o.id}>
              <TableCell className="whitespace-normal">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium">{o.ad_soyad}</span>
                  {o.sifreDegismeli && <Badge variant="outline">İlk giriş bekleniyor</Badge>}
                </div>
                <div className="text-xs text-muted-foreground md:hidden">{o.kullanici_adi}</div>
              </TableCell>
              <TableCell className="hidden text-muted-foreground md:table-cell">{o.kullanici_adi}</TableCell>
              <TableCell className="hidden text-right tabular-nums sm:table-cell">{o.atamaSayisi}</TableCell>
              <TableCell className="hidden text-right tabular-nums sm:table-cell">{o.odevSayisi}</TableCell>
              <TableCell>
                <div className="flex flex-wrap justify-end gap-1">
                  <HesapDuzenleButonu
                    adSoyad={o.ad_soyad}
                    kullaniciAdi={o.kullanici_adi}
                    eylem={ogretmenDuzenleAction.bind(null, o.id)}
                  />
                  <SifreBelirleButonu hesapAdi={o.ad_soyad} eylem={ogretmenSifreBelirleAction.bind(null, o.id)} />
                  <OnayliIslemButonu
                    etiket="Sil"
                    ikon={<Trash2 data-icon="inline-start" />}
                    baslik={`${o.ad_soyad} silinsin mi?`}
                    aciklama={silmeAciklamasi(o)}
                    onayEtiketi="Kalıcı olarak sil"
                    eylem={ogretmenSilAction.bind(null, o.id)}
                  />
                </div>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
