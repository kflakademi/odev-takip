"use server";

import { z } from "zod";
import { mevcutOgrenci, mevcutPersonel } from "@/lib/auth/guard";
import { sistemAyarlari } from "@/lib/ayarlar";
import { bildirimGonder } from "@/lib/bildirim";
import { getDb } from "@/lib/db";
import type { Rol } from "@/lib/db/types";
import { vapid } from "@/lib/env";
import type { FormDurumu } from "@/lib/validations";

const base64url = (maks: number) => z.string().min(1).max(maks).regex(/^[A-Za-z0-9_-]+=*$/);

/** Tarayıcının PushSubscription.toJSON() çıktısı. Yalnızca https push servis adresleri kabul edilir. */
const abonelikSchema = z.object({
  endpoint: z.url({ protocol: /^https$/ }).max(1000),
  keys: z.object({ p256dh: base64url(200), auth: base64url(100) }),
});

/** Oturumdaki kullanıcı (öğrenci veya personel). Bildirim her rol için aynı şekilde kaydedilir. */
async function oturumdaki(): Promise<{ id: string; rol: Rol } | null> {
  const ogrenci = await mevcutOgrenci();
  if (ogrenci) return ogrenci.sifre_degismeli ? null : { id: ogrenci.id, rol: "ogrenci" };
  const personel = await mevcutPersonel();
  return personel ? { id: personel.id, rol: personel.rol } : null;
}

export async function abonelikKaydetAction(veri: unknown): Promise<FormDurumu> {
  const kullanici = await oturumdaki();
  if (!kullanici) return { hata: "Oturumunuz sona ermiş. Tekrar giriş yapın." };
  if (!vapid()) return { hata: "Bildirimler şu anda kullanılamıyor." };
  const v = abonelikSchema.safeParse(veri);
  if (!v.success) return { hata: "Bu tarayıcının bildirim aboneliği okunamadı." };
  await getDb().abonelikKaydet({
    kullanici_id: kullanici.id,
    rol: kullanici.rol,
    endpoint: v.data.endpoint,
    p256dh: v.data.keys.p256dh,
    auth: v.data.keys.auth,
  });
  return { tamam: true };
}

export async function abonelikSilAction(endpoint: string): Promise<FormDurumu> {
  const kullanici = await oturumdaki();
  if (!kullanici) return { hata: "Oturumunuz sona ermiş. Tekrar giriş yapın." };
  if (typeof endpoint !== "string" || endpoint.length > 1000) return { hata: "Abonelik bulunamadı." };
  await getDb().abonelikSil(endpoint, kullanici.id);
  return { tamam: true };
}

export async function denemeBildirimiAction(): Promise<FormDurumu> {
  const kullanici = await oturumdaki();
  if (!kullanici) return { hata: "Oturumunuz sona ermiş. Tekrar giriş yapın." };
  if (!(await sistemAyarlari()).bildirimlerAcik) {
    return { hata: "Bildirimler sistem yöneticisi tarafından geçici olarak kapatıldı." };
  }
  const sonuc = await bildirimGonder([kullanici.id], {
    baslik: "KFL Ödev Takip",
    govde: "Bildirimler açık. Yeni ödev ve teslim haberleri bu cihaza gelecek.",
    url: kullanici.rol === "ogrenci" ? "/ogrenci" : kullanici.rol === "ogretmen" ? "/ogretmen" : "/idare",
    tag: "deneme",
  });
  if (sonuc.gonderilen === 0) return { hata: "Deneme bildirimi gönderilemedi. Bildirimleri kapatıp yeniden açmayı deneyin." };
  return { tamam: true, mesaj: "Deneme bildirimi gönderildi. Birkaç saniye içinde gelmesi gerekir." };
}
