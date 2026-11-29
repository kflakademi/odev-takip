// Tarayıcıda çalışır: fotoğrafı yüklemeden önce küçültür ve JPEG'e çevirir.

const MAKS_KENAR = 1600;
const HEDEF_BAYT = 300 * 1024;
const KALITELER = [0.7, 0.6, 0.5];

export async function fotoSikistir(dosya: File): Promise<Blob> {
  const bitmap = await createImageBitmap(dosya, { imageOrientation: "from-image" });
  try {
    const oran = Math.min(1, MAKS_KENAR / Math.max(bitmap.width, bitmap.height));
    const genislik = Math.round(bitmap.width * oran);
    const yukseklik = Math.round(bitmap.height * oran);

    const canvas = document.createElement("canvas");
    canvas.width = genislik;
    canvas.height = yukseklik;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Tarayıcı görüntü işlemeyi desteklemiyor.");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, genislik, yukseklik);
    ctx.drawImage(bitmap, 0, 0, genislik, yukseklik);

    let sonuc: Blob | null = null;
    for (const kalite of KALITELER) {
      sonuc = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", kalite));
      if (sonuc && sonuc.size <= HEDEF_BAYT) break;
    }
    if (!sonuc) throw new Error("Fotoğraf işlenemedi.");
    return sonuc;
  } finally {
    bitmap.close();
  }
}
