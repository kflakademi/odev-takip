import "server-only";
import ExcelJS from "exceljs";
import type { OturumPersonel } from "@/lib/auth/guard";
import { ogretmenAtamaKumesi } from "@/lib/auth/yetki";
import { getDb } from "@/lib/db";
import type { Teslim, TeslimDurumu } from "@/lib/db/types";
import { suresiGectiMi, tarihYaz } from "@/lib/tarih";

const DURUM_ETIKETI: Record<TeslimDurumu, string> = {
  bekliyor: "Onay bekliyor",
  onaylandi: "Onaylandı",
  duzeltilmeli: "Düzeltilmeli",
};

// Hücre renkleri (açık tonlar; yazdırınca da okunur).
const RENK: Record<TeslimDurumu | "yok" | "gecikti", string> = {
  onaylandi: "FFDCFCE7",
  bekliyor: "FFFEF9C3",
  duzeltilmeli: "FFFEE2E2",
  gecikti: "FFFECACA",
  yok: "FFF3F4F6",
};

export interface Rapor {
  dosyaAdi: string;
  veri: ArrayBuffer;
}

/** Dosya adında sorun çıkarabilecek karakterleri atar. */
const dosyaDostu = (s: string) =>
  s
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 60);

/**
 * Öğretmenin bir sınıftaki dersi için öğrenci öğrenci rapor (Excel). Her satır bir öğrenci, her sütun bir
 * ödev: teslim durumu ve varsa puan. Sağda özet (teslim, onay, puan ortalaması); ikinci sayfada ödev özeti.
 * Öğretmen bu sınıf-derse atanmamışsa null döner.
 */
