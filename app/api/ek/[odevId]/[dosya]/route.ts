import { mevcutOgrenci, mevcutPersonel, rolYetkili } from "@/lib/auth/guard";
import { ogrenciOdeveErisir, ogretmenOdeveErisir } from "@/lib/auth/yetki";
import { getDb } from "@/lib/db";
import type { Odev } from "@/lib/db/types";
import { getStorage } from "@/lib/storage";
import { uuidSchema } from "@/lib/validations";

/** Ödevi gören herkes (sınıftaki öğrenci, ödevi veren öğretmen, idare ve sistem) ekini açabilir. */
async function erisebilir(odev: Odev): Promise<boolean> {
  const personel = await mevcutPersonel();
  if (personel) {
    if (personel.sifre_degismeli) return false;
    if (rolYetkili(personel.rol, ["idare"])) return true;
    return personel.rol === "ogretmen" && (await ogretmenOdeveErisir(personel.id, odev));
  }
  const ogrenci = await mevcutOgrenci();
  return !!ogrenci && !ogrenci.sifre_degismeli && (await ogrenciOdeveErisir(ogrenci, odev));
}

/** Ödev ekine kısa süreli imzalı depo adresiyle yönlendirir; sayfa açık kalsa da her tıklamada adres tazelenir. */
export async function GET(_: Request, ctx: RouteContext<"/api/ek/[odevId]/[dosya]">) {
  const { odevId, dosya } = await ctx.params;
  const id = uuidSchema.safeParse(odevId);
  if (!id.success) return new Response("Bulunamadı", { status: 404 });
  const odev = await getDb().odev(id.data);
  const ek = odev?.ekler.find((k) => k.yol === `ekler/${id.data}/${dosya}`);
  if (!odev || !ek || !(await erisebilir(odev))) return new Response("Bulunamadı", { status: 404 });
  const url = await getStorage().imzaliUrl(ek.yol);
  return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, no-store" } });
}
