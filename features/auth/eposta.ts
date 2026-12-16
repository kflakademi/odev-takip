import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import type { OturumOgrenci } from "@/lib/auth/guard";
import { oturumIzi, sifreHashle } from "@/lib/auth/hash";
import type { Oturum } from "@/lib/auth/token";
import { getDb } from "@/lib/db";
import type { EpostaKoduAmaci, Ogrenci } from "@/lib/db/types";
import { epostaGonder } from "@/lib/eposta";
import { sessionSecret } from "@/lib/env";
import { islemKaydet, ogrenciEtiketi } from "@/lib/gecmis";
import { hesapKilidiniKaldir } from "./sinirlama";

// Öğrencinin e-posta adresi ve e-postayla şifre sıfırlama.
// - Kod 6 hanelidir, 15 dakika geçerlidir; yalnızca HMAC'i saklanır.
// - Yeni kod en erken 60 saniye sonra istenebilir. 24 saat içinde en fazla 5 kod gönderilir ve toplam 10 hatalı
//   deneme yapılabilir; yeni kod istemek hatalı deneme hakkını sıfırlamaz (tahminle ele geçirmeyi önler).

const KOD_OMRU_MS = 15 * 60 * 1000;
const TEKRAR_BEKLEME_MS = 60 * 1000;
const PENCERE_MS = 24 * 60 * 60 * 1000;
const EN_FAZLA_GONDERIM = 5;
const EN_FAZLA_DENEME = 10;

const GUNLUK_SINIR_HATASI = "Bugün için deneme hakkın doldu. Yarın tekrar dene ya da öğretmenine başvur.";

type Sonuc<T = object> = ({ tamam: true } & T) | { tamam: false; hata: string };

function kodHashi(ogrenciId: string, amac: EpostaKoduAmaci, kod: string): string {
  return createHmac("sha256", sessionSecret()).update(`${ogrenciId}:${amac}:${kod}`).digest("base64url");
}

/** "ege@gmail.com" -> "eg***@gmail.com": sıfırlamada kodun nereye gittiğini adresi açık etmeden gösterir. */
export function epostaMaskele(eposta: string): string {
  const [yerel, alan] = eposta.split("@");
  return `${yerel.slice(0, Math.min(2, yerel.length - 1))}***@${alan}`;
}

function epostaMetni(ad: string, amac: EpostaKoduAmaci, kod: string): { konu: string; metin: string } {
  const neIcin = amac === "dogrula" ? "E-posta adresini doğrulamak" : "Şifreni sıfırlamak";
  const yoksay =
    amac === "dogrula"
      ? "Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin."
      : "Bu isteği sen yapmadıysan şifren değişmez; bu e-postayı yok sayabilirsin.";
  return {
    konu: `KFL Ödev Takip kodun: ${kod}`,
    metin: `Merhaba ${ad},\n\n${neIcin} için kodun:\n\n${kod}\n\nKod 15 dakika geçerlidir. ${yoksay}\n\nKFL Ödev Takip`,
  };
}

async function kodGonder(ogrenci: Pick<Ogrenci, "id" | "ad">, amac: EpostaKoduAmaci, eposta: string): Promise<Sonuc> {
  const db = getDb();
  const simdi = Date.now();
  const onceki = await db.epostaKodu(ogrenci.id, amac);
  const pencere = onceki && Date.parse(onceki.ilk_at) > simdi - PENCERE_MS ? onceki : null;

  if (onceki) {
    const bekle = Date.parse(onceki.son_gonderim) + TEKRAR_BEKLEME_MS - simdi;
    if (bekle > 0) return { tamam: false, hata: `Yeni kod için ${Math.ceil(bekle / 1000)} saniye bekle.` };
  }
  if (pencere && (pencere.gonderim >= EN_FAZLA_GONDERIM || pencere.deneme >= EN_FAZLA_DENEME)) {
    return { tamam: false, hata: GUNLUK_SINIR_HATASI };
  }

  const kod = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const zaman = new Date(simdi).toISOString();
  await db.epostaKoduKaydet({
    ogrenci_id: ogrenci.id,
    amac,
    eposta,
    kod_hash: kodHashi(ogrenci.id, amac, kod),
    bitis: new Date(simdi + KOD_OMRU_MS).toISOString(),
    son_gonderim: zaman,
    ilk_at: pencere?.ilk_at ?? zaman,
    gonderim: (pencere?.gonderim ?? 0) + 1,
    deneme: pencere?.deneme ?? 0,
  });
  const { konu, metin } = epostaMetni(ogrenci.ad, amac, kod);
  if (!(await epostaGonder({ kime: eposta, konu, metin }))) {
    return { tamam: false, hata: "E-posta gönderilemedi. Biraz sonra tekrar dene." };
  }
  return { tamam: true };
}