export async function sinifRaporu(ogretmen: OturumPersonel, dersId: string, sinifId: string): Promise<Rapor | null> {
  const kume = await ogretmenAtamaKumesi(ogretmen.id);
  if (!kume.has(`${dersId}|${sinifId}`)) return null;
  const db = getDb();
  const [ders, sinif, ogrenciler, tumOdevler] = await Promise.all([
    db.ders(dersId),
    db.sinif(sinifId),
    db.sinifOgrencileri(sinifId),
    db.ogretmenOdevleri(ogretmen.id),
  ]);
  if (!ders || !sinif) return null;

  const odevler = tumOdevler
    .filter((o) => o.ders_id === dersId && o.sinif_id === sinifId)
    .sort((a, b) => a.son_tarih.localeCompare(b.son_tarih));
  const teslimler = await Promise.all(odevler.map((o) => db.odevTeslimleri(o.id)));
  const teslimMap = new Map<string, Teslim>();
  odevler.forEach((o, i) => teslimler[i].forEach((t) => teslimMap.set(`${o.id}|${t.ogrenci_id}`, t)));
  const siraliOgrenciler = [...ogrenciler].sort((a, b) => a.okul_no.localeCompare(b.okul_no, "tr", { numeric: true }));

  const kitap = new ExcelJS.Workbook();
  kitap.creator = "KFL Ödev Takip";
  kitap.created = new Date();

  // 1. sayfa: öğrenci öğrenci
  const sayfa = kitap.addWorksheet("Öğrenciler", {
    views: [{ state: "frozen", xSplit: 2, ySplit: 5 }],
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  sayfa.getCell("A1").value = `${sinif.ad} · ${ders.ad} · Ödev raporu`;
  sayfa.getCell("A1").font = { bold: true, size: 14 };
  sayfa.getCell("A2").value = `Öğretmen: ${ogretmen.ad_soyad}`;
  sayfa.getCell("A3").value =
    `Hazırlanma: ${tarihYaz(new Date().toISOString())} · ${odevler.length} ödev · ${siraliOgrenciler.length} öğrenci`;
  sayfa.getCell("A2").font = sayfa.getCell("A3").font = { color: { argb: "FF6B7280" } };

  const baslik = [
    "Okul no",
    "Ad soyad",
    ...odevler.map((o) => `${o.baslik}\n(son: ${tarihYaz(o.son_tarih)})`),
    "Teslim",
    "Onaylanan",
    "Geç teslim",
    "Puan ort.",
  ];
  const baslikSatiri = sayfa.getRow(5);
  baslikSatiri.values = baslik;
  baslikSatiri.font = { bold: true };
  baslikSatiri.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  baslikSatiri.height = 48;
  baslikSatiri.eachCell((h) => {
    h.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0F2FE" } };
    h.border = { bottom: { style: "thin", color: { argb: "FF94A3B8" } } };
  });

  siraliOgrenciler.forEach((ogr, i) => {
    const satir = sayfa.getRow(6 + i);
    let teslimSayisi = 0;
    let onaySayisi = 0;
    let gecSayisi = 0;
    const puanlar: number[] = [];
    satir.getCell(1).value = ogr.okul_no;
    satir.getCell(2).value = `${ogr.ad} ${ogr.soyad}`;
    odevler.forEach((o, j) => {
      const t = teslimMap.get(`${o.id}|${ogr.id}`);
      const hucre = satir.getCell(3 + j);
      let renk: keyof typeof RENK;
      if (t) {
        teslimSayisi++;
        if (t.durum === "onaylandi") onaySayisi++;
        if (t.durum === "onaylandi" && t.puan !== null) puanlar.push(t.puan);
        if (t.gec) gecSayisi++;
        hucre.value = [
          DURUM_ETIKETI[t.durum],
          t.durum === "onaylandi" && t.puan !== null ? String(t.puan) : null,
          t.gec ? "Geç teslim" : null,
        ]
          .filter(Boolean)
          .join(" · ");
        renk = t.durum;
        // Geç teslim hücresi turuncu kenarlıkla da ayrılır.
        if (t.gec) {
          const kenar = { style: "medium" as const, color: { argb: "FFF59E0B" } };
          hucre.border = { top: kenar, left: kenar, bottom: kenar, right: kenar };
        }
      } else if (suresiGectiMi(o.son_tarih)) {
        hucre.value = "Teslim edilmedi";
        renk = "gecikti";
      } else {
        hucre.value = "Henüz teslim yok";
        renk = "yok";
      }
      hucre.fill = { type: "pattern", pattern: "solid", fgColor: { argb: RENK[renk] } };
      hucre.alignment = { horizontal: "center" };
    });
    const ozet = 3 + odevler.length;
    satir.getCell(ozet).value = `${teslimSayisi} / ${odevler.length}`;
    satir.getCell(ozet + 1).value = onaySayisi;
    satir.getCell(ozet + 2).value = gecSayisi;
    satir.getCell(ozet + 3).value = puanlar.length
      ? Math.round((puanlar.reduce((a, b) => a + b, 0) / puanlar.length) * 10) / 10
      : "-";
    for (let k = ozet; k <= ozet + 3; k++) satir.getCell(k).alignment = { horizontal: "center" };
  });

  sayfa.getColumn(1).width = 12;
  sayfa.getColumn(2).width = 26;
  odevler.forEach((_, j) => (sayfa.getColumn(3 + j).width = 22));
  [0, 1, 2, 3].forEach((k) => (sayfa.getColumn(3 + odevler.length + k).width = 12));

  // 2. sayfa: ödev özeti
  const ozetSayfa = kitap.addWorksheet("Ödevler");
  ozetSayfa.columns = [
    { header: "Ödev", key: "baslik", width: 40 },
    { header: "Son tarih", key: "son", width: 22 },
    { header: "Teslim", key: "teslim", width: 12 },
    { header: "Onaylanan", key: "onay", width: 12 },
    { header: "Bekleyen", key: "bekleyen", width: 12 },
    { header: "Düzeltilmeli", key: "duzeltme", width: 14 },
    { header: "Geç teslim", key: "gec", width: 12 },
    { header: "Puan ort.", key: "puan", width: 12 },
  ];
  ozetSayfa.getRow(1).font = { bold: true };
  odevler.forEach((o, i) => {
    const liste = teslimler[i].filter((t) => siraliOgrenciler.some((s) => s.id === t.ogrenci_id));
    const puanlar = liste.filter((t) => t.durum === "onaylandi" && t.puan !== null).map((t) => t.puan as number);
    ozetSayfa.addRow({
      baslik: o.baslik,
      son: tarihYaz(o.son_tarih),
      teslim: `${liste.length} / ${siraliOgrenciler.length}`,
      onay: liste.filter((t) => t.durum === "onaylandi").length,
      bekleyen: liste.filter((t) => t.durum === "bekliyor").length,
      duzeltme: liste.filter((t) => t.durum === "duzeltilmeli").length,
      gec: o.gec_teslim ? liste.filter((t) => t.gec).length : "Kapalı",
      puan: puanlar.length ? Math.round((puanlar.reduce((a, b) => a + b, 0) / puanlar.length) * 10) / 10 : "-",
    });
  });

  const veri = (await kitap.xlsx.writeBuffer()) as ArrayBuffer;
  const gun = new Date().toISOString().slice(0, 10);
  return { dosyaAdi: `${dosyaDostu(sinif.ad)}_${dosyaDostu(ders.ad)}_rapor_${gun}.xlsx`, veri };
}
