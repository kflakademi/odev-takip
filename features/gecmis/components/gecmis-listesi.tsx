import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { IslemKaydi, IslemTuru } from "@/lib/db/types";
import { tarihYaz } from "@/lib/tarih";

const TUR_ETIKETI: Record<IslemTuru, string> = {
  sifre: "Şifre",
  ogrenci: "Öğrenci",
  ogretmen: "Öğretmen",
  sinif: "Sınıf",
  atama: "Atama",
  odev: "Ödev",
  teslim: "Teslim",
  sistem: "Sistem",
};

const ROL_ETIKETI = { ogrenci: "Öğrenci", ogretmen: "Öğretmen", idare: "İdare", sistem: "Sistem yöneticisi" } as const;

function Yapan({ k }: { k: IslemKaydi }) {
  return (
    <>
      <span className="font-medium">{k.yapan_ad}</span>
      <span className="text-muted-foreground"> · {ROL_ETIKETI[k.yapan_rol]}</span>
    </>
  );
}

/** Telefon ve tablette kart listesi, geniş ekranda (lg) tablo. */
export function GecmisListesi({ kayitlar }: { kayitlar: IslemKaydi[] }) {
  return (
    <>
      {/* Telefon ve tablette kart listesi */}
      <ul className="grid gap-2 lg:hidden">
        {kayitlar.map((k) => (
          <li key={k.id}>
            <Card className="gap-1.5 px-4 py-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="secondary">{TUR_ETIKETI[k.tur]}</Badge>
                <time dateTime={k.created_at} className="text-xs text-muted-foreground tabular-nums">
                  {tarihYaz(k.created_at)}
                </time>
              </div>
              <p>
                <span className="font-medium">{k.islem}:</span> {k.hedef}
              </p>
              {k.ayrinti && <p className="text-xs text-muted-foreground">{k.ayrinti}</p>}
              <p className="text-xs">
                <Yapan k={k} />
              </p>
            </Card>
          </li>
        ))}
      </ul>

      {/* Geniş ekranda tablo */}
      <Card className="hidden py-0 lg:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Zaman</TableHead>
              <TableHead>Yapan</TableHead>
              <TableHead>İşlem</TableHead>
              <TableHead>Hedef</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {kayitlar.map((k) => (
              <TableRow key={k.id}>
                <TableCell className="text-muted-foreground tabular-nums">
                  <time dateTime={k.created_at}>{tarihYaz(k.created_at)}</time>
                </TableCell>
                <TableCell>
                  <Yapan k={k} />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{TUR_ETIKETI[k.tur]}</Badge>
                    {k.islem}
                  </div>
                </TableCell>
                <TableCell className="whitespace-normal">
                  <div>{k.hedef}</div>
                  {k.ayrinti && <div className="text-xs text-muted-foreground">{k.ayrinti}</div>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
