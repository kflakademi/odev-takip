import { redirect } from "next/navigation";

/** Eski adres: giriş geçmişi artık Geçmiş sayfasının bir sekmesi. */
export default function GirisGecmisiYonlendirme() {
  redirect("/sistem/gecmis?sekme=giris");
}
