import "server-only";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { sistemAyarlari } from "@/lib/ayarlar";
import { getDb } from "@/lib/db";
import { isProduction } from "@/lib/env";

// Deneme yanılma koruması (sistem panelinden ayarlanır, varsayılan 5 deneme / 15 dakika):
// - Bir hesap, aynı cihazdan art arda hatalı denemeden sonra o cihazda geçici olarak kilitlenir. Aynı okul ağındaki
//   başka cihazlar ve hesabın gerçek sahibi kendi telefonunda etkilenmez.
// - Cihaz, tarayıcıdaki uzun ömürlü, yalnızca sunucunun okuyabildiği bir kimlik çereziyle tanınır.
// - Çerez silinerek sınırın aşılmasına karşı hesap başına geniş bir genel sınır (deneme hakkının GENEL_KAT katı) vardır.
// Sayaçlar veritabanında tutulur (sunucusuz ortamda bellek paylaşılmaz).

const CIHAZ_COOKIE = "cihaz";
const CIHAZ_OMRU_SN = 365 * 24 * 60 * 60;
const GENEL_KAT = 5;

export interface GirisKilidi {
  kilitli: boolean;
  /** Bu cihazda kalan deneme hakkı. */
  kalanHak: number;
  /** Kilitliyse kilidin açılmasına kalan dakika. */
  kalanDk: number;
}

/** Bu tarayıcının kimliği; yoksa oluşturulur (server action ve route handler içinde çağrılır). */
async function cihazKimligi(): Promise<string> {
  const c = await cookies();
  const mevcut = c.get(CIHAZ_COOKIE)?.value;
  if (mevcut && /^[0-9a-f-]{36}$/.test(mevcut)) return mevcut;
  const yeni = randomUUID();
  c.set(CIHAZ_COOKIE, yeni, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    path: "/",
    maxAge: CIHAZ_OMRU_SN,
  });
  return yeni;
}

async function anahtarlar(hesap: string) {
  return { cihaz: `hesap:${hesap}|cihaz:${await cihazKimligi()}`, genel: `hesap:${hesap}` };
}

export async function girisKilidi(hesap: string): Promise<GirisKilidi> {
  const { giris } = await sistemAyarlari();
  const pencereMs = giris.sureDk * 60 * 1000;
  const simdi = Date.now();
  const sonra = new Date(simdi - pencereMs);
  const a = await anahtarlar(hesap);
  const db = getDb();
  const [cihazZ, genelZ] = await Promise.all([
    db.girisDenemeZamanlari(a.cihaz, sonra),
    db.girisDenemeZamanlari(a.genel, sonra),
  ]);

  // Kilit, sınırı dolduran en eski denemenin süresi bitince açılır (zamanlar en yeni önce sıralı).
  const genelSinir = giris.deneme * GENEL_KAT;
  let acilis = 0;
  if (cihazZ.length >= giris.deneme) acilis = Date.parse(cihazZ[giris.deneme - 1]) + pencereMs;
  if (genelZ.length >= genelSinir) acilis = Math.max(acilis, Date.parse(genelZ[genelSinir - 1]) + pencereMs);
  const kilitli = acilis > simdi;
  return {
    kilitli,
    kalanHak: kilitli ? 0 : Math.max(0, giris.deneme - cihazZ.length),
    kalanDk: kilitli ? Math.max(1, Math.ceil((acilis - simdi) / 60000)) : 0,
  };
}

/** Hatalı denemeyi kaydeder ve güncel kilit durumunu döner (kalan hak uyarısı için). */
export async function basarisizGirisKaydet(hesap: string): Promise<GirisKilidi> {
  const a = await anahtarlar(hesap);
  await getDb().girisDenemesiEkle([a.cihaz, a.genel]);
  return girisKilidi(hesap);
}

/** Başarılı girişte bu cihazın ve hesabın genel sayacı sıfırlanır. */
export async function basariliGirisKaydet(hesap: string): Promise<void> {
  const a = await anahtarlar(hesap);
  const db = getDb();
  await Promise.all([db.girisDenemeleriniSil(a.cihaz), db.girisDenemeleriniSil(a.genel)]);
}

/** Şifre sıfırlanınca hesabın bütün cihazlardaki kilidi kalkar. */
export async function hesapKilidiniKaldir(hesap: string): Promise<void> {
  await getDb().hesapDenemeleriniSil(hesap);
}

export function kilitMesaji(k: GirisKilidi): string {
  return `Çok fazla hatalı deneme yapıldı. ${k.kalanDk} dakika sonra tekrar deneyin.`;
}

/** Hatalı denemeden sonra gösterilecek mesaj: kalan hak veya kilit süresi. */
export function hataliDenemeMesaji(temel: string, k: GirisKilidi): string {
  if (k.kilitli) return `${temel} ${kilitMesaji(k)}`;
  return `${temel} ${k.kalanHak} deneme hakkınız kaldı.`;
}

export async function eskiDenemeleriTemizle(): Promise<void> {
  // Panelde seçilebilen en uzun kilit süresinden eski kayıtlar silinir (24 saatlik özet için 1 gün tutulur).
  await getDb().eskiGirisDenemeleriniSil(new Date(Date.now() - 24 * 60 * 60 * 1000));
}

export interface GirisGuvenlikOzeti {
  /** Son 24 saatteki hatalı giriş denemesi. */
  basarisiz24Saat: number;
  /** Şu anda kilitli (hesap, cihaz) çifti sayısı. */
  kilitliCihaz: number;
  /** Genel sınıra takılıp tüm cihazlarda kilitlenen hesap sayısı. */
  genelKilitliHesap: number;
  deneme: number;
  sureDk: number;
}

/** Sistem paneli için: hatalı girişler ve şu anki kilitler. */
export async function girisGuvenlikOzeti(): Promise<GirisGuvenlikOzeti> {
  const { giris } = await sistemAyarlari();
  const db = getDb();
  const [gun, pencere] = await Promise.all([
    db.girisDenemeleri(new Date(Date.now() - 24 * 60 * 60 * 1000)),
    db.girisDenemeleri(new Date(Date.now() - giris.sureDk * 60 * 1000)),
  ]);
  const sayac = new Map<string, number>();
  for (const a of pencere) sayac.set(a, (sayac.get(a) ?? 0) + 1);
  const cihazAnahtari = (a: string) => a.includes("|cihaz:");
  const genel = (a: string) => a.startsWith("hesap:") && !cihazAnahtari(a);
  return {
    basarisiz24Saat: gun.filter(genel).length,
    kilitliCihaz: [...sayac].filter(([a, n]) => cihazAnahtari(a) && n >= giris.deneme).length,
    genelKilitliHesap: [...sayac].filter(([a, n]) => genel(a) && n >= giris.deneme * GENEL_KAT).length,
    deneme: giris.deneme,
    sureDk: giris.sureDk,
  };
}

/** Tüm giriş kilitlerini kaldırır (sistem yöneticisi). */
export async function tumEngelleriKaldir(): Promise<void> {
  await getDb().tumGirisDenemeleriniSil();
}