/** Kodu doğrular; doğruysa kodu siler ve kodun gönderildiği adresi döner. Her tahmin bir hak harcar. */
async function kodDogrula(ogrenciId: string, amac: EpostaKoduAmaci, kod: string): Promise<Sonuc<{ eposta: string }>> {
  const db = getDb();
  const k = await db.epostaKodu(ogrenciId, amac);
  if (!k) return { tamam: false, hata: "Geçerli bir kod yok. Yeni kod iste." };
  if (k.deneme >= EN_FAZLA_DENEME) return { tamam: false, hata: GUNLUK_SINIR_HATASI };
  if (Date.parse(k.bitis) < Date.now()) return { tamam: false, hata: "Kodun süresi doldu. Yeni kod iste." };
  if (!(await db.epostaKoduDenemeHarca(ogrenciId, amac, k.deneme))) {
    return { tamam: false, hata: "Kod doğrulanamadı. Tekrar dene." };
  }
  const beklenen = Buffer.from(k.kod_hash);
  const gelen = Buffer.from(kodHashi(ogrenciId, amac, kod));
  if (beklenen.length !== gelen.length || !timingSafeEqual(beklenen, gelen)) {
    const kalan = EN_FAZLA_DENEME - (k.deneme + 1);
    return {
      tamam: false,
      hata: kalan > 0 ? `Kod hatalı. ${kalan} deneme hakkın kaldı.` : `Kod hatalı. ${GUNLUK_SINIR_HATASI}`,
    };
  }
  await db.epostaKoduSil(ogrenciId, amac);
  return { tamam: true, eposta: k.eposta };
}

/** Öğrencinin kendi doğrulanmış adresi (ayarlar sayfası için). */
export function ogrenciEpostasi(ogrenciId: string): Promise<string | null> {
  return getDb().ogrenciEpostasi(ogrenciId);
}

export function epostaDogrulamaKoduGonder(ogrenci: OturumOgrenci, eposta: string): Promise<Sonuc> {
  return kodGonder(ogrenci, "dogrula", eposta);
}

export async function epostaDogrula(ogrenci: OturumOgrenci, kod: string): Promise<Sonuc> {
  const sonuc = await kodDogrula(ogrenci.id, "dogrula", kod);
  if (!sonuc.tamam) return sonuc;
  const db = getDb();
  // Eski adrese gitmiş bir sıfırlama kodu varsa geçersiz olur.
  await Promise.all([db.ogrenciEpostasiKaydet(ogrenci.id, sonuc.eposta), db.epostaKoduSil(ogrenci.id, "sifirla")]);
  const sinif = await db.sinif(ogrenci.sinif_id);
  await islemKaydet(ogrenci, "sifre", "E-posta adresini ekledi", ogrenciEtiketi(ogrenci, sinif?.ad));
  return { tamam: true };
}

export async function epostaKaldir(ogrenci: OturumOgrenci): Promise<void> {
  const db = getDb();
  await Promise.all([db.ogrenciEpostasiSil(ogrenci.id), db.epostaKoduSil(ogrenci.id, "sifirla")]);
  const sinif = await db.sinif(ogrenci.sinif_id);
  await islemKaydet(ogrenci, "sifre", "E-posta adresini kaldırdı", ogrenciEtiketi(ogrenci, sinif?.ad));
}

/** Şifremi unuttum: okul numarasına kayıtlı adrese sıfırlama kodu gönderir; başarılıysa maskeli adresi döner. */
export async function sifirlamaKoduGonder(okulNo: string): Promise<Sonuc<{ maske: string }>> {
  const db = getDb();
  const o = await db.ogrenciByOkulNo(okulNo);
  if (!o || !o.ilk_sifre_hash) return { tamam: false, hata: "Bu okul numarası kayıtlı değil. Öğretmenine başvur." };
  const eposta = await db.ogrenciEpostasi(o.id);
  if (!eposta) {
    return {
      tamam: false,
      hata: "Hesabına e-posta adresi eklenmemiş. Şifreni öğretmenin sıfırlayabilir.",
    };
  }
  const sonuc = await kodGonder(o, "sifirla", eposta);
  return sonuc.tamam ? { tamam: true, maske: epostaMaskele(eposta) } : sonuc;
}

/** Kod doğruysa yeni şifreyi yazar, diğer oturumları kapatır, giriş kilidini kaldırır ve yeni oturumu döner. */
export async function sifreyiKodlaSifirla(okulNo: string, kod: string, sifre: string): Promise<Sonuc<{ oturum: Oturum }>> {
  const db = getDb();
  const o = await db.ogrenciByOkulNo(okulNo);
  if (!o) return { tamam: false, hata: "Bu okul numarası kayıtlı değil." };
  const sonuc = await kodDogrula(o.id, "sifirla", kod);
  if (!sonuc.tamam) return sonuc;
  const hash = await sifreHashle(sifre);
  await db.ogrenciSifreGuncelle(o.id, hash);
  const surum = await db.oturumSurumuArtir("ogrenciler", o.id);
  await hesapKilidiniKaldir(`ogrenci:${o.okul_no}`);
  const sinif = await db.sinif(o.sinif_id);
  await islemKaydet(o, "sifre", "Şifresini e-postayla sıfırladı", ogrenciEtiketi(o, sinif?.ad));
  return { tamam: true, oturum: { sub: o.id, rol: "ogrenci", sv: oturumIzi(hash, surum) } };
}
