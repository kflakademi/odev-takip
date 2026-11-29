import "server-only";
import { cookies } from "next/headers";
import { isProduction } from "@/lib/env";
import { OTURUM_COOKIE, OTURUM_SURESI_SN, oturumDogrula, oturumImzala, type Oturum } from "./token";

export async function oturumAc(o: Oturum): Promise<void> {
  const token = await oturumImzala(o);
  (await cookies()).set(OTURUM_COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: OTURUM_SURESI_SN,
  });
}

export async function oturumOku(): Promise<Oturum | null> {
  return oturumDogrula((await cookies()).get(OTURUM_COOKIE)?.value);
}

export async function oturumKapat(): Promise<void> {
  (await cookies()).delete(OTURUM_COOKIE);
}
