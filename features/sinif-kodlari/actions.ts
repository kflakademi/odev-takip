"use server";

import { refresh } from "next/cache";
import { personelGerekli } from "@/lib/auth/guard";
import { uuidSchema, type FormDurumu } from "@/lib/validations";
import { KOD_SURELERI, type KodSuresi } from "./sabitler";
import { kodOlustur, kodSonlandir } from "./service";

export async function kodOlusturAction(_: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const ogretmen = await personelGerekli("ogretmen");
  const sinif = uuidSchema.safeParse(fd.get("sinifId"));
  const dakika = Number(fd.get("dakika"));
  if (!sinif.success) return { hata: "Sınıf seçin." };
  if (!KOD_SURELERI.includes(dakika as KodSuresi)) return { hata: "Geçerlilik süresini seçin." };
  const kod = await kodOlustur(ogretmen, sinif.data, dakika as KodSuresi);
  if (!kod) return { hata: "Bu sınıfa ders vermiyorsunuz." };
  refresh();
  return { tamam: true, mesaj: `Kod oluşturuldu, ${dakika} dakika geçerli.` };
}

export async function kodSonlandirAction(kodId: string, sinifId: string): Promise<FormDurumu> {
  const ogretmen = await personelGerekli("ogretmen");
  const k = uuidSchema.safeParse(kodId);
  const s = uuidSchema.safeParse(sinifId);
  if (!k.success || !s.success || !(await kodSonlandir(ogretmen, k.data, s.data))) {
    return { hata: "Kod bulunamadı veya süresi zaten dolmuş." };
  }
  refresh();
  return { tamam: true, mesaj: "Kod kapatıldı." };
}
