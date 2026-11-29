import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { GirisKaydi } from "@/lib/db/types";
import { tarihYaz } from "@/lib/tarih";

export const ROL_ETIKETI = { ogrenci: "Öğrenci", ogretmen: "Öğretmen", idare: "İdare", sistem: "Sistem" } as const;

/** Başarılı girişler: telefon ve tablette kart listesi, geniş ekranda (lg) tablo. */
export function GirisListesi({ kayitlar }: { kayitlar: GirisKaydi[] }) {
  return (
    <>
      <ul className="grid gap-2 lg:hidden">
        {kayitlar.map((k) => (
          <li key={k.id}>
            <Card className="gap-1.5 px-4 py-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="secondary">{ROL_ETIKETI[k.rol]}</Badge>
                <time dateTime={k.created_at} className="text-xs text-muted-foreground tabular-nums">
                  {tarihYaz(k.created_at)}
                </time>
              </div>
              <p className="font-medium break-words">{k.ad}</p>
              <p className="text-xs text-muted-foreground">
                {k.cihaz}
                {k.ip && <span className="tabular-nums"> · {k.ip}</span>}
              </p>
            </Card>
          </li>
        ))}
      </ul>

      <Card className="hidden py-0 lg:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Zaman</TableHead>
              <TableHead>Kişi</TableHead>
              <TableHead>Cihaz</TableHead>
              <TableHead>IP adresi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {kayitlar.map((k) => (
              <TableRow key={k.id}>
                <TableCell className="text-muted-foreground tabular-nums">
                  <time dateTime={k.created_at}>{tarihYaz(k.created_at)}</time>
                </TableCell>
                <TableCell className="whitespace-normal">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{ROL_ETIKETI[k.rol]}</Badge>
                    <span className="font-medium">{k.ad}</span>
                  </div>
                </TableCell>
                <TableCell>{k.cihaz}</TableCell>
                <TableCell className="text-muted-foreground tabular-nums">{k.ip ?? "-"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
