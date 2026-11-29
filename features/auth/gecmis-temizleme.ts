/** İşlem geçmişi temizliğinde seçilebilenler: bu kadar günden eski kayıtlar veya hepsi. */
export const GECMIS_TEMIZLEME_SECENEKLERI = [
  { deger: "180", etiket: "180 günden eski kayıtlar" },
  { deger: "90", etiket: "90 günden eski kayıtlar" },
  { deger: "30", etiket: "30 günden eski kayıtlar" },
  { deger: "tumu", etiket: "Tüm kayıtlar" },
] as const;

export type GecmisTemizlemeKapsami =
  (typeof GECMIS_TEMIZLEME_SECENEKLERI)[number]["deger"];

/** Temizlenebilen geçmişler; formda biri veya ikisi seçilir. */
export const GECMIS_TURLERI = [
  { deger: "islem", etiket: "İşlem geçmişi" },
  { deger: "giris", etiket: "Giriş geçmişi" },
] as const;

export type GecmisTuru = (typeof GECMIS_TURLERI)[number]["deger"];

export type GecmisTemizlemeSayilari = Record<
  GecmisTuru,
  Record<GecmisTemizlemeKapsami, number>
>;
