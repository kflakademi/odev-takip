import { notFound } from "next/navigation";
import { Clock, MessageSquareText } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DurumRozeti } from "@/components/shared/durum-rozeti";
import { FormMesaji } from "@/components/shared/form-mesaji";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { OdevEkleri } from "@/components/shared/odev-ekleri";
import { ekAdresi } from "@/features/odevler/ekler";
import { ogrenciOdevDetayi } from "@/features/odevler/service";
import { FotoGorunumu } from "@/features/teslimler/components/foto-gorunumu";
import { FotoYukleme } from "@/features/teslimler/components/foto-yukleme";
import { ogrenciGerekli } from "@/lib/auth/guard";
import { suresiGectiMi, tarihYaz } from "@/lib/tarih";
import { uuidSchema } from "@/lib/validations";

export default async function OdevSayfasi(props: PageProps<"/ogrenci/odevler/[odevId]">) {
  const { odevId } = await props.params;
  const ogrenci = await ogrenciGerekli();
  const veri = uuidSchema.safeParse(odevId).success ? await ogrenciOdevDetayi(ogrenci, odevId) : null;
  if (!veri) notFound();
  const { odev, ders, teslim, fotoUrlleri } = veri;

  return (
    <>
      <SayfaBasligi
        baslik={odev.baslik}
        aciklama={`${ders.ad} · Son tarih: ${tarihYaz(odev.son_tarih)}${odev.asilSonTarih ? " (sana özel uzatıldı)" : ""}`}
        geri={{ href: `/ogrenci/dersler/${ders.id}`, etiket: ders.ad }}
      />
      <div className="space-y-4">
        {(odev.aciklama || odev.ekler.length > 0) && (
          <Card>
            <CardContent className="space-y-4">
              {odev.aciklama && <p className="text-sm leading-relaxed whitespace-pre-line">{odev.aciklama}</p>}
              <OdevEkleri
                ekler={odev.ekler.map((k) => ({ adres: ekAdresi(odev.id, k), ad: k.ad, tur: k.tur, bayt: k.bayt }))}
              />
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Teslim durumu</CardTitle>
              <DurumRozeti durum={teslim?.durum ?? null} puan={teslim?.puan} gec={teslim?.gec} />
            </div>
            {teslim && <CardDescription>Gönderim: {tarihYaz(teslim.created_at)}</CardDescription>}
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Durum mesajı fotoğrafın hemen üstünde; sayfa yenilense de görünür. */}
            {teslim?.durum === "bekliyor" && (
              <FormMesaji
                mesaj={
                  teslim.gec
                    ? "Ödevin geç teslim olarak gönderildi. Öğretmenin bunu geç teslim olarak görecek."
                    : "Ödevin gönderildi. Öğretmeninin onayı bekleniyor."
                }
              />
            )}
            {teslim?.durum === "onaylandi" && (
              <FormMesaji
                mesaj={
                  teslim.puan != null
                    ? `Ödevin onaylandı. Puanın: ${teslim.puan} / 100.`
                    : "Ödevin onaylandı. Bu ödev için başka işlem gerekmiyor."
                }
              />
            )}
            {teslim?.not && (
              <div className="flex gap-3 rounded-lg bg-muted p-3 text-sm">
                <MessageSquareText className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                <div>
                  <p className="font-medium">Öğretmen notu</p>
                  <p className="whitespace-pre-line text-muted-foreground">{teslim.not}</p>
                </div>
              </div>
            )}
            {fotoUrlleri.length > 0 && (
              <FotoGorunumu urller={fotoUrlleri} alt="Gönderdiğin ödev fotoğrafı" surum={teslim?.created_at} />
            )}
            {teslim && fotoUrlleri.length === 0 && (
              <p className="text-sm text-muted-foreground">Fotoğraf saklama süresi dolduğu için silindi.</p>
            )}
            {teslim?.durum === "onaylandi" ? null : suresiGectiMi(odev.son_tarih) && !odev.gec_teslim ? (
              <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                Bu ödevin son tarihi geçti, artık teslim alınmıyor.
              </p>
            ) : (
              <>
                {suresiGectiMi(odev.son_tarih) && (
                  <p className="flex gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                    <Clock className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
                    <span>
                      Son tarih geçti ama öğretmenin geç teslime izin veriyor. Şimdi gönderirsen{" "}
                      <span className="font-medium">geç teslim</span> olarak işaretlenir.
                    </span>
                  </p>
                )}
                <FotoYukleme odevId={odev.id} yenidenYukleme={!!teslim} maksFoto={odev.maks_foto} />
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
