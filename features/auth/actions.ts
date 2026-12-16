"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import {
  ILK_SIFRE_SAYFASI,
  mevcutOgrenci,
  mevcutPersonel,
  ogrenciGerekli,
  personelGerekli,
} from "@/lib/auth/guard";
import { oturumAc, oturumKapat } from "@/lib/auth/session";
import { rolAnasayfasi, type Oturum } from "@/lib/auth/token";
import {
  bilgiDegistirSchema,
  epostaKoduSchema,
  epostaSchema,
  ilkHata,
  ogrenciGirisSchema,
  okulNoSchema,
  personelGirisSchema,
  sifreDegistirSchema,
  uuidSchema,
  yeniSifreSchema,
  type FormDurumu,
} from "@/lib/validations";
import * as auth from "./service";
import { islemKaydet } from "@/lib/gecmis";
import { getDb } from "@/lib/db";
import {
  GECMIS_TEMIZLEME_SECENEKLERI,
  GECMIS_TURLERI,
} from "./gecmis-temizleme";
import { DOGRULAMA_HATASI, girisDogrulamasiGectiMi } from "@/lib/turnstile";
import {
  basariliGirisKaydet,
  basarisizGirisKaydet,
  girisKilidi,
  hataliDenemeMesaji,
  kilitMesaji,
  tumEngelleriKaldir,
} from "./sinirlama";
import { girisKaydet } from "./giris-gecmisi";
import {
  epostaDogrula,
  epostaDogrulamaKoduGonder,
  epostaKaldir,
  sifirlamaKoduGonder,
  sifreyiKodlaSifirla,
} from "./eposta";

export type OgrenciGirisDurumu = {
  adim: "okul-no" | "sifre";
  okulNo: string;
  hata?: string;
};

const deger = (fd: FormData, k: string) => String(fd.get(k) ?? "");

const OKUL_NO_HATASI: Record<"bulunamadi" | "tanimsiz" | "kapali", string> = {
  bulunamadi: "Bu okul numarası kayıtlı değil. Öğretmenine başvur.",
  tanimsiz: "Hesabının giriş bilgileri henüz tanımlanmamış. Öğretmenine veya okul idaresine başvur.",
  kapali: "İlk giriş şu anda kapalı. Öğretmenine veya okul idaresine başvur.",
};

export async function ogrenciGirisAction(
  onceki: OgrenciGirisDurumu,
  fd: FormData,
): Promise<OgrenciGirisDurumu> {
  const islem = deger(fd, "islem");

  if (islem === "geri") return { adim: "okul-no", okulNo: onceki.okulNo };

  if (islem === "okul-no") {
    const no = okulNoSchema.safeParse(fd.get("okulNo"));
    if (!no.success)
      return {
        adim: "okul-no",
        okulNo: deger(fd, "okulNo"),
        hata: ilkHata(no.error),
      };
    const adim = await auth.ogrenciGirisAdimi(no.data);
    if (adim !== "sifre")
      return { adim: "okul-no", okulNo: no.data, hata: OKUL_NO_HATASI[adim] };
    return { adim, okulNo: no.data };
  }

  if (islem === "sifre") {
    const v = ogrenciGirisSchema.safeParse({
      okulNo: onceki.okulNo,
      sifre: fd.get("sifre"),
    });
    if (!v.success) return { ...onceki, adim: "sifre", hata: ilkHata(v.error) };
    const hesap = `ogrenci:${v.data.okulNo}`;
    const kilit = await girisKilidi(hesap);
    if (kilit.kilitli)
      return { ...onceki, adim: "sifre", hata: kilitMesaji(kilit) };
    if (!(await girisDogrulamasiGectiMi(fd)))
      return { ...onceki, adim: "sifre", hata: DOGRULAMA_HATASI };
    const sonuc = await auth.ogrenciGiris(v.data.okulNo, v.data.sifre);
    if (!sonuc) {
      const yeni = await basarisizGirisKaydet(hesap);
      return {
        ...onceki,
        adim: "sifre",
        hata: hataliDenemeMesaji("Okul numarası veya şifre hatalı.", yeni),
      };
    }
    await basariliGirisKaydet(hesap);
    await oturumAc(sonuc.oturum);
    await girisKaydet(sonuc.oturum);
    // İlk şifreyle girdiyse önce kendi şifresini belirler.
    redirect(sonuc.sifreDegismeli ? ILK_SIFRE_SAYFASI : "/ogrenci");
  }

  return { adim: "okul-no", okulNo: "" };
}

