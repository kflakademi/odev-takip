import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { OgrenciSatiri } from "../service";

/**
 * Öğrenci listesi. Satır işlemi (ör. şifre sıfırlama) sayfa tarafından verilir;
 * böylece bu feature başka bir feature'a bağımlı olmaz.
 */
export function OgrenciTablosu({
  ogrenciler,
  sinifGoster = false,
  islem,
  baglanti,
}: {
  ogrenciler: OgrenciSatiri[];
  sinifGoster?: boolean;
  islem?: (o: OgrenciSatiri) => ReactNode;
  /** Verilirse öğrencinin adı bu adrese bağlantı olur (ör. idarenin öğrenci geçmişi). */
  baglanti?: (o: OgrenciSatiri) => string;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Okul no</TableHead>
          <TableHead>Ad soyad</TableHead>
          {sinifGoster && <TableHead>Sınıf</TableHead>}
          <TableHead>Hesap</TableHead>
          {islem && <TableHead className="text-right">İşlem</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {ogrenciler.map((o) => (
          <TableRow key={o.id}>
            <TableCell className="tabular-nums">{o.okul_no}</TableCell>
            <TableCell className="font-medium">
              {baglanti ? (
                <Link href={baglanti(o)} className="underline-offset-4 hover:underline">
                  {o.ad} {o.soyad}
                </Link>
              ) : (
                <>
                  {o.ad} {o.soyad}
                </>
              )}
            </TableCell>
            {sinifGoster && <TableCell>{o.sinifAdi}</TableCell>}
            <TableCell>
              {o.sifreBelirlendi ? (
                <Badge variant="secondary">Aktif</Badge>
              ) : (
                <Badge variant="outline">Şifre belirlenmedi</Badge>
              )}
            </TableCell>
            {islem && <TableCell className="text-right">{o.sifreBelirlendi && islem(o)}</TableCell>}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
