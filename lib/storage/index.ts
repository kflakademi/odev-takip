import "server-only";
import { randomUUID } from "node:crypto";
import { supabaseStorage } from "./supabase";

export interface FotoDeposu {
  /** Varsayılan içerik türü JPEG; ödev eki PDF için "application/pdf" verilir. */
  yukle(yol: string, veri: Uint8Array, icerikTuru?: string): Promise<void>;
  /** Var olmayan dosyalar hata vermeden atlanır. */
  sil(yollar: string[]): Promise<void>;
  /** Kısa süreli imzalı görüntüleme adresi. */
  imzaliUrl(yol: string): Promise<string>;
  /** Depoya erişilebildiğini doğrular (sistem paneli sağlık kontrolü); erişilemezse hata fırlatır. */
  kontrol(): Promise<void>;
}

/** Kısa tutulur: yetkisi kalkan biri elindeki bağlantıyı en fazla bu süre kullanabilir. */
export const IMZALI_URL_SURESI_SN = 60;
export const MAKS_FOTO_BAYT = 1.5 * 1024 * 1024;
export { EN_FAZLA_EK, EN_FAZLA_FOTO, MAKS_EK_BAYT } from "./sinirlar";

export function getStorage(): FotoDeposu {
  return supabaseStorage;
}

export function fotoYoluOlustur(ogrenciId: string, odevId: string): string {
  return `odevler/${ogrenciId}/${odevId}/${randomUUID()}.jpg`;
}

/** Öğretmenin ödeve eklediği yönerge dosyası; her ödevin kendi kopyası olur (ödev silinince birlikte gider). */
export function ekYoluOlustur(odevId: string, tur: "foto" | "pdf"): string {
  return `ekler/${odevId}/${randomUUID()}.${tur === "pdf" ? "pdf" : "jpg"}`;
}

/** Dosyanın gerçekten PDF olduğunu ilk baytlardan ("%PDF-") doğrular. */
export function pdfMi(veri: Uint8Array): boolean {
  return veri.length > 5 && veri[0] === 0x25 && veri[1] === 0x50 && veri[2] === 0x44 && veri[3] === 0x46 && veri[4] === 0x2d;
}

/** Dosyanın gerçekten JPEG olduğunu ilk baytlardan doğrular. */
export function jpegMi(veri: Uint8Array): boolean {
  return veri.length > 3 && veri[0] === 0xff && veri[1] === 0xd8 && veri[2] === 0xff;
}
