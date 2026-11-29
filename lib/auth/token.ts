import { jwtVerify, SignJWT } from "jose";
import { sessionSecret } from "@/lib/env";
import type { Rol } from "@/lib/db/types";

export const OTURUM_COOKIE = "oturum";
export const OTURUM_SURESI_SN = 8 * 60 * 60;

export interface Oturum {
  sub: string;
  rol: Rol;
  /** Şifre sürümü; bkz. sifreSurumu. */
  sv: string;
}

const ROLLER: readonly Rol[] = ["ogrenci", "ogretmen", "idare", "sistem"];

export async function imzala(payload: Record<string, string>, audience: string, sureSn: number): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(`${sureSn}s`)
    .sign(sessionSecret());
}

export async function dogrula(token: string, audience: string): Promise<Record<string, unknown> | null> {
  try {
    const { payload } = await jwtVerify(token, sessionSecret(), { audience, algorithms: ["HS256"] });
    return payload;
  } catch {
    return null;
  }
}

export function oturumImzala(o: Oturum): Promise<string> {
  return imzala({ sub: o.sub, rol: o.rol, sv: o.sv }, OTURUM_COOKIE, OTURUM_SURESI_SN);
}

export async function oturumDogrula(token: string | undefined): Promise<Oturum | null> {
  if (!token) return null;
  const p = await dogrula(token, OTURUM_COOKIE);
  if (!p || typeof p.sub !== "string" || typeof p.sv !== "string") return null;
  if (!ROLLER.includes(p.rol as Rol)) return null;
  return { sub: p.sub, rol: p.rol as Rol, sv: p.sv };
}

export function rolAnasayfasi(rol: Rol): string {
  return rol === "ogrenci" ? "/ogrenci" : rol === "ogretmen" ? "/ogretmen" : rol === "sistem" ? "/sistem" : "/idare";
}

/** Sistem rolü idarenin her yerine girebilir; diğer roller yalnızca kendi bölümüne. */
export function bolumeErisir(rol: Rol, bolum: string): boolean {
  return rolAnasayfasi(rol) === bolum || (rol === "sistem" && bolum === "/idare");
}
