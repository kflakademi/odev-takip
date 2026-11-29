import Link from "next/link";
import { BookOpen, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import type { OgrenciDersi } from "../service";

/**
 * Öğrenci ana sayfasındaki dersler: telefonda dahil her ekranda iki sütunlu kutular.
 * Yapılacak ödevi olan dersin kutusu vurgulanır.
 */
export function DersKutulari({ dersler }: { dersler: OgrenciDersi[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3">
      {dersler.map(({ ders, odevSayisi, yapilacak }) => (
        <li key={ders.id}>
          <Link
            href={`/ogrenci/dersler/${ders.id}`}
            className="group block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Card
              className={`h-full gap-3 px-4 transition-colors group-hover:bg-accent/40 ${
                yapilacak > 0 ? "ring-primary/40" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <BookOpen className="size-5" aria-hidden />
                </span>
                <ChevronRight
                  className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </div>
              <div className="min-w-0 space-y-0.5">
                <CardTitle className="line-clamp-2 break-words">{ders.ad}</CardTitle>
                <CardDescription>{odevSayisi} ödev</CardDescription>
              </div>
              <div className="mt-auto">
                {yapilacak > 0 ? (
                  <Badge>{yapilacak} yapılacak</Badge>
                ) : (
                  <span className="text-xs text-muted-foreground">Yapılacak ödev yok</span>
                )}
              </div>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}
