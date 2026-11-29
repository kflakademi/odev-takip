import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Iskelet, BaslikIskeleti, TabloIskeleti } from "@/components/shared/iskeletler";

/** Çoğu ziyaret ana sayfadaki bir sınıftan gelir: başlık, seçili sınıf şeridi ve ödev tablosu. */
export default function Yukleniyor() {
  const i = "bg-border/70";
  return (
    <Iskelet>
      <BaslikIskeleti geri />
      <Card className="mb-4 gap-0 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Skeleton className={`size-10 rounded-lg ${i}`} />
            <div className="space-y-1.5">
              <Skeleton className={`h-3 w-16 ${i}`} />
              <Skeleton className={`h-5 w-32 ${i}`} />
            </div>
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <Skeleton className={`h-9 flex-1 sm:w-36 sm:flex-none ${i}`} />
            <Skeleton className={`h-9 flex-1 sm:w-28 sm:flex-none ${i}`} />
            <Skeleton className={`h-9 flex-1 sm:w-32 sm:flex-none ${i}`} />
          </div>
        </div>
      </Card>
      <TabloIskeleti satir={5} sutun={5} />
    </Iskelet>
  );
}
