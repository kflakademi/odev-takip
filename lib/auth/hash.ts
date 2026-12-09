import bcrypt from "bcryptjs";
import { createHash } from "node:crypto";

const MALIYET = 10;

// Kullanıcı bulunamadığında da karşılaştırma yapılarak yanıt süresi eşitlenir.
const SAHTE_HASH = bcrypt.hashSync("kullanici-yok", MALIYET);

export function sifreHashle(sifre: string): Promise<string> {
  return bcrypt.hash(sifre, MALIYET);
}

export function sifreDogrula(sifre: string, hash: string | null): Promise<boolean> {
  return bcrypt.compare(sifre, hash ?? SAHTE_HASH).then((ok) => ok && hash !== null);
}

/** Öğrenci ilk şifresi "okulno.tcson4" biçimindedir (ör. 160.2820); yalnızca hash'i saklanır. */
export function ilkSifreHashle(okulNo: string, tcSon4: string): Promise<string> {
  return sifreHashle(`${okulNo}.${tcSon4}`);
}

/** Şifre değişince (veya sıfırlanınca) eski oturumları geçersiz kılmak için oturuma yazılan kısa iz. */
export function sifreSurumu(hash: string): string {
  return createHash("sha256").update(hash).digest("base64url").slice(0, 16);
}

/**
 * Oturuma yazılan iz: şifre değişince veya "tüm cihazlardan çıkış" ile oturum sürümü artınca değişir ve eski
 * oturumlar geçersiz olur. Sürüm 0 iken eski hesapla aynıdır (yayına alınca açık oturumlar düşmesin).
 */
export function oturumIzi(hash: string, oturumSurumu: number): string {
  if (!oturumSurumu) return sifreSurumu(hash);
  return createHash("sha256").update(`${hash}:${oturumSurumu}`).digest("base64url").slice(0, 16);
}
