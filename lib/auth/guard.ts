import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/lib/db";
import type { Ogrenci, Ogretmen, PersonelRol } from "@/lib/db/types";
import { oturumIzi } from "./hash";
import { oturumOku } from "./session";

/** sifre_degismeli: öğrenci ilk şifresiyle girdi, panellere geçmeden kendi şifresini belirlemeli. */
export type OturumOgrenci = Omit<Ogrenci, "sifre_hash" | "ilk_sifre_hash"> & { sifre_degismeli: boolean };
export type OturumPersonel = Omit<Ogretmen, "sifre_hash">;

/** Şifre hash'i sayfa veya istemci bileşenlerine hiç ulaşmasın. */
function sifresiz<T extends { sifre_hash: unknown }>(kayit: T): Omit<T, "sifre_hash"> {
  const kopya: Partial<T> = { ...kayit };
  delete kopya.sifre_hash;
  return kopya as Omit<T, "sifre_hash">;
}

/** Öğrenci kendi şifresini belirlemediyse (veya sıfırlandıysa) ilk şifresiyle girer. */
export function ogrenciGirisHashi(o: Pick<Ogrenci, "sifre_hash" | "ilk_sifre_hash">): string | null {
  return o.sifre_hash ?? o.ilk_sifre_hash;
}

/**
 * Oturumu doğrular ve kullanıcıyı veritabanından yeniden okur. Kullanıcı silinmişse
 * veya şifresi değişmiş/sıfırlanmışsa oturum geçersiz sayılır. İstek başına bir kez çalışır.
 */
export const mevcutOgrenci = cache(async (): Promise<OturumOgrenci | null> => {
  const o = await oturumOku();
  if (!o || o.rol !== "ogrenci") return null;
  const ogrenci = await getDb().ogrenci(o.sub);
  const hash = ogrenci && ogrenciGirisHashi(ogrenci);
  if (!ogrenci || !hash || oturumIzi(hash, ogrenci.oturum_surumu) !== o.sv) return null;
  const kalan: Partial<Ogrenci> = { ...ogrenci };
  delete kalan.sifre_hash;
  delete kalan.ilk_sifre_hash;
  return { ...(kalan as Omit<Ogrenci, "sifre_hash" | "ilk_sifre_hash">), sifre_degismeli: ogrenci.sifre_hash === null };
});

export const mevcutPersonel = cache(async (): Promise<OturumPersonel | null> => {
  const o = await oturumOku();
  if (!o || o.rol === "ogrenci") return null;
  const personel = await getDb().ogretmen(o.sub);
  if (!personel || personel.rol !== o.rol || oturumIzi(personel.sifre_hash, personel.oturum_surumu) !== o.sv) return null;
  return sifresiz(personel);
});

export async function ogrenciGerekli(): Promise<OturumOgrenci> {
  const o = await mevcutOgrenci();
  // /cikis geçersiz çerezi siler; aksi halde proxy ile giriş ekranı arasında döngü oluşur.
  if (!o) redirect("/cikis?hedef=ogrenci");
  if (o.sifre_degismeli) redirect(ILK_SIFRE_SAYFASI);
  return o;
}

/** Sistem rolü, idarenin girebildiği her yere girer (idarenin üst yetkisidir). */
export function rolYetkili(rol: PersonelRol, roller: PersonelRol[]): boolean {
  return roller.includes(rol) || (rol === "sistem" && roller.includes("idare"));
}

/** İlk şifre ekranı: kendi şifresini henüz belirlememiş öğrenci veya personel panellere geçemez. */
export const ILK_SIFRE_SAYFASI = "/ilk-sifre";

export async function personelGerekli(...roller: PersonelRol[]): Promise<OturumPersonel> {
  const p = await mevcutPersonel();
  if (!p || !rolYetkili(p.rol, roller)) redirect("/cikis?hedef=personel");
  if (p.sifre_degismeli) redirect(ILK_SIFRE_SAYFASI);
  return p;
}
