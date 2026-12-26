import { Trash2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OnayliIslemButonu } from "@/components/shared/onayli-islem-butonu";
import { atamaSilAction } from "../actions";
import type { AtamaSatiri } from "../service";

export function AtamaTablosu({ atamalar, sinifGoster = true }: { atamalar: AtamaSatiri[]; sinifGoster?: boolean }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Öğretmen</TableHead>
          {sinifGoster && <TableHead>Sınıf</TableHead>}
          <TableHead className="hidden sm:table-cell">Ders</TableHead>
          <TableHead className="text-right">İşlem</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {atamalar.length === 0 ? (
          <TableRow>
            <TableCell colSpan={sinifGoster ? 4 : 3} className="text-center text-muted-foreground">
              Atama yok
            </TableCell>
          </TableRow>
        ) : (
          atamalar.map((a) => (
            <TableRow key={a.id}>
              {/* Dar ekranda ders, öğretmen adının altında yazar; tablo yana taşmaz. */}
              <TableCell className="whitespace-normal">
                <span className="font-medium">{a.ogretmenAdi}</span>
                <span className="block text-xs text-muted-foreground sm:hidden">{a.dersAdi}</span>
              </TableCell>
              {sinifGoster && <TableCell>{a.sinifAdi}</TableCell>}
              <TableCell className="hidden sm:table-cell">{a.dersAdi}</TableCell>
              <TableCell className="text-right">
                <OnayliIslemButonu
                  etiket="Kaldır"
                  ikon={<Trash2 data-icon="inline-start" />}
                  baslik="Atama kaldırılsın mı?"
                  aciklama={`${a.ogretmenAdi}, ${a.sinifAdi} ${a.dersAdi} dersine artık ödev veremez; bu sınıf ve dersteki ödevlere, teslimlere ve fotoğraflara erişimi hemen kapanır. Ödev ve teslim kayıtları silinmez, atama yeniden eklenince erişim geri gelir.`}
                  onayEtiketi="Kaldır"
                  eylem={atamaSilAction.bind(null, a.id)}
                />
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