export type PersonelGirisDurumu =
  { hata?: string; kullaniciAdi?: string } | undefined;

export async function personelGirisAction(
  _: PersonelGirisDurumu,
  fd: FormData,
): Promise<PersonelGirisDurumu> {
  const kullaniciAdi = String(fd.get("kullaniciAdi") ?? "").slice(0, 64);
  const v = personelGirisSchema.safeParse({
    kullaniciAdi,
    sifre: fd.get("sifre"),
  });
  if (!v.success) return { hata: ilkHata(v.error), kullaniciAdi };
  const hesap = `personel:${v.data.kullaniciAdi}`;
  const kilit = await girisKilidi(hesap);
  if (kilit.kilitli) return { hata: kilitMesaji(kilit), kullaniciAdi };
  if (!(await girisDogrulamasiGectiMi(fd)))
    return { hata: DOGRULAMA_HATASI, kullaniciAdi };
  const oturum = await auth.personelGiris(v.data.kullaniciAdi, v.data.sifre);
  if (!oturum) {
    const yeni = await basarisizGirisKaydet(hesap);
    return {
      hata: hataliDenemeMesaji("Kullanıcı adı veya şifre hatalı.", yeni),
      kullaniciAdi,
    };
  }
  await basariliGirisKaydet(hesap);
  await oturumAc(oturum);
  await girisKaydet(oturum);
  // İlk şifreyle girdiyse önce kendi şifresini belirler.
  const p = await auth.personelBilgisi(oturum.sub);
  redirect(p?.sifre_degismeli ? ILK_SIFRE_SAYFASI : rolAnasayfasi(oturum.rol));
}

/** İlk şifreyle giren öğrenci veya personel kendi şifresini belirler. */
export async function ilkSifreBelirleAction(
  _: FormDurumu,
  fd: FormData,
): Promise<FormDurumu> {
  const [ogrenci, personel] = await Promise.all([mevcutOgrenci(), mevcutPersonel()]);
  const v = yeniSifreSchema.safeParse({
    sifre: fd.get("sifre"),
    sifreTekrar: fd.get("sifreTekrar"),
  });
  if (!v.success) return { hata: ilkHata(v.error) };
  const sonuc = ogrenci
    ? await auth.ogrenciIlkSifreBelirle(ogrenci.id, v.data.sifre)
    : personel
      ? await auth.personelIlkSifreBelirle(personel.id, v.data.sifre)
      : redirect("/cikis");
  if (!sonuc.tamam) return { hata: sonuc.hata };
  await oturumAc(sonuc.oturum);
  redirect(rolAnasayfasi(sonuc.oturum.rol));
}

/** Öğrenci: bu cihaz dışındaki bütün oturumlarını kapatır. */
export async function ogrenciOturumlariKapatAction(): Promise<FormDurumu> {
  const ogrenci = await ogrenciGerekli();
  return digerOturumlariKapat("ogrenci", ogrenci.id);
}

/** Personel (öğretmen, idare, sistem): bu cihaz dışındaki bütün oturumlarını kapatır. */
export async function personelOturumlariKapatAction(): Promise<FormDurumu> {
  const personel = await personelGerekli("ogretmen", "idare");
  return digerOturumlariKapat("personel", personel.id);
}

async function digerOturumlariKapat(
  rol: "ogrenci" | "personel",
  id: string,
): Promise<FormDurumu> {
  const oturum = await auth.digerOturumlariKapat(rol, id);
  if (!oturum)
    return { hata: "Oturumlar kapatılamadı. Lütfen tekrar deneyin." };
  await oturumAc(oturum);
  return {
    tamam: true,
    mesaj:
      "Diğer cihazlardaki oturumlar kapatıldı. Bu cihazda oturumunuz açık kalır.",
  };
}

export async function cikisAction(): Promise<void> {
  await oturumKapat();
  redirect("/");
}

export async function sifreSifirlaAction(
  ogrenciId: string,
): Promise<FormDurumu> {
  const personel = await personelGerekli("ogretmen", "idare");
  const id = uuidSchema.safeParse(ogrenciId);
  if (!id.success || !(await auth.ogrenciSifreSifirla(personel, id.data))) {
    return { hata: "Bu öğrencinin şifresini sıfırlama yetkiniz yok." };
  }
  refresh();
  return {
    tamam: true,
    mesaj:
      "Şifre sıfırlandı. Öğrenci okul numarası ve TC kimlik numarasının son 4 hanesiyle (ör. 999.1111) girip yeni şifresini belirleyecek.",
  };
}

