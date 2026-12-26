import "server-only";
import { headers } from "next/headers";
import { getDb } from "@/lib/db";
import type { GirisKaydi, Rol } from "@/lib/db/types";
import type { Oturum } from "@/lib/auth/token";

const SAKLAMA_GUN = 90;
const SAYFA_BOYU = 50;

/** Tarayıcı bilgisinden okunur kısa cihaz adı: "Android telefon · Chrome". */
export function cihazAdi(ua: string): string {
  const sistem = /iPad/.test(ua)
    ? "iPad"
    : /iPhone/.test(ua)
      ? "iPhone"
      : /Android/.test(ua)
        ? /Mobile/.test(ua)
          ? "Android telefon"
          : "Android tablet"
        : /Windows/.test(ua)
          ? "Windows bilgisayar"
          : /Mac OS X|Macintosh/.test(ua)
            ? "Mac"
            : /CrOS/.test(ua)
              ? "Chromebook"
              : /Linux/.test(ua)
                ? "Linux"
                : "Bilinmeyen cihaz";
  const tarayici = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /SamsungBrowser/.test(ua)
        ? "Samsung Internet"
        : /Firefox\//.test(ua)
          ? "Firefox"
          : /Chrome\//.test(ua)
            ? "Chrome"
            : /Safari\//.test(ua)
              ? "Safari"
              : "tarayıcı";
  return `${sistem} · ${tarayici}`;
}

/** Başarılı girişi kaydeder. Kayıt yazılamazsa giriş engellenmez. */
export async function girisKaydet(oturum: Oturum): Promise<void> {
  try {
    const db = getDb();
    let ad: string;
    if (oturum.rol === "ogrenci") {
      const o = await db.ogrenci(oturum.sub);
      ad = o ? `${o.ad} ${o.soyad} (${o.okul_no})` : "Öğrenci";
    } else {
      const p = await db.ogretmen(oturum.sub);
      ad = p ? `${p.ad_soyad} (${p.kullanici_adi})` : "Personel";
    }
    const h = await headers();
    const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    await db.girisKaydiEkle({
      kullanici_id: oturum.sub,
      rol: oturum.rol,
      ad,
      cihaz: cihazAdi(h.get("user-agent") ?? ""),
      ip,
    });
  } catch (e) {
    console.error("[giris] giriş kaydı yazılamadı", e);
  }
}

export interface GirisSayfasi {
  kayitlar: GirisKaydi[];
  /** Daha eski kayıt varsa bir sonraki sayfanın başlangıcı (son kaydın zamanı). */
  sonraki: string | null;
}

export async function girisGecmisi(filtre: { rol?: Rol; once?: string }): Promise<GirisSayfasi> {
  const limit = SAYFA_BOYU;
  const satirlar = await getDb().girisKayitlari({ ...filtre, limit: limit + 1 });
  const kayitlar = satirlar.slice(0, limit);
  return { kayitlar, sonraki: satirlar.length > limit ? kayitlar[kayitlar.length - 1].created_at : null };
}

/** Kişinin kendi son girişleri (Ayarlar sayfası). */
export async function sonGirislerim(kullaniciId: string, adet = 5): Promise<GirisKaydi[]> {
  return getDb().girisKayitlari({ kullaniciId, limit: adet });
}

/** 90 günden eski giriş kayıtlarını siler (günlük temizlik işi). */
export async function eskiGirisKayitlariniTemizle(): Promise<void> {
  await getDb().eskiGirisKayitlariniSil(new Date(Date.now() - SAKLAMA_GUN * 24 * 60 * 60 * 1000));
}
