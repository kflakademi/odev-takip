import "server-only";
import { FOTO_BUCKET, supabaseAdmin } from "@/lib/supabase/server";
import { IMZALI_URL_SURESI_SN, type FotoDeposu } from "./index";

const bucket = () => supabaseAdmin().storage.from(FOTO_BUCKET);

export const supabaseStorage: FotoDeposu = {
  async yukle(yol, veri, icerikTuru = "image/jpeg") {
    const { error } = await bucket().upload(yol, veri, { contentType: icerikTuru, upsert: false });
    if (error) throw new Error(error.message);
  },
  async sil(yollar) {
    if (yollar.length === 0) return;
    const { error } = await bucket().remove(yollar);
    if (error) throw new Error(error.message);
  },
  async kontrol() {
    const { error } = await bucket().list("", { limit: 1 });
    if (error) throw new Error(error.message);
  },
  async imzaliUrl(yol) {
    const { data, error } = await bucket().createSignedUrl(yol, IMZALI_URL_SURESI_SN);
    if (error || !data) throw new Error(error?.message ?? "İmzalı adres üretilemedi.");
    return data.signedUrl;
  },
};