function sifreDegistirmeVerisi(fd: FormData) {
  return sifreDegistirSchema.safeParse({
    mevcutSifre: fd.get("mevcutSifre"),
    sifre: fd.get("sifre"),
    sifreTekrar: fd.get("sifreTekrar"),
  });
}

/** Şifre değişiminin ortak akışı: doğrulama, deneme sınırı, değişim ve bu cihazda oturumu yenileme. */
async function sifreDegistir(
  hesap: string,
  fd: FormData,
  degistir: (mevcut: string, yeni: string) => Promise<Oturum | null>,
): Promise<FormDurumu> {
  const v = sifreDegistirmeVerisi(fd);
  if (!v.success) return { hata: ilkHata(v.error) };
  const kilit = await girisKilidi(hesap);
  if (kilit.kilitli) return { hata: kilitMesaji(kilit) };
  const oturum = await degistir(v.data.mevcutSifre, v.data.sifre);
  if (!oturum)
    return {
      hata: hataliDenemeMesaji(
        "Mevcut şifre hatalı.",
        await basarisizGirisKaydet(hesap),
      ),
    };
  await basariliGirisKaydet(hesap);
  await oturumAc(oturum);
  return {
    tamam: true,
    mesaj: "Şifre değiştirildi. Diğer cihazlardaki oturumlar kapatıldı.",
  };
}

export async function sifreDegistirAction(
  _: FormDurumu,
  fd: FormData,
): Promise<FormDurumu> {
  const ogrenci = await ogrenciGerekli();
  return sifreDegistir(`ogrenci:${ogrenci.okul_no}`, fd, (m, y) =>
    auth.ogrenciSifreDegistir(ogrenci.id, m, y),
  );
}

export async function personelSifreDegistirAction(
  _: FormDurumu,
  fd: FormData,
): Promise<FormDurumu> {
  const personel = await personelGerekli("ogretmen", "idare");
  return sifreDegistir(`personel:${personel.kullanici_adi}`, fd, (m, y) =>
    auth.personelSifreDegistir(personel.id, m, y),
  );
}

/**
 * Sistem yöneticisi kendi ad soyad ve kullanıcı adını değiştirir. Mevcut şifre onay olarak istenir; yanlış şifre
 * hatalı giriş denemesi sayılır (deneme sınırı şifre değiştirmedeki gibi). Şifre değişmediği için oturum açık kalır.
 */
export async function sistemBilgiDegistirAction(
  _: FormDurumu,
  fd: FormData,
): Promise<FormDurumu> {
  const sistem = await personelGerekli("sistem");
  const v = bilgiDegistirSchema.safeParse({
    adSoyad: fd.get("adSoyad"),
    kullaniciAdi: fd.get("kullaniciAdi"),
    mevcutSifre: fd.get("mevcutSifre"),
  });
  if (!v.success) return { hata: ilkHata(v.error) };
  const yeni = { ad_soyad: v.data.adSoyad, kullanici_adi: v.data.kullaniciAdi };
  if (
    yeni.ad_soyad === sistem.ad_soyad &&
    yeni.kullanici_adi === sistem.kullanici_adi
  ) {
    return { hata: "Herhangi bir bilgiyi değiştirmediniz." };
  }

  const hesap = `personel:${sistem.kullanici_adi}`;
  const kilit = await girisKilidi(hesap);
  if (kilit.kilitli) return { hata: kilitMesaji(kilit) };
  const sonuc = await auth.personelBilgiDegistir(
    sistem.id,
    v.data.mevcutSifre,
    yeni,
  );
  if (sonuc === "sifre-hatali") {
    return {
      hata: hataliDenemeMesaji(
        "Mevcut şifre hatalı.",
        await basarisizGirisKaydet(hesap),
      ),
    };
  }
  if (sonuc === "kullanici-adi-alinmis")
    return {
      hata: `"${yeni.kullanici_adi}" kullanıcı adı zaten kullanılıyor.`,
    };
  await basariliGirisKaydet(hesap);

  const degisenler = [
    sistem.ad_soyad !== yeni.ad_soyad && `Eski adı: ${sistem.ad_soyad}`,
    sistem.kullanici_adi !== yeni.kullanici_adi &&
      `Eski kullanıcı adı: ${sistem.kullanici_adi}`,
  ].filter(Boolean);
  await islemKaydet(
    { ...sistem, ...yeni },
    "sistem",
    "Kendi hesap bilgilerini değiştirdi",
    `${yeni.ad_soyad} (${yeni.kullanici_adi})`,
    degisenler.join(" · "),
  );
  refresh();
  return {
    tamam: true,
    mesaj:
      sistem.kullanici_adi !== yeni.kullanici_adi
        ? `Bilgileriniz güncellendi. Bundan sonra "${yeni.kullanici_adi}" kullanıcı adıyla giriş yapın.`
        : "Bilgileriniz güncellendi.",
  };
}

