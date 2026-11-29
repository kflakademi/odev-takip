import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { OzetSatiri } from "../service";

export function OzetTablosu({ baslik, sutun, satirlar }: { baslik: string; sutun: string; satirlar: OzetSatiri[] }) {
  return (
    <Card className="pb-0">
      <CardHeader>
        <CardTitle>{baslik}</CardTitle>
      </CardHeader>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{sutun}</TableHead>
            <TableHead className="text-right">Ödev</TableHead>
            <TableHead className="text-right">Teslim</TableHead>
            <TableHead className="hidden text-right sm:table-cell">Onaylı</TableHead>
            <TableHead className="hidden text-right sm:table-cell">Bekleyen</TableHead>
            <TableHead className="text-right">Oran</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {satirlar.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground">
                Kayıt yok
              </TableCell>
            </TableRow>
          ) : (
            satirlar.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.ad}</TableCell>
                <TableCell className="text-right tabular-nums">{s.odevSayisi}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {s.teslim}/{s.beklenen}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{s.onaylanan}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{s.bekleyen}</TableCell>
                <TableCell className="text-right font-medium tabular-nums">%{s.oran}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </Card>
  );
}
