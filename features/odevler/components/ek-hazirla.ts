// Tarayıcıda çalışır: öğretmenin seçtiği dosyayı ödev eki olarak hazırlar.
import { fotoSikistir } from "@/lib/storage/compress";
import { MAKS_EK_BAYT } from "@/lib/storage/sinirlar";

export interface HazirEk {
  ad: string;
  blob: Blob;
  tur: "foto" | "pdf";
}

export const EK_KABUL = "image/*,application/pdf,.pdf";

/** PDF olduğu gibi alınır; fotoğraf küçültülüp JPEG'e çevrilir. Desteklenmeyen dosyada hata fırlatır. */
export async function ekHazirla(dosya: File): Promise<HazirEk> {
  if (dosya.type === "application/pdf" || /\.pdf$/i.test(dosya.name)) {
    if (dosya.size > MAKS_EK_BAYT) throw new Error(`"${dosya.name}" çok büyük. PDF en fazla 4 MB olabilir.`);
    return { ad: dosya.name, blob: dosya, tur: "pdf" };
  }
  if (dosya.type.startsWith("image/")) {
    const blob = await fotoSikistir(dosya).catch(() => {
      throw new Error(`"${dosya.name}" açılamadı. Farklı bir fotoğraf deneyin.`);
    });
    return { ad: dosya.name.replace(/\.[^.]+$/, "") + ".jpg", blob, tur: "foto" };
  }
  throw new Error(`"${dosya.name}" eklenemez. Yalnızca fotoğraf veya PDF eklenebilir.`);
}

export function toplamBayt(ekler: { blob: Blob }[]): number {
  return ekler.reduce((t, e) => t + e.blob.size, 0);
}