/**
 * Sistem yöneticisi: veritabanında yer açmak için seçilen geçmişleri (işlem ve/veya giriş geçmişi) temizler.
 * Önemli ve geri alınamaz bir işlem
 * olduğu için mevcut şifre istenir; yanlış şifre hatalı giriş denemesi sayılır. Temizlikten sonra kimin ne
 * kadar kayıt sildiği yeni bir kayıt olarak yazılır (geçmiş tamamen izsiz kalmaz).
 */
export async function islemGecmisiniTemizleAction(
  _: FormDurumu,
  fd: FormData,
): Promise<FormDurumu> {
  const sistem = await personelGerekli("sistem");
  const kapsam = String(fd.get("kapsam") ?? "");
  const mevcutSifre = String(fd.get("mevcutSifre") ?? "");
  const secilen = fd.getAll("tur").map(String);
  const turler = GECMIS_TURLERI.filter((t) => secilen.includes(t.deger));
  if (turler.length === 0) return { hata: "Temizlenecek geçmişi seçin." };
  if (!GECMIS_TEMIZLEME_SECENEKLERI.some((s) => s.deger === kapsam))
    return { hata: "Neyin silineceğini seçin." };
  if (!mevcutSifre) return { hata: "Onay için mevcut şifrenizi girin." };

  const hesap = `personel:${sistem.kullanici_adi}`;
  const kilit = await girisKilidi(hesap);
  if (kilit.kilitli) return { hata: kilitMesaji(kilit) };
  if (!(await auth.personelSifreDogrula(sistem.id, mevcutSifre))) {
    return {
      hata: hataliDenemeMesaji(
        "Mevcut şifre hatalı.",
        await basarisizGirisKaydet(hesap),
      ),
    };
  }
  await basariliGirisKaydet(hesap);

  const once =
    kapsam === "tumu"
      ? undefined
      : new Date(Date.now() - Number(kapsam) * 864e5);
  const db = getDb();
  const sonuclar = await Promise.all(
    turler.map(async (t) => ({
      etiket: t.etiket,
      silinen: await (t.deger === "islem"
        ? db.eskiIslemleriSil(once)
        : db.eskiGirisKayitlariniSil(once)),
    })),
  );
  const silinen = sonuclar.reduce((a, s) => a + s.silinen, 0);
  await islemKaydet(
    sistem,
    "sistem",
    `${turler.map((t) => t.etiket).join(" ve ")} temizlendi`,
    kapsam === "tumu" ? "Tüm kayıtlar" : `${kapsam} günden eski kayıtlar`,
    sonuclar.map((s) => `${s.etiket}: ${s.silinen} kayıt silindi`).join(", "),
  );
  refresh();
  return {
    tamam: true,
    mesaj:
      silinen === 0
        ? "Silinecek kayıt yoktu."
        : `${silinen.toLocaleString("tr-TR")} kayıt silindi.`,
  };
}

/** Sistem yöneticisi: hatalı denemeler yüzünden kilitlenen tüm hesap ve IP engellerini kaldırır. */
export async function girisEngelleriniKaldirAction(): Promise<FormDurumu> {
  const sistem = await personelGerekli("sistem");
  await tumEngelleriKaldir();
  await islemKaydet(
    sistem,
    "sistem",
    "Giriş kilitlerini kaldırdı",
    "Tüm hesaplar",
  );
  refresh();
  return { tamam: true, mesaj: "Tüm giriş kilitleri kaldırıldı." };
}

export type SifreSifirlamaDurumu = {
  adim: "okul-no" | "kod";
  okulNo: string;
  /** Kodun gönderildiği adres, maskeli (ör. eg***@gmail.com). */
  maske?: string;
  hata?: string;
  mesaj?: string;
};

