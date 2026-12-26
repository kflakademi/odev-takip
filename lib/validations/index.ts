import { z } from "zod";
import { EN_FAZLA_FOTO } from "@/lib/storage/sinirlar";

const kirp = (s: unknown) => (typeof s === "string" ? s.trim() : s);

export const okulNoSchema = z.preprocess(
  kirp,
  z.string().regex(/^[0-9A-Za-z-]{1,20}$/, "Geçerli bir okul numarası girin."),
);

/**
 * Yeni belirlenen her şifre için ortak kural. Hem sunucu doğrulaması hem de formdaki tik listesi
 * bu tanımı kullanır. Türkçe harfler (Ç, Ğ, İ, Ö, Ş, Ü) de büyük/küçük harf sayılır.
 */
export const SIFRE_KURALLARI = [
  {
    id: "uzunluk",
    etiket: "En az 8 karakter",
    hata: "Şifre en az 8 karakter olmalı.",
    test: (s: string) => s.length >= 8,
  },
  {
    id: "buyuk",
    etiket: "En az bir büyük harf",
    hata: "Şifrede en az bir büyük harf olmalı.",
    test: (s: string) => /\p{Lu}/u.test(s),
  },
  {
    id: "kucuk",
    etiket: "En az bir küçük harf",
    hata: "Şifrede en az bir küçük harf olmalı.",
    test: (s: string) => /\p{Ll}/u.test(s),
  },
  {
    id: "rakam",
    etiket: "En az bir rakam",
    hata: "Şifrede en az bir rakam olmalı.",
    test: (s: string) => /\d/.test(s),
  },
] as const;

export function sifreKuralHatasi(sifre: string): string | null {
  return SIFRE_KURALLARI.find((k) => !k.test(sifre))?.hata ?? null;
}

// bcrypt en fazla 72 bayt işler.
export const sifreSchema = z
  .string()
  .max(72, "Şifre en fazla 72 karakter olabilir.")
  .superRefine((s, ctx) => {
    const hata = sifreKuralHatasi(s);
    if (hata) ctx.addIssue({ code: "custom", message: hata });
  });

export const ogrenciGirisSchema = z.object({ okulNo: okulNoSchema, sifre: z.string().min(1, "Şifrenizi girin.") });

/** Öğrenci ilk şifresinin ikinci parçası: TC kimlik numarasının son 4 hanesi. */
export const tcSon4Schema = z.preprocess(
  kirp,
  z.string().regex(/^[0-9]{4}$/, "TC kimlik numarasının son 4 hanesini girin."),
);

const kucukHarf = (s: unknown) => (typeof s === "string" ? s.trim().toLocaleLowerCase("tr") : s);

export const personelGirisSchema = z.object({
  kullaniciAdi: z.preprocess(kucukHarf, z.string().min(1, "Kullanıcı adını girin.").max(64)),
  sifre: z.string().min(1, "Şifrenizi girin."),
});

/** `datetime-local` değeri (Türkiye saati) ör. 2026-12-01T17:00 */
export const yerelTarih = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Geçerli bir son tarih seçin.");

/** Bir öğretmenin aynı anda ödev verebileceği en fazla sınıf. */
export const MAKS_ODEV_SINIFI = 30;

const odevAlanlari = z.object({
  maksFoto: z.coerce
    .number("Fotoğraf sayısını seçin.")
    .int("Fotoğraf sayısını seçin.")
    .min(1, "En az 1 fotoğraf olmalı.")
    .max(EN_FAZLA_FOTO, `En fazla ${EN_FAZLA_FOTO} fotoğraf seçilebilir.`),
  baslik: z.preprocess(kirp, z.string().min(1, "Başlık girin.").max(200, "Başlık en fazla 200 karakter olabilir.")),
  aciklama: z.preprocess(kirp, z.string().max(2000, "Açıklama en fazla 2000 karakter olabilir.")),
  sonTarih: yerelTarih,
  // Anahtar (switch) formda açıkken "on" gönderir, kapalıyken hiç göndermez.
  gecTeslim: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()),
});

export const odevOlusturSchema = odevAlanlari.extend({
  atamalar: z
    .array(z.object({ dersId: z.uuid("Sınıf seçin."), sinifId: z.uuid("Sınıf seçin.") }))
    .min(1, "Ödevin verileceği en az bir sınıf seçin.")
    .max(MAKS_ODEV_SINIFI, `Tek seferde en fazla ${MAKS_ODEV_SINIFI} sınıfa ödev verilebilir.`),
});

export const odevGuncelleSchema = odevAlanlari;

