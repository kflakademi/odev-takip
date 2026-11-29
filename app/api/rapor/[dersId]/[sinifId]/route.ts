import { mevcutPersonel } from "@/lib/auth/guard";
import { islemKaydet } from "@/lib/gecmis";
import { sinifRaporu } from "@/features/raporlar/excel";
import { uuidSchema } from "@/lib/validations";

/** Öğretmen: atandığı sınıf-ders için öğrenci öğrenci Excel raporu indirir. */
export async function GET(_: Request, ctx: RouteContext<"/api/rapor/[dersId]/[sinifId]">) {
  const { dersId, sinifId } = await ctx.params;
  const ogretmen = await mevcutPersonel();
  if (!ogretmen || ogretmen.rol !== "ogretmen" || ogretmen.sifre_degismeli) {
    return new Response("Yetkisiz", { status: 401 });
  }
  if (!uuidSchema.safeParse(dersId).success || !uuidSchema.safeParse(sinifId).success) {
    return new Response("Bulunamadı", { status: 404 });
  }
  const rapor = await sinifRaporu(ogretmen, dersId, sinifId);
  if (!rapor) return new Response("Bulunamadı", { status: 404 });
  await islemKaydet(ogretmen, "odev", "Sınıf raporu indirdi", rapor.dosyaAdi.replace(/\.xlsx$/, ""));
  return new Response(rapor.veri, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(rapor.dosyaAdi)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
