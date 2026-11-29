"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { personelGerekli } from "@/lib/auth/guard";
import { suresiGectiMi, yerelTarihtenIso } from "@/lib/tarih";
import {
  ilkHata,
  odevGuncelleSchema,
  odevOlusturSchema,
  uuidSchema,
  yerelTarih,
  type FormDurumu,
} from "@/lib/validations";
import { z } from "zod";
import { odevGuncelle, odevleriOlustur, odevSil } from "./service";
import { ekleriDogrula, odevEkiSil, odeveEkEkle, type YeniEk } from "./ekler";
import { sureUzat, uzatmaKaldir } from "./uzatma";

/** Formdaki "ek" dosyalarını okur; dosya olmayan alanlar yok sayılır. */
async function formEkleri(fd: FormData): Promise<YeniEk[]> {
  const dosyalar = fd.getAll("ek").filter((d): d is File => d instanceof File && d.size > 0);
  return Promise.all(dosyalar.map(async (d) => ({ ad: d.name, veri: new Uint8Array(await d.arrayBuffer()) })));
}

export async function odevOlusturAction(_: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const ogretmen = await personelGerekli("ogretmen");
  // Her seçili sınıf "dersId|sinifId" olarak gelir.
  const atamalar = fd.getAll("atama").map((d) => {
    const [dersId, sinifId] = String(d).split("|");
    return { dersId, sinifId };
  });
  const v = odevOlusturSchema.safeParse({
    atamalar,
    maksFoto: fd.get("maksFoto"),
    baslik: fd.get("baslik"),
    aciklama: fd.get("aciklama") ?? "",
    sonTarih: fd.get("sonTarih"),
    gecTeslim: fd.get("gecTeslim"),
  });
  if (!v.success) return { hata: ilkHata(v.error) };
  // Geçmiş bir zaman seçilirse ödev daha oluşturulurken teslime kapanırdı.
  if (suresiGectiMi(yerelTarihtenIso(v.data.sonTarih))) {
    return { hata: "Son tarih geçmiş bir zaman olamaz. İleri bir tarih ve saat seçin." };
  }
  const ekler = ekleriDogrula(await formEkleri(fd));
  if (!ekler.tamam) return { hata: ekler.hata };
  const odevler = await odevleriOlustur(ogretmen, v.data, ekler.ekler);
  if (!odevler)
    return { hata: "Seçtiğiniz sınıflardan birine ödev verme yetkiniz yok. Sayfayı yenileyip tekrar deneyin." };
  // Tek sınıfa verildiyse ödevin kendisi, birden fazlaysa ödev listesi açılır.
  redirect(odevler.length === 1 ? `/ogretmen/odevler/${odevler[0].id}` : `/ogretmen/odevler?verildi=${odevler.length}`);
}

export async function odevGuncelleAction(odevId: string, _: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const ogretmen = await personelGerekli("ogretmen");
  const id = uuidSchema.safeParse(odevId);
  const v = odevGuncelleSchema.safeParse({
    maksFoto: fd.get("maksFoto"),
    baslik: fd.get("baslik"),
    aciklama: fd.get("aciklama") ?? "",
    sonTarih: fd.get("sonTarih"),
    gecTeslim: fd.get("gecTeslim"),
  });
  if (!id.success) return { hata: "Ödev bulunamadı." };
  if (!v.success) return { hata: ilkHata(v.error) };
  const s = await odevGuncelle(ogretmen, id.data, v.data);
  if (!s.tamam) return { hata: s.hata };
  refresh();
  return { tamam: true, mesaj: "Ödev güncellendi." };
}

export async function ekEkleAction(odevId: string, fd: FormData): Promise<FormDurumu> {
  const ogretmen = await personelGerekli("ogretmen");
  const id = uuidSchema.safeParse(odevId);
  if (!id.success) return { hata: "Ödev bulunamadı." };
  const ekler = await formEkleri(fd);
  if (ekler.length === 0) return { hata: "Önce bir dosya seçin." };
  const s = await odeveEkEkle(ogretmen, id.data, ekler);
  if (!s.tamam) return { hata: s.hata };
  refresh();
  return { tamam: true, mesaj: ekler.length > 1 ? `${ekler.length} dosya eklendi.` : "Dosya eklendi." };
}

export async function ekSilAction(odevId: string, yol: string): Promise<FormDurumu> {
  const ogretmen = await personelGerekli("ogretmen");
  const id = uuidSchema.safeParse(odevId);
  if (!id.success) return { hata: "Ödev bulunamadı." };
  const s = await odevEkiSil(ogretmen, id.data, yol);
  if (!s.tamam) return { hata: s.hata };
  refresh();
  return { tamam: true };
}

export async function sureUzatAction(
  odevId: string,
  ogrenciId: string,
  _: FormDurumu,
  fd: FormData,
): Promise<FormDurumu> {
  const ogretmen = await personelGerekli("ogretmen");
  const idler = z.tuple([uuidSchema, uuidSchema]).safeParse([odevId, ogrenciId]);
  const tarih = yerelTarih.safeParse(fd.get("sonTarih"));
  if (!idler.success) return { hata: "Öğrenci bulunamadı." };
  if (!tarih.success) return { hata: ilkHata(tarih.error) };
  const s = await sureUzat(ogretmen, ...idler.data, tarih.data);
  if (!s.tamam) return { hata: s.hata };
  refresh();
  return { tamam: true, mesaj: "Süre uzatıldı." };
}

export async function uzatmaKaldirAction(odevId: string, ogrenciId: string): Promise<FormDurumu> {
  const ogretmen = await personelGerekli("ogretmen");
  const idler = z.tuple([uuidSchema, uuidSchema]).safeParse([odevId, ogrenciId]);
  if (!idler.success) return { hata: "Öğrenci bulunamadı." };
  const s = await uzatmaKaldir(ogretmen, ...idler.data);
  if (!s.tamam) return { hata: s.hata };
  refresh();
  return { tamam: true, mesaj: "Uzatma kaldırıldı." };
}

export async function odevSilAction(odevId: string): Promise<FormDurumu> {
  const ogretmen = await personelGerekli("ogretmen");
  const id = uuidSchema.safeParse(odevId);
  if (!id.success) return { hata: "Ödev bulunamadı." };
  const s = await odevSil(ogretmen, id.data);
  if (!s.tamam) return { hata: s.hata };
  redirect("/ogretmen/odevler");
}
