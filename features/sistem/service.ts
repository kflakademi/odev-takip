import "server-only";
import type { GecmisTemizlemeSayilari } from "@/features/auth/gecmis-temizleme";
import { sistemAyarlari, type SistemAyarlari } from "@/lib/ayarlar";
import { getDb } from "@/lib/db";
import { cronSecret, vapid } from "@/lib/env";
import { getStorage } from "@/lib/storage";

/**
 * Supabase ücretsiz plan sınırları; doluluk çubukları bunlara göre hesaplanır.
 * Proje ücretli plana geçerse bu değerler güncellenmelidir.
 */
export const PLAN_SINIRLARI = {
  veritabaniBayt: 500 * 1024 * 1024,
  depoBayt: 1024 * 1024 * 1024,
} as const;

export interface SaglikDurumu {
  tamam: boolean;
  /** Yanıt süresi (ms); hata olduysa yine ölçülen süre. */
  ms: number;
}

export interface SistemDurumu {
  saglik: { veritabani: SaglikDurumu; depo: SaglikDurumu };
  yapilandirma: {
    oturumAnahtari: boolean;
    gorevAnahtari: boolean;
    bildirimAnahtarlari: boolean;
    ortam: string;
    surum: string | null;
    bolge: string | null;
  };
  sayilar: {
    ogrenci: number;
    aktifOgrenci: number;
    ogretmen: number;
    sinif: number;
    odev: number;
    aktifOdev: number;
    bekleyenTeslim: number;
    teslim: number;
    abonelik: number;
  };
  depo: { dosya: number; bayt: number };
  /** Veritabanı boyutu ve tablolar (büyükten küçüğe); okunamazsa null. */
  veritabani: {
    toplam: number;
    tablolar: { ad: string; bayt: number; satir: number }[];
  } | null;
  ayarlar: SistemAyarlari;
  olcumZamani: string;
}

async function olc(is: () => Promise<unknown>): Promise<SaglikDurumu> {
  const bas = performance.now();
  try {
    await is();
    return { tamam: true, ms: Math.round(performance.now() - bas) };
  } catch (e) {
    console.error("[sistem] sağlık kontrolü başarısız", e);
    return { tamam: false, ms: Math.round(performance.now() - bas) };
  }
}

/**
 * Sistem panelinin genel görünümü: bağlantı sağlığı, yapılandırma (yalnızca var/yok, değerler asla),
 * kullanım sayıları ve ayarlar. Veritabanına ulaşılamazsa sayılar 0 gösterilir, sayfa yine açılır.
 */
export async function sistemDurumu(): Promise<SistemDurumu> {
  const db = getDb();
  const [veritabani, depo] = await Promise.all([
    olc(() => db.siniflar()),
    olc(() => getStorage().kontrol()),
  ]);

  const bos = {
    ogrenciler: [],
    ogretmenler: [],
    siniflar: [],
    odevler: [],
    teslimler: [],
    abonelik: 0,
    depoOzeti: { dosya: 0, bayt: 0 },
  };
  const v = veritabani.tamam
    ? await Promise.all([
        db.ogrenciler(),
        db.ogretmenler(),
        db.siniflar(),
        db.odevler(),
        db.teslimDurumlari(),
        db.abonelikSayisi(),
        db.depoOzeti(),
      ]).then(
        ([
          ogrenciler,
          ogretmenler,
          siniflar,
          odevler,
          teslimler,
          abonelik,
          depoOzeti,
        ]) => ({
          ogrenciler,
          ogretmenler,
          siniflar,
          odevler,
          teslimler,
          abonelik,
          depoOzeti,
        }),
      )
    : bos;

  const simdi = Date.now();
  return {
    saglik: { veritabani, depo },
    yapilandirma: {
      oturumAnahtari: Boolean(process.env.SESSION_SECRET),
      gorevAnahtari: Boolean(cronSecret()),
      bildirimAnahtarlari: Boolean(vapid()),
      ortam: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "bilinmiyor",
      surum:
        process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ??
        process.env.VERCEL_DEPLOYMENT_ID?.slice(0, 12) ??
        null,
      bolge: process.env.VERCEL_REGION ?? null,
    },
    sayilar: {
      ogrenci: v.ogrenciler.length,
      aktifOgrenci: v.ogrenciler.filter((o) => o.sifre_hash !== null).length,
      ogretmen: v.ogretmenler.filter((o) => o.rol === "ogretmen").length,
      sinif: v.siniflar.length,
      odev: v.odevler.length,
      aktifOdev: v.odevler.filter(
        (o) => new Date(o.son_tarih).getTime() > simdi,
      ).length,
      bekleyenTeslim: v.teslimler.filter((t) => t.durum === "bekliyor").length,
      teslim: v.teslimler.length,
      abonelik: v.abonelik,
    },
    depo: v.depoOzeti,
    veritabani: veritabani.tamam
      ? await db
          .veritabaniOzeti()
          .then((o) => ({
            ...o,
            tablolar: [...o.tablolar].sort((a, b) => b.bayt - a.bayt),
          }))
          .catch((e) => {
            console.error("[sistem] veritabanı özeti okunamadı", e);
            return null;
          })
      : null,
    ayarlar: await sistemAyarlari(),
    olcumZamani: new Date(simdi).toISOString(),
  };
}

/** Geçmiş temizleme seçeneklerinde silinecek kayıt sayıları: işlem ve giriş geçmişi için tümü ve 30/90/180 günden eski. */
export async function gecmisTemizlemeSayilari(): Promise<GecmisTemizlemeSayilari> {
  const db = getDb();
  const once = (gun: number) => new Date(Date.now() - gun * 864e5);
  const say = async (f: (once?: Date) => Promise<number>) => {
    const [tumu, g30, g90, g180] = await Promise.all([
      f(),
      f(once(30)),
      f(once(90)),
      f(once(180)),
    ]);
    return { tumu, "30": g30, "90": g90, "180": g180 };
  };
  const [islem, giris] = await Promise.all([
    say((o) => db.islemSayisi(o)),
    say((o) => db.girisSayisi(o)),
  ]);
  return { islem, giris };
}
