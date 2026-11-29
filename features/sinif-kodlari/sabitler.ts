/** Öğretmenin kod oluştururken seçebileceği geçerlilik süreleri (dakika). */
export const KOD_SURELERI = [5, 10, 15, 30] as const;

export type KodSuresi = (typeof KOD_SURELERI)[number];

/** Seçim yapılmazsa kod bu kadar dakika geçerli olur. */
export const VARSAYILAN_KOD_SURESI: KodSuresi = 15;
