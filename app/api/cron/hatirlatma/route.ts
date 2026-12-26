import { type NextRequest } from "next/server";
import { sonGunHatirlatmalari } from "@/features/bildirimler/service";
import { gorevKaydet } from "@/lib/ayarlar";
import { cronYetkili } from "@/lib/cron";

/**
 * Her sabah: son tarihine 24 saatten az kalan ve henüz tamamlanmamış ödevler için öğrencilere hatırlatma.
 * Sonuç, sistem panelinde izlenmek üzere kaydedilir.
 */
export async function GET(request: NextRequest) {
  if (!cronYetkili(request)) return Response.json({ hata: "Yetkisiz" }, { status: 401 });
  try {
    const sonuc = await sonGunHatirlatmalari();
    await gorevKaydet(
      "son_hatirlatma",
      `${sonuc.odev} ödev için ${sonuc.gonderilen} bildirim gönderildi${sonuc.hatali ? `, ${sonuc.hatali} gönderilemedi` : ""}`,
      sonuc.hatali === 0,
    );
    return Response.json(sonuc, { status: sonuc.hatali > 0 ? 500 : 200 });
  } catch (e) {
    await gorevKaydet("son_hatirlatma", "Görev hata verdi", false);
    throw e;
  }
}
