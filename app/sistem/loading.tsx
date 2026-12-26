import { Card, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Iskelet, BaslikIskeleti, DetayKartiIskeleti, TabloIskeleti } from "@/components/shared/iskeletler";

/** Sistem durumu: dört durum kartı, kullanım sayıları ve alt kartlar. */
export default function Yukleniyor() {
  const i = "bg-border/70";
  return (
    <Iskelet>
      <BaslikIskeleti eylem={1} />
      <div className="space-y-8">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, k) => (
            <Card key={k} className="gap-3 px-4">
              <div className="flex items-center justify-between">
                <Skeleton className={`size-9 rounded-lg ${i}`} />
                <Skeleton className={`h-5 w-16 rounded-full ${i}`} />
              </div>
              <div className="space-y-1.5">
                <Skeleton className={`h-4 w-24 ${i}`} />
                <Skeleton className={`h-3 w-32 ${i}`} />
              </div>
            </Card>
          ))}
        </div>
        <div className="space-y-3">
          <Skeleton className={`h-6 w-28 ${i}`} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, k) => (
              <Card key={k} className="gap-1">
                <CardHeader className="gap-2">
                  <Skeleton className={`h-4 w-20 ${i}`} />
                  <Skeleton className={`h-7 w-14 ${i}`} />
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
        <TabloIskeleti satir={5} sutun={3} baslik />
        <div className="grid gap-4 lg:grid-cols-2">
          <DetayKartiIskeleti cubuk />
          <DetayKartiIskeleti cubuk />
        </div>
      </div>
    </Iskelet>
  );
}
