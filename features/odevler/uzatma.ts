import "server-only";
import type { OturumPersonel } from "@/lib/auth/guard";
import { ogretmenOdeveErisir } from "@/lib/auth/yetki";
import { bildirimPlanla } from "@/lib/bildirim";
import { getDb } from "@/lib/db";
import { islemKaydet, odevEtiketi, ogrenciEtiketi } from "@/lib/gecmis";
import { suresiGectiMi, tarihYaz, yerelTarihtenIso } from "@/lib/tarih";

export type UzatmaSonucu = { tamam: true } | { tamam: false; hata: string };

/** Ödevdeki öğrenciye özel son tarihler (öğrenci kimliği → tarih). Ödevin tarihinden erken olanlar geçersizdir. */
export async function odevUzatmaHaritasi(odevId: string, odevSonTarih: string): Promise<Map<string, string>> {
  const uzatmalar = await getDb().odevUzatmalari(odevId);
  const sinir = new Date(odevSonTarih).getTime();
  return new Map(
    uzatmalar.filter((u) => new Date(u.son_tarih).getTime() > sinir).map((u) => [u.ogrenci_id, u.son_tarih]),
  );
}

/** Ödevin ve öğrencinin öğretmene ait olduğunu doğrular. */
async function baglam(ogretmen: OturumPersonel, odevId: string, ogrenciId: string) {
  const db = getDb();
  const [odev, ogrenci] = await Promise.all([db.odev(odevId), db.ogrenci(ogrenciId)]);
  if (!odev || !ogrenci || ogrenci.sinif_id !== odev.sinif_id || !(await ogretmenOdeveErisir(ogretmen.id, odev))) {
    return null;
  }
  const sinif = await db.sinif(ogrenci.sinif_id);
  return { odev, ogrenci, etiket: `${ogrenciEtiketi(ogrenci, sinif?.ad)} · ${await odevEtiketi(odev)}` };
}

/**
 * Bir öğrencinin son tarihini uzatır. Yeni tarih hem ödevin tarihinden sonra hem ileri bir zaman olmalı;
 * öğrenci bildirimle haberdar edilir.
 */
export async function sureUzat(
  ogretmen: OturumPersonel,
  odevId: string,
  ogrenciId: string,
  yerelTarih: string,
): Promise<UzatmaSonucu> {
  const b = await baglam(ogretmen, odevId, ogrenciId);
  if (!b) return { tamam: false, hata: "Bu öğrenci için işlem yetkiniz yok." };
  const sonTarih = yerelTarihtenIso(yerelTarih);
  if (suresiGectiMi(sonTarih)) return { tamam: false, hata: "Yeni son tarih ileri bir zaman olmalı." };
  if (new Date(sonTarih).getTime() <= new Date(b.odev.son_tarih).getTime()) {
    return { tamam: false, hata: `Yeni tarih ödevin son tarihinden (${tarihYaz(b.odev.son_tarih)}) sonra olmalı.` };
  }
  await getDb().uzatmaKaydet(b.odev.id, b.ogrenci.id, sonTarih);
  await islemKaydet(ogretmen, "odev", "Öğrencinin süresini uzattı", b.etiket, `Yeni son tarih: ${tarihYaz(sonTarih)}`);
  bildirimPlanla(async () => ({
    alicilar: [b.ogrenci.id],
    mesaj: {
      baslik: "Ödev süren uzatıldı",
      govde: `${b.odev.baslik} · Yeni son tarih: ${tarihYaz(sonTarih)}`,
      url: `/ogrenci/odevler/${b.odev.id}`,
      tag: `uzatma-${b.odev.id}`,
    },
  }));
  return { tamam: true };
}

/** Uzatmayı kaldırır; öğrencinin son tarihi ödevin tarihine döner. */
export async function uzatmaKaldir(ogretmen: OturumPersonel, odevId: string, ogrenciId: string): Promise<UzatmaSonucu> {
  const b = await baglam(ogretmen, odevId, ogrenciId);
  if (!b) return { tamam: false, hata: "Bu öğrenci için işlem yetkiniz yok." };
  await getDb().uzatmaSil(b.odev.id, b.ogrenci.id);
  await islemKaydet(ogretmen, "odev", "Süre uzatmasını kaldırdı", b.etiket, `Son tarih: ${tarihYaz(b.odev.son_tarih)}`);
  return { tamam: true };
}
