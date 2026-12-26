import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DurumRozeti } from "@/components/shared/durum-rozeti";
import { OranCubugu } from "@/components/shared/oran-cubugu";
import type { OgrenciOdevSatiri } from "@/lib/odev-durumu";
import { tarihYaz, yuzde } from "@/lib/tarih";
import type { DersOzeti } from "../service";

/** Ders bazında teslim özeti: verilen, teslim edilen, onaylanan ve süresi geçen ödev sayıları. */
export function DersOzetKartlari({ dersler }: { dersler: DersOzeti[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {dersler.map((d) => (
        <li key={d.dersId}>
          <Card className="h-full gap-3">
            <CardHeader>
              <CardTitle className="truncate">{d.dersAdi}</CardTitle>
              <CardDescription>
                {d.verilen === 0
                  ? "Henüz ödev verilmedi"
                  : `${d.verilen} ödev · ${d.teslimEdilen} teslim · ${d.onaylanan} onaylı`}
              </CardDescription>
            </CardHeader>
            {d.verilen > 0 && (
              <CardContent className="space-y-2">
                <OranCubugu oran={yuzde(d.teslimEdilen, d.verilen)} etiket={`Teslim oranı (${d.teslimEdilen}/${d.verilen})`} />
                {d.geciken > 0 && (
                  <Badge variant="destructive">
                    {d.geciken} ödev süresi içinde tamamlanmadı
                  </Badge>
                )}
              </CardContent>
            )}
          </Card>
        </li>
      ))}
    </ul>
  );
}

function Rozetler({ satir }: { satir: OgrenciOdevSatiri }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <DurumRozeti durum={satir.teslim?.durum ?? null} puan={satir.teslim?.puan} gec={satir.teslim?.gec} />
      {satir.aciliyet === "gecikti" && <Badge variant="destructive">Süre doldu</Badge>}
    </div>
  );
}

/** Öğrencinin ödev listesi: telefon ve tablette kart, geniş ekranda tablo. Süresi geçen eksikler vurgulanır. */
export function OgrenciOdevGecmisi({ satirlar }: { satirlar: OgrenciOdevSatiri[] }) {
  return (
    <>
      <ul className="grid gap-2 lg:hidden">
        {satirlar.map((s) => (
          <li key={s.odev.id}>
            <Card className={`gap-1.5 px-4 py-3 text-sm ${s.aciliyet === "gecikti" ? "ring-destructive/40" : ""}`}>
              <p className="text-xs font-medium text-muted-foreground">{s.ders.ad}</p>
              <p className="font-medium">{s.odev.baslik}</p>
              <p className="text-xs text-muted-foreground">
                Son tarih: {tarihYaz(s.odev.son_tarih)}
                {s.teslim && <> · Gönderim: {tarihYaz(s.teslim.created_at)}</>}
              </p>
              <Rozetler satir={s} />
            </Card>
          </li>
        ))}
      </ul>

      <Card className="hidden py-0 lg:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ödev</TableHead>
              <TableHead>Son tarih</TableHead>
              <TableHead>Gönderim</TableHead>
              <TableHead>Durum</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {satirlar.map((s) => (
              <TableRow key={s.odev.id} className={s.aciliyet === "gecikti" ? "bg-destructive/5" : undefined}>
                <TableCell className="whitespace-normal">
                  <div className="font-medium">{s.odev.baslik}</div>
                  <div className="text-xs text-muted-foreground">{s.ders.ad}</div>
                </TableCell>
                <TableCell className="text-muted-foreground tabular-nums">{tarihYaz(s.odev.son_tarih)}</TableCell>
                <TableCell className="text-muted-foreground tabular-nums">
                  {s.teslim ? tarihYaz(s.teslim.created_at) : "-"}
                </TableCell>
                <TableCell>
                  <Rozetler satir={s} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
