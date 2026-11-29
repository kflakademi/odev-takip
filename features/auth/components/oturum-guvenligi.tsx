import { LogOut, MonitorSmartphone } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { IslemDugmesi } from "@/components/shared/islem-dugmesi";
import { tarihYaz } from "@/lib/tarih";
import type { FormDurumu } from "@/lib/validations";
import { sonGirislerim } from "../giris-gecmisi";

/** Ayarlar: hesabın son girişleri ve bu cihaz dışındaki bütün oturumları kapatma. */
export async function OturumGuvenligi({
  kullaniciId,
  eylem,
  hitap = "siz",
}: {
  kullaniciId: string;
  eylem: () => Promise<FormDurumu>;
  /** Öğrenci sayfalarında "sen", personelde "siz" dili kullanılır. */
  hitap?: "sen" | "siz";
}) {
  const girisler = await sonGirislerim(kullaniciId);
  const sen = hitap === "sen";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Oturumlar</CardTitle>
        <CardDescription>
          {sen
            ? "Hesabına son giriş yapılan cihazlar. Tanımadığın bir giriş görürsen diğer oturumları kapat ve şifreni değiştir."
            : "Hesabınıza son giriş yapılan cihazlar. Tanımadığınız bir giriş görürseniz diğer oturumları kapatın ve şifrenizi değiştirin."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {girisler.length === 0 ? (
          <p className="text-sm text-muted-foreground">Henüz kayıtlı giriş yok.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {girisler.map((g) => (
              <li key={g.id} className="flex items-center gap-3 px-3 py-2.5">
                <MonitorSmartphone className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{g.cihaz}</div>
                  <div className="text-xs text-muted-foreground">{tarihYaz(g.created_at)}</div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <IslemDugmesi etiket="Diğer cihazlardan çıkış yap" ikon={<LogOut data-icon="inline-start" />} eylem={eylem} />
      </CardContent>
    </Card>
  );
}
