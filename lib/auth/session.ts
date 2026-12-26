import "server-only";
import { cookies } from "next/headers";
import { OTURUM_COOKIE, OTURUM_COOKIE_AYARI, oturumDogrula, oturumImzala, type Oturum } from "./token";

export async function oturumAc(o: Oturum): Promise<void> {
  const token = await oturumImzala(o);
  (await cookies()).set(OTURUM_COOKIE, token, OTURUM_COOKIE_AYARI);
}

export async function oturumOku(): Promise<Oturum | null> {
  return oturumDogrula((await cookies()).get(OTURUM_COOKIE)?.value);
}

export async function oturumKapat(): Promise<void> {
  (await cookies()).delete(OTURUM_COOKIE);
}
