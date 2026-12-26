import { Badge } from "@/components/ui/badge";
import type { HesapDurumu } from "../service";

/** Öğrenci hesabının durumu: kendi şifresi var, ilk şifreyle girmeyi bekliyor veya giriş bilgisi (TC son 4) eksik. */
export function HesapRozeti({ durum, className }: { durum: HesapDurumu; className?: string }) {
  if (durum.sifreBelirlendi)
    return (
      <Badge variant="secondary" className={className}>
        Aktif
      </Badge>
    );
  if (durum.ilkSifreVar)
    return (
      <Badge variant="outline" className={className}>
        Şifre belirlenmedi
      </Badge>
    );
  return (
    <Badge variant="destructive" className={className}>
      Giriş bilgisi eksik
    </Badge>
  );
}
