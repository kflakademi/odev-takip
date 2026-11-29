import Link from "next/link";
import { ArrowLeftRight, FileSpreadsheet, Plus, School, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Ders, Sinif } from "@/lib/db/types";

/**
 * Öğretmenin ana sayfadan seçtiği sınıfı vurgular; o sınıfa ödev verme, öğrenci listesi, Excel raporu ve
 * listeye dönüp başka sınıf seçme düğmelerini sunar.
 */
export function SeciliSinifSeridi({ ders, sinif }: { ders: Ders; sinif: Sinif }) {
  return (
    <Card className="mb-4 gap-0 bg-primary/5 px-4 py-3 ring-primary/30">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <School className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-primary">Seçili sınıf</p>
            <p className="truncate font-semibold">
              {sinif.ad} <span className="font-normal text-muted-foreground">· {ders.ad}</span>
            </p>
          </div>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Button asChild className="flex-1 sm:flex-none">
            <Link href={`/ogretmen/odevler/yeni?atama=${ders.id}|${sinif.id}`}>
              <Plus data-icon="inline-start" />
              Bu sınıfa ödev ver
            </Link>
          </Button>
          <Button asChild variant="outline" className="flex-1 sm:flex-none">
            <Link href={`/ogretmen/siniflar/${sinif.id}`}>
              <Users data-icon="inline-start" />
              Öğrenciler
            </Link>
          </Button>
          {/* Excel dosyası: indirme bağlantısı (sayfa geçişi değil). */}
          <Button asChild variant="outline" className="flex-1 sm:flex-none">
            <a href={`/api/rapor/${ders.id}/${sinif.id}`} download>
              <FileSpreadsheet data-icon="inline-start" />
              Rapor indir
            </a>
          </Button>
          <Button asChild variant="ghost" className="flex-1 sm:flex-none">
            <Link href="/ogretmen">
              <ArrowLeftRight data-icon="inline-start" />
              Sınıf değiştir
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
