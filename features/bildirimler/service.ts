import "server-only";
import { bildirimGonder } from "@/lib/bildirim";
import { getDb } from "@/lib/db";
import { tarihYaz } from "@/lib/tarih";

const GUN_MS = 24 * 60 * 60 * 1000;

/**
 * Son tarihine 24 saatten az kalan ödevler için, henüz teslim etmemiş veya istenen düzeltmeyi yapmamış
 * öğrencilere hatırlatma gönderir. Süresi uzatılan öğrenci kendi son tarihine göre hatırlatılır.
 * Öğrenci panelindeki kuralla aynı: ders sınıfa hâlâ atanmış olmalı.
 */
export async function sonGunHatirlatmalari(): Promise<{ odev: number; gonderilen: number; hatali: number }> {
  const db = getDb();
  const simdi = Date.now();
  const sonGunde = (iso: string) => {
    const t = new Date(iso).getTime();
    return t > simdi && t <= simdi + GUN_MS;
  };
  // Son günü gelen ödevler ile süresi uzatılıp yeni son günü gelen öğrencilerin ödevleri.
  const [tumu, uzatilanlar] = await Promise.all([
    db.odevler(),
    db.araliktakiUzatmalar(new Date(simdi), new Date(simdi + GUN_MS)),
  ]);
  const uzatilanOdevler = new Set(uzatilanlar.map((u) => u.odev_id));
  const odevler = tumu.filter((o) => sonGunde(o.son_tarih) || uzatilanOdevler.has(o.id));
  const sonuc = { odev: 0, gonderilen: 0, hatali: 0 };
  if (odevler.length === 0) return sonuc;
  const dersAdi = new Map((await db.dersler()).map((d) => [d.id, d.ad]));

  for (const odev of odevler) {
    const [atamalar, ogrenciler, teslimler, uzatmalar] = await Promise.all([
      db.sinifAtamalari(odev.sinif_id),
      db.sinifOgrencileri(odev.sinif_id),
      db.odevTeslimleri(odev.id),
      db.odevUzatmalari(odev.id),
    ]);
    if (!atamalar.some((a) => a.ders_id === odev.ders_id)) continue;
    const durum = new Map(teslimler.map((t) => [t.ogrenci_id, t.durum]));
    const ozel = new Map(uzatmalar.map((u) => [u.ogrenci_id, u.son_tarih]));
    // Her öğrencinin kendi son tarihi (uzatma, ödevin tarihinden sonraysa geçerlidir).
    const sonTarihi = (ogrenciId: string) => {
      const u = ozel.get(ogrenciId);
      return u && new Date(u).getTime() > new Date(odev.son_tarih).getTime() ? u : odev.son_tarih;
    };
    const eksikler = ogrenciler.filter((o) => {
      const d = durum.get(o.id);
      return (!d || d === "duzeltilmeli") && sonGunde(sonTarihi(o.id));
    });
    if (eksikler.length === 0) continue;
    sonuc.odev += 1;
    // Mesajdaki tarih her öğrencinin kendi son tarihidir; aynı tarihliler tek seferde gönderilir.
    const gruplar = new Map<string, string[]>();
    for (const o of eksikler) {
      const t = sonTarihi(o.id);
      gruplar.set(t, [...(gruplar.get(t) ?? []), o.id]);
    }
    for (const [tarih, alicilar] of gruplar) {
      const r = await bildirimGonder(alicilar, {
        baslik: `Son gün: ${dersAdi.get(odev.ders_id) ?? "ödev"}`,
        govde: `${odev.baslik} · Son tarih: ${tarihYaz(tarih)}`,
        url: `/ogrenci/odevler/${odev.id}`,
        tag: `hatirlatma-${odev.id}`,
      });
      sonuc.gonderilen += r.gonderilen;
      sonuc.hatali += r.hatali;
    }
  }
  return sonuc;
}
