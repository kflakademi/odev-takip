"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { personelGerekli } from "@/lib/auth/guard";
import {
  atamaSchema,
  ilkHata,
  ogrenciDuzenleSchema,
  ogrenciOlusturSchema,
  ogretmenOlusturSchema,
  personelBilgiSchema,
  sinifOlusturSchema,
  uuidSchema,
  yeniSifreSchema,
  type FormDurumu,
} from "@/lib/validations";
import * as yonetim from "./service";

function sonuc(s: yonetim.IslemSonucu, mesaj: string): FormDurumu {
  if (!s.tamam) return { hata: s.hata };
  refresh();
  return { tamam: true, mesaj };
}

export async function sinifOlusturAction(_: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const idare = await personelGerekli("idare");
  const v = sinifOlusturSchema.safeParse({ ad: fd.get("ad") });
  if (!v.success) return { hata: ilkHata(v.error) };
  return sonuc(await yonetim.sinifOlustur(idare, v.data.ad), `${v.data.ad} sınıfı oluşturuldu.`);
}

export async function ogretmenOlusturAction(_: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const idare = await personelGerekli("idare");
  const v = ogretmenOlusturSchema.safeParse({
    adSoyad: fd.get("adSoyad"),
    kullaniciAdi: fd.get("kullaniciAdi"),
    sifre: fd.get("sifre"),
    sifreTekrar: fd.get("sifreTekrar"),
  });
  if (!v.success) return { hata: ilkHata(v.error) };
  return sonuc(await yonetim.ogretmenOlustur(idare, v.data), `${v.data.adSoyad} için hesap oluşturuldu.`);
}

export async function atamaEkleAction(_: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const idare = await personelGerekli("idare");
  const v = atamaSchema.safeParse({
    ogretmenId: fd.get("ogretmenId"),
    sinifId: fd.get("sinifId"),
    dersAdi: fd.get("dersAdi"),
  });
  if (!v.success) return { hata: ilkHata(v.error) };
  return sonuc(await yonetim.atamaEkle(idare, v.data), "Ders ataması eklendi.");
}

export async function atamaSilAction(atamaId: string): Promise<FormDurumu> {
  const idare = await personelGerekli("idare");
  const id = uuidSchema.safeParse(atamaId);
  if (!id.success) return { hata: "Atama bulunamadı." };
  return sonuc(await yonetim.atamaSil(idare, id.data), "Atama kaldırıldı.");
}

export async function sinifAdiniDegistirAction(sinifId: string, _: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const idare = await personelGerekli("idare");
  const id = uuidSchema.safeParse(sinifId);
  const v = sinifOlusturSchema.safeParse({ ad: fd.get("ad") });
  if (!id.success) return { hata: "Sınıf bulunamadı." };
  if (!v.success) return { hata: ilkHata(v.error) };
  return sonuc(await yonetim.sinifAdiniDegistir(idare, id.data, v.data.ad), "Sınıf adı güncellendi.");
}

export async function sinifSilAction(sinifId: string): Promise<FormDurumu> {
  const idare = await personelGerekli("idare");
  const id = uuidSchema.safeParse(sinifId);
  if (!id.success) return { hata: "Sınıf bulunamadı." };
  const s = await yonetim.sinifSil(idare, id.data);
  if (!s.tamam) return { hata: s.hata };
  redirect("/idare/yonetim");
}

export async function ogrenciEkleAction(sinifId: string, _: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const idare = await personelGerekli("idare");
  const v = ogrenciOlusturSchema.safeParse({
    okulNo: fd.get("okulNo"),
    ad: fd.get("ad"),
    soyad: fd.get("soyad"),
    tcSon4: fd.get("tcSon4"),
    sinifId,
  });
  if (!v.success) return { hata: ilkHata(v.error) };
  return sonuc(await yonetim.ogrenciEkle(idare, v.data), `${v.data.ad} ${v.data.soyad} eklendi.`);
}

export async function ogrenciGuncelleAction(ogrenciId: string, _: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const idare = await personelGerekli("idare");
  const id = uuidSchema.safeParse(ogrenciId);
  const v = ogrenciDuzenleSchema.safeParse({
    ad: fd.get("ad"),
    soyad: fd.get("soyad"),
    sinifId: fd.get("sinifId"),
    tcSon4: fd.get("tcSon4") ?? "",
  });
  if (!id.success) return { hata: "Öğrenci bulunamadı." };
  if (!v.success) return { hata: ilkHata(v.error) };
  return sonuc(await yonetim.ogrenciGuncelle(idare, id.data, v.data), "Öğrenci bilgileri güncellendi.");
}

export async function ogrenciSilAction(ogrenciId: string): Promise<FormDurumu> {
  const idare = await personelGerekli("idare");
  const id = uuidSchema.safeParse(ogrenciId);
  if (!id.success) return { hata: "Öğrenci bulunamadı." };
  return sonuc(await yonetim.ogrenciSil(idare, id.data), "Öğrenci silindi.");
}

export async function ogretmenSifreBelirleAction(ogretmenId: string, _: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const idare = await personelGerekli("idare");
  const id = uuidSchema.safeParse(ogretmenId);
  const v = yeniSifreSchema.safeParse({ sifre: fd.get("sifre"), sifreTekrar: fd.get("sifreTekrar") });
  if (!id.success) return { hata: "Öğretmen bulunamadı." };
  if (!v.success) return { hata: ilkHata(v.error) };
  return sonuc(
    await yonetim.ogretmenSifreBelirle(idare, id.data, v.data.sifre),
    "Yeni şifre kaydedildi. Öğretmenin açık oturumları kapatıldı.",
  );
}

export async function ogretmenDuzenleAction(ogretmenId: string, _: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const idare = await personelGerekli("idare");
  const id = uuidSchema.safeParse(ogretmenId);
  const v = personelBilgiSchema.safeParse({ adSoyad: fd.get("adSoyad"), kullaniciAdi: fd.get("kullaniciAdi") });
  if (!id.success) return { hata: "Öğretmen bulunamadı." };
  if (!v.success) return { hata: ilkHata(v.error) };
  return sonuc(await yonetim.ogretmenDuzenle(idare, id.data, v.data), "Öğretmen bilgileri güncellendi.");
}

export async function ogretmenSilAction(ogretmenId: string): Promise<FormDurumu> {
  const idare = await personelGerekli("idare");
  const id = uuidSchema.safeParse(ogretmenId);
  if (!id.success) return { hata: "Öğretmen bulunamadı." };
  return sonuc(await yonetim.ogretmenSil(idare, id.data), "Öğretmen silindi.");
}
