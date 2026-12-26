import "server-only";
import { timingSafeEqual } from "node:crypto";
import { cronSecret } from "@/lib/env";

/** Zamanlanmış görev isteği mi: Authorization: Bearer CRON_SECRET (sabit sürede karşılaştırılır). */
export function cronYetkili(request: Request): boolean {
  const secret = cronSecret();
  if (!secret) return false;
  const beklenen = Buffer.from(`Bearer ${secret}`);
  const gelen = Buffer.from(request.headers.get("authorization") ?? "");
  return gelen.length === beklenen.length && timingSafeEqual(gelen, beklenen);
}
