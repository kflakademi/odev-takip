"use server";

import { refresh } from "next/cache";
import { ogrenciGerekli, personelGerekli } from "@/lib/auth/guard";
import { ilkHata, kararSchema, uuidSchema, type FormDurumu } from "@/lib/validations";
import { gorevKaydet } from "@/lib/ayarlar";
import { islemKaydet } from "@/lib/gecmis";
import * as teslimler from "./service";

export async function fotoYukleAction(_: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const ogrenci = await ogrenciGerekli();
  const id = uuidSchema.safeParse(fd.get("odevId"));
  const dosyalar = fd.getAll("foto");
  if (!id.success) return { hata: "Ödev bulunamadı." };
  if (dosyalar.length === 0 || !dosyalar.every((d): d is File => d instanceof File && d.size > 0)) {
    return { hata: "Önce bir fotoğraf seçin." };
  }
  if (dosyalar.some((d) => d.type !== "image/jpeg")) return { hata: "Yalnızca fotoğraf (JPEG) yüklenebilir." };

  const veriler = await Promise.all(dosyalar.map(async (d) => new Uint8Array(await d.arrayBuffer())));
  const sonuc = await teslimler.fotoYukle(ogrenci, id.data, veriler);
  if (!sonuc.tamam) return { hata: sonuc.hata };
  refresh();
  return {
    tamam: true,
    mesaj: sonuc.gec
      ? "Ödevin geç teslim olarak gönderildi: son tarih geçtiği için öğretmenin bunu geç teslim olarak görecek."
      : "Ödevin gönderildi. Öğretmenin onayı bekleniyor.",
  };
}

export async function kararAction(_: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const ogretmen = await personelGerekli("ogretmen");
  const v = kararSchema.safeParse({
    teslimId: fd.get("teslimId"),
    durum: fd.get("durum"),
    not: fd.get("not") ?? undefined,
    puan: fd.get("puan"),
  });
  if (!v.success) return { hata: ilkHata(v.error) };
  const puan = v.data.puan ?? null;
  const ok = await teslimler.kararVer(ogretmen, v.data.teslimId, v.data.durum, v.data.not ?? null, puan);
  if (!ok) return { hata: "Bu teslim üzerinde işlem yetkiniz yok." };
  refresh();
  return {
    tamam: true,
    mesaj:
      v.data.durum === "onaylandi"
        ? puan !== null
          ? `Teslim onaylandı, puan: ${puan}.`
          : "Teslim onaylandı."
        : "Düzeltme istendi.",
  };
}

/**
 * Kaydırmalı inceleme için karar. Sayfa yenilenmez (kuyruk istemcide ilerler); kart yığını
 * canlı yenilemeyle sunucudaki durumla eşitlenir.
 */
export async function hizliKararAction(
  teslimId: string,
  durum: string,
  not?: string,
  puan?: number | null,
): Promise<FormDurumu> {
  const ogretmen = await personelGerekli("ogretmen");
  const v = kararSchema.safeParse({ teslimId, durum, not, puan });
  if (!v.success) return { hata: ilkHata(v.error) };
  const ok = await teslimler.kararVer(ogretmen, v.data.teslimId, v.data.durum, v.data.not ?? null, v.data.puan ?? null);
  return ok ? { tamam: true } : { hata: "Bu teslim üzerinde işlem yetkiniz yok." };
}

export async function kararGeriAlAction(teslimId: string, durum: string): Promise<FormDurumu> {
  const ogretmen = await personelGerekli("ogretmen");
  const id = uuidSchema.safeParse(teslimId);
  if (!id.success || (durum !== "onaylandi" && durum !== "duzeltilmeli")) return { hata: "Teslim bulunamadı." };
  const sonuc = await teslimler.kararGeriAl(ogretmen, id.data, durum);
  if (sonuc === "yetkisiz") return { hata: "Bu teslim üzerinde işlem yetkiniz yok." };
  if (sonuc === "degisti") return { hata: "Geri alınamadı: teslim bu arada değişti." };
  return { tamam: true };
}

export async function fotoUrlAction(teslimId: string): Promise<string[] | null> {
  const ogretmen = await personelGerekli("ogretmen");
  const id = uuidSchema.safeParse(teslimId);
  return id.success ? teslimler.teslimFotoUrlleri(ogretmen, id.data) : null;
}

/** Sistem yöneticisi: saklama süresi dolan fotoğrafların temizliğini beklemeden çalıştırır. */
export async function temizligiCalistirAction(): Promise<FormDurumu> {
  const sistem = await personelGerekli("sistem");
  const sonuc = await teslimler.suresiDolanFotolariTemizle();
  const ozet = `${sonuc.silinen} fotoğraf silindi${sonuc.hatali ? `, ${sonuc.hatali} silinemedi` : ""}`;
  await gorevKaydet("son_temizlik", `${ozet} (elle)`, sonuc.hatali === 0);
  await islemKaydet(sistem, "sistem", "Fotoğraf temizliğini elle çalıştırdı", ozet);
  refresh();
  return sonuc.hatali
    ? { hata: `Temizlik tamamlandı ama ${sonuc.hatali} fotoğraf silinemedi.` }
    : { tamam: true, mesaj: `Temizlik tamamlandı: ${ozet}.` };
}
