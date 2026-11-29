import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Iskelet, BaslikIskeleti, FotoIskeleti } from "@/components/shared/iskeletler";
import { Skeleton } from "@/components/ui/skeleton";

/** Kart yığını biçiminde: üstte sayaç, ortada fotoğraflı kart, altta iki karar düğmesi. */
export default function Yukleniyor() {
  const i = "bg-border/70";
  return (
    <Iskelet>
      <BaslikIskeleti geri />
      <div className="space-y-4">
        <Skeleton className={`h-5 w-32 ${i}`} />
        <Card className="gap-4">
          <CardHeader className="space-y-2">
            <Skeleton className={`h-5 w-44 ${i}`} />
            <Skeleton className={`h-4 w-60 max-w-full ${i}`} />
          </CardHeader>
          <CardContent>
            <FotoIskeleti className="h-[50dvh] max-h-[34rem]" />
          </CardContent>
        </Card>
        <div className="grid grid-cols-2 gap-3 pt-2">
          <Skeleton className={`h-12 ${i}`} />
          <Skeleton className={`h-12 ${i}`} />
        </div>
      </div>
    </Iskelet>
  );
}