export const kararSchema = z
  .object({
    teslimId: z.uuid(),
    durum: z.enum(["onaylandi", "duzeltilmeli"]),
    not: z.preprocess(kirp, z.string().max(500, "Not en fazla 500 karakter olabilir.")).optional(),
    // İsteğe bağlı puan: boş bırakılabilir; yazılırsa 0-100 arası tam sayı.
    puan: z.preprocess(
      (v) => (v === null || v === undefined || (typeof v === "string" && v.trim() === "") ? undefined : Number(v)),
      z
        .number("Puan 0 ile 100 arasında bir sayı olmalı.")
        .int("Puan tam sayı olmalı.")
        .min(0, "Puan 0 ile 100 arasında olmalı.")
        .max(100, "Puan 0 ile 100 arasında olmalı.")
        .optional(),
    ),
  })
  .refine((v) => v.durum === "onaylandi" || (v.not ?? "").length > 0, {
    message: "Düzeltme istemek için bir not yazın.",
    path: ["not"],
  });

export const uuidSchema = z.uuid();

export const sinifOlusturSchema = z.object({
  ad: z.preprocess(kirp, z.string().min(1, "Sınıf adını girin.").max(20, "Sınıf adı en fazla 20 karakter olabilir.")),
});

/** Personel hesabının adı ve kullanıcı adı (öğretmen ve idare hesapları için ortak). */
export const personelBilgiSchema = z.object({
  adSoyad: z.preprocess(kirp, z.string().min(3, "Ad soyad girin.").max(100)),
  kullaniciAdi: z.preprocess(
    kucukHarf,
    z
      .string()
      .regex(/^[a-z0-9._-]{3,64}$/, "Kullanıcı adı 3-64 karakter olmalı (harf, rakam, nokta, tire, alt çizgi)."),
  ),
});

/** Kendi ad soyad ve kullanıcı adını değiştirme; onay için mevcut şifre istenir. */
export const bilgiDegistirSchema = personelBilgiSchema.extend({
  mevcutSifre: z.string().min(1, "Onay için mevcut şifrenizi girin."),
});

export const ogretmenOlusturSchema = personelBilgiSchema
  .extend({ sifre: sifreSchema, sifreTekrar: z.string() })
  .refine((v) => v.sifre === v.sifreTekrar, { message: "Şifreler eşleşmiyor.", path: ["sifreTekrar"] });

export const atamaSchema = z.object({
  ogretmenId: z.uuid("Öğretmen seçin."),
  sinifId: z.uuid("Sınıf seçin."),
  dersAdi: z.preprocess(
    kirp,
    z.string().min(1, "Ders adını girin.").max(60, "Ders adı en fazla 60 karakter olabilir."),
  ),
});

const adAlani = (etiket: string) =>
  z.preprocess(kirp, z.string().min(1, `${etiket} girin.`).max(60, `${etiket} en fazla 60 karakter olabilir.`));

export const ogrenciGuncelleSchema = z.object({
  ad: adAlani("Ad"),
  soyad: adAlani("Soyad"),
  sinifId: z.uuid("Sınıf seçin."),
});

export const ogrenciOlusturSchema = ogrenciGuncelleSchema.extend({ okulNo: okulNoSchema, tcSon4: tcSon4Schema });

/** Düzenlemede TC son 4 hane isteğe bağlıdır: boş bırakılırsa ilk şifre değişmez. */
export const ogrenciDuzenleSchema = ogrenciGuncelleSchema.extend({
  tcSon4: z.preprocess((s) => (kirp(s) === "" ? undefined : s), tcSon4Schema.optional()),
});

export const sifreDegistirSchema = z
  .object({ mevcutSifre: z.string().min(1, "Mevcut şifrenizi girin."), sifre: sifreSchema, sifreTekrar: z.string() })
  .refine((v) => v.sifre === v.sifreTekrar, { message: "Yeni şifreler eşleşmiyor.", path: ["sifreTekrar"] })
  .refine((v) => v.sifre !== v.mevcutSifre, { message: "Yeni şifre mevcut şifreden farklı olmalı.", path: ["sifre"] });

export const yeniSifreSchema = z
  .object({ sifre: sifreSchema, sifreTekrar: z.string() })
  .refine((v) => v.sifre === v.sifreTekrar, { message: "Şifreler eşleşmiyor.", path: ["sifreTekrar"] });

export const epostaSchema = z.preprocess(
  (s) => (typeof s === "string" ? s.trim().toLowerCase() : s),
  z.email("Geçerli bir e-posta adresi gir.").max(254, "E-posta adresi çok uzun."),
);

/** E-postayla gönderilen 6 haneli kod; aradaki boşluklar yok sayılır. */
export const epostaKoduSchema = z.preprocess(
  (s) => (typeof s === "string" ? s.replace(/\s/g, "") : s),
  z.string().regex(/^[0-9]{6}$/, "E-postadaki 6 haneli kodu gir."),
);

/** Form gönderimlerinde ortak dönüş tipi. */
export type FormDurumu = { hata?: string; tamam?: boolean; mesaj?: string } | undefined;

export function ilkHata(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Geçersiz bilgi.";
}