/** Şifremi unuttum: okul numarasına kayıtlı adrese kod gönderir; kod ve yeni şifreyle şifreyi sıfırlayıp giriş yapar. */
export async function sifreSifirlamaAction(
  onceki: SifreSifirlamaDurumu,
  fd: FormData,
): Promise<SifreSifirlamaDurumu> {
  const islem = deger(fd, "islem");

  if (islem === "geri") return { adim: "okul-no", okulNo: onceki.okulNo };

  if (islem === "okul-no") {
    const no = okulNoSchema.safeParse(fd.get("okulNo"));
    if (!no.success) return { adim: "okul-no", okulNo: deger(fd, "okulNo"), hata: ilkHata(no.error) };
    if (!(await girisDogrulamasiGectiMi(fd))) return { adim: "okul-no", okulNo: no.data, hata: DOGRULAMA_HATASI };
    const sonuc = await sifirlamaKoduGonder(no.data);
    if (!sonuc.tamam) return { adim: "okul-no", okulNo: no.data, hata: sonuc.hata };
    return { adim: "kod", okulNo: no.data, maske: sonuc.maske };
  }

  if (islem === "tekrar") {
    const sonuc = await sifirlamaKoduGonder(onceki.okulNo);
    if (!sonuc.tamam) return { ...onceki, adim: "kod", hata: sonuc.hata, mesaj: undefined };
    return { ...onceki, adim: "kod", maske: sonuc.maske, hata: undefined, mesaj: "Yeni kod gönderildi." };
  }

  if (islem === "kod") {
    const kod = epostaKoduSchema.safeParse(fd.get("kod"));
    if (!kod.success) return { ...onceki, adim: "kod", hata: ilkHata(kod.error), mesaj: undefined };
    const sifre = yeniSifreSchema.safeParse({ sifre: fd.get("sifre"), sifreTekrar: fd.get("sifreTekrar") });
    if (!sifre.success) return { ...onceki, adim: "kod", hata: ilkHata(sifre.error), mesaj: undefined };
    const sonuc = await sifreyiKodlaSifirla(onceki.okulNo, kod.data, sifre.data.sifre);
    if (!sonuc.tamam) return { ...onceki, adim: "kod", hata: sonuc.hata, mesaj: undefined };
    await oturumAc(sonuc.oturum);
    await girisKaydet(sonuc.oturum);
    redirect("/ogrenci");
  }

  return { adim: "okul-no", okulNo: "" };
}

export type EpostaAyarDurumu = {
  adim: "adres" | "kod";
  eposta?: string;
  hata?: string;
  mesaj?: string;
  /** Adres doğrulanıp kaydedildi. */
  tamam?: boolean;
};

/** Öğrenci ayarları: e-posta adresine kod gönderir ve kodla adresi doğrulayıp kaydeder. */
export async function epostaAyarAction(onceki: EpostaAyarDurumu, fd: FormData): Promise<EpostaAyarDurumu> {
  const ogrenci = await ogrenciGerekli();
  const islem = deger(fd, "islem");

  if (islem === "geri") return { adim: "adres", eposta: onceki.eposta };

  if (islem === "gonder" || islem === "tekrar") {
    const v = epostaSchema.safeParse(islem === "gonder" ? fd.get("eposta") : onceki.eposta);
    if (!v.success) return { adim: "adres", eposta: deger(fd, "eposta"), hata: ilkHata(v.error) };
    const sonuc = await epostaDogrulamaKoduGonder(ogrenci, v.data);
    if (!sonuc.tamam) return { adim: islem === "gonder" ? "adres" : "kod", eposta: v.data, hata: sonuc.hata };
    return { adim: "kod", eposta: v.data, mesaj: islem === "tekrar" ? "Yeni kod gönderildi." : undefined };
  }

  if (islem === "dogrula") {
    const kod = epostaKoduSchema.safeParse(fd.get("kod"));
    if (!kod.success) return { ...onceki, adim: "kod", hata: ilkHata(kod.error), mesaj: undefined };
    const sonuc = await epostaDogrula(ogrenci, kod.data);
    if (!sonuc.tamam) return { ...onceki, adim: "kod", hata: sonuc.hata, mesaj: undefined };
    refresh();
    return { adim: "adres", tamam: true };
  }

  return { adim: "adres" };
}

export async function epostaKaldirAction(): Promise<FormDurumu> {
  const ogrenci = await ogrenciGerekli();
  await epostaKaldir(ogrenci);
  refresh();
  return { tamam: true, mesaj: "E-posta adresin kaldırıldı." };
}
