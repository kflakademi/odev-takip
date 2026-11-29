import { type NextRequest } from "next/server";
import { eskiGirisKayitlariniTemizle } from "@/features/auth/giris-gecmisi";
import { eskiDenemeleriTemizle } from "@/features/auth/sinirlama";
import { eskiGecmisiTemizle } from "@/features/gecmis/service";
import { getDb } from "@/lib/db";
import { suresiDolanFotolariTemizle } from "@/features/teslimler/service";
import { gorevKaydet } from "@/lib/ayarlar";
import { cronYetkili } from "@/lib/cron";

/**
 * Saklama süresi dolan fotoğrafları, eski giriş denemesi, giriş geçmişi (90 gün), işlem geçmişi ve süresi dolmuş
 * sınıf kodu kayıtlarını siler. Vercel Cron
 * (Authorization: Bearer CRON_SECRET) veya Supabase pg_cron + pg_net ile aynı başlıkla çağrılabilir.
 * Sonuç, sistem panelinde izlenmek üzere kaydedilir.
 */
export async function GET(request: NextRequest) {
  if (!cronYetkili(request)) return Response.json({ hata: "Yetkisiz" }, { status: 401 });
  try {
    const [sonuc] = await Promise.all([
      suresiDolanFotolariTemizle(),
      eskiDenemeleriTemizle(),
      eskiGecmisiTemizle(),
      eskiGirisKayitlariniTemizle(),
      // Süresi bir günden önce dolmuş sınıf kodları.
      getDb().eskiSinifKodlariniSil(new Date(Date.now() - 864e5)),
    ]);
    await gorevKaydet("son_temizlik", `${sonuc.silinen} fotoğraf silindi${sonuc.hatali ? `, ${sonuc.hatali} silinemedi` : ""}`, sonuc.hatali === 0);
    return Response.json(sonuc, { status: sonuc.hatali > 0 ? 500 : 200 });
  } catch (e) {
    await gorevKaydet("son_temizlik", "Görev hata verdi", false);
    throw e;
  }
}
