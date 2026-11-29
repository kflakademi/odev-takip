import { Trash2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OnayliIslemButonu } from "@/components/shared/onayli-islem-butonu";
import { HesapDuzenleButonu } from "@/components/shared/hesap-duzenle-butonu";
import { SifreBelirleButonu } from "@/components/shared/sifre-belirle-butonu";
import { Badge } from "@/components/ui/badge";
import { idareHesabiDuzenleAction, idareHesabiSilAction, idareSifreBelirleAction } from "../actions";
import type { IdareHesabi } from "../hesaplar";

/** İdare hesapları: düzenleme, yeni şifre ve silme. Telefonda kullanıcı adı adın altında görünür. */
export function IdareHesapTablosu({ hesaplar }: { hesaplar: IdareHesabi[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Ad soyad</TableHead>
          <TableHead className="hidden md:table-cell">Kullanıcı adı</TableHead>
          <TableHead className="text-right">İşlem</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {hesaplar.length === 0 ? (
          <TableRow>
            <TableCell colSpan={3} className="text-center text-muted-foreground">
              İdare hesabı yok
            </TableCell>
          </TableRow>
        ) : (
          hesaplar.map((h) => (
            <TableRow key={h.id}>
              <TableCell className="whitespace-normal">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium">{h.ad_soyad}</span>
                  {h.sifre_degismeli && <Badge variant="outline">İlk giriş bekleniyor</Badge>}
                </div>
                <div className="text-xs text-muted-foreground md:hidden">{h.kullanici_adi}</div>
              </TableCell>
              <TableCell className="hidden text-muted-foreground md:table-cell">{h.kullanici_adi}</TableCell>
              <TableCell>
                <div className="flex flex-wrap justify-end gap-1">
                  <HesapDuzenleButonu
                    adSoyad={h.ad_soyad}
                    kullaniciAdi={h.kullanici_adi}
                    eylem={idareHesabiDuzenleAction.bind(null, h.id)}
                  />
                  <SifreBelirleButonu hesapAdi={h.ad_soyad} eylem={idareSifreBelirleAction.bind(null, h.id)} />
                  <OnayliIslemButonu
                    etiket="Sil"
                    ikon={<Trash2 data-icon="inline-start" />}
                    baslik={`${h.ad_soyad} silinsin mi?`}
                    aciklama={`${h.ad_soyad} adlı idare hesabı kalıcı olarak silinir ve açık oturumları kapanır. İşlem geçmişindeki kayıtları korunur. Bu işlem geri alınamaz.`}
                    onayEtiketi="Kalıcı olarak sil"
                    eylem={idareHesabiSilAction.bind(null, h.id)}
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
