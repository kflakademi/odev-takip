import type { Ders, DersAtamasi, Odev, OdevUzatmasi, Teslim } from "@/lib/db/types";

/** Öğrencinin gördüğü ödev: süre uzatıldıysa `son_tarih` uzatılmış tarihtir, asıl tarih `asilSonTarih`te kalır. */
export type OgrenciOdevi = Odev & { asilSonTarih?: string };

/**
 * Öğrenciye özel süre uzatmalarını uygular. Uzatma yalnızca ödevin kendi son tarihinden sonraysa geçerlidir
 * (öğretmen ödevin tarihini sonradan ileri alırsa uzatmadan geç olan tarih kullanılır).
 */
export function uzatmalariUygula<T extends Odev>(
  odevler: T[],
  uzatmalar: OdevUzatmasi[],
): (T & { asilSonTarih?: string })[] {
  const m = new Map(uzatmalar.map((u) => [u.odev_id, u.son_tarih]));
  return odevler.map((o) => {
    const u = m.get(o.id);
    return u && new Date(u).getTime() > new Date(o.son_tarih).getTime()
      ? { ...o, son_tarih: u, asilSonTarih: o.son_tarih }
      : o;
  });
}

/**
 * Öğrencinin bakış açısından ödevin durumu:
 * - yaklasan: yapılması gereken ve son tarihine YAKLASAN_SAAT veya daha az kalan
 * - yapilacak: yapılması gereken (teslim yok veya düzeltme istendi), süresi var
 * - gecikti: teslim edilmemiş (veya düzeltilmemiş) ve süresi geçmiş; artık teslim alınmaz
 * - bekliyor: gönderildi, onay bekliyor
 * - tamamlandi: onaylandı
 */
export type OdevAciliyeti = "yaklasan" | "yapilacak" | "gecikti" | "bekliyor" | "tamamlandi";

export interface OgrenciOdevSatiri {
  odev: OgrenciOdevi;
  ders: Ders;
  teslim: Pick<Teslim, "durum" | "puan" | "gec" | "created_at" | "karar_at"> | null;
  aciliyet: OdevAciliyeti;
  /** Son tarihe kalan süre (saat); süresi geçmişse negatif. */
  kalanSaat: number;
}

const YAKLASAN_SAAT = 72;
const SIRA: Record<OdevAciliyeti, number> = { yaklasan: 0, yapilacak: 1, bekliyor: 2, tamamlandi: 3, gecikti: 4 };

/**
 * Sıralama değeri. Süresi geçmiş ama öğretmenin geç teslime izin verdiği (hâlâ gönderilebilen) ödev,
 * yapılacaklardan hemen sonra gelir: onay bekleyenlerin ve onaylananların üstünde kalır.
 */
function siraDegeri(s: { aciliyet: OdevAciliyeti; odev: Pick<Odev, "gec_teslim"> }): number {
  return s.aciliyet === "gecikti" && s.odev.gec_teslim ? 1.5 : SIRA[s.aciliyet];
}

function aciliyet(durum: Teslim["durum"] | null, kalanSaat: number): OdevAciliyeti {
  if (durum === "onaylandi") return "tamamlandi";
  if (durum === "bekliyor") return "bekliyor";
  if (kalanSaat < 0) return "gecikti";
  return kalanSaat <= YAKLASAN_SAAT ? "yaklasan" : "yapilacak";
}

/**
 * Bir öğrencinin ödev satırları. Öğrenci paneli ve idarenin öğrenci geçmişi aynı kuralı kullanır:
 * yalnızca öğrencinin sınıfına hâlâ atanmış derslerin ödevleri sayılır.
 * Sıra: yaklaşanlar, diğer yapılacaklar (en yakın son tarih önce), onay bekleyenler, onaylananlar, süresi geçenler.
 */
export function ogrenciOdevSatirlariHesapla(veri: {
  atamalar: DersAtamasi[];
  odevler: Odev[];
  teslimler: Teslim[];
  dersler: Ders[];
  /** Öğrenciye özel süre uzatmaları. */
  uzatmalar: OdevUzatmasi[];
  simdi: number;
  dersId?: string;
}): OgrenciOdevSatiri[] {
  const atananDersler = new Set(veri.atamalar.map((a) => a.ders_id));
  const dersMap = new Map(veri.dersler.map((d) => [d.id, d]));
  const teslimMap = new Map(veri.teslimler.map((t) => [t.odev_id, t]));
  return uzatmalariUygula(veri.odevler, veri.uzatmalar)
    .filter((o) => atananDersler.has(o.ders_id) && (!veri.dersId || o.ders_id === veri.dersId))
    .flatMap((odev) => {
      const ders = dersMap.get(odev.ders_id);
      if (!ders) return [];
      const t = teslimMap.get(odev.id);
      const kalanSaat = (new Date(odev.son_tarih).getTime() - veri.simdi) / 3_600_000;
      return [
        {
          odev,
          ders,
          teslim: t
            ? { durum: t.durum, puan: t.puan, gec: t.gec, created_at: t.created_at, karar_at: t.karar_at }
            : null,
          aciliyet: aciliyet(t?.durum ?? null, kalanSaat),
          kalanSaat,
        },
      ];
    })
    .sort((a, b) => {
      const fark = siraDegeri(a) - siraDegeri(b);
      if (fark !== 0) return fark;
      // Yapılacaklar en yakın son tarihten, diğerleri en yeniden başlar.
      const yapilacakMi = a.aciliyet === "yaklasan" || a.aciliyet === "yapilacak";
      return yapilacakMi ? a.kalanSaat - b.kalanSaat : b.kalanSaat - a.kalanSaat;
    });
}
