import type { Metadata } from "next";
import Form from "next/form";
import { Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { BosDurum } from "@/components/shared/bos-durum";
import { SayfaBasligi } from "@/components/shared/sayfa-basligi";
import { SifreSifirlaButonu } from "@/features/auth/components/sifre-sifirla-butonu";
import { OgrenciTablosu } from "@/features/siniflar/components/ogrenci-tablosu";
import { ogrenciAra } from "@/features/siniflar/service";
import { personelGerekli } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Öğrenciler" };

export default async function IdareOgrencilerSayfasi(props: PageProps<"/idare/ogrenciler">) {
  const sp = await props.searchParams;
  await personelGerekli("idare");
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const sonuclar = await ogrenciAra(q);

  return (
    <>
      <SayfaBasligi
        baslik="Öğrenciler"
        aciklama="Okul numarası veya ad ile arayın. Öğrencinin adına dokunarak tüm ödev geçmişini görebilir, şifresini unutan öğrencinin şifresini sıfırlayabilirsiniz."
        geri={{ href: "/idare", etiket: "Genel bakış" }}
      />
      <Form action="/idare/ogrenciler" className="mb-6 flex max-w-md gap-2">
        <Input name="q" defaultValue={q} placeholder="Okul no veya ad soyad" aria-label="Öğrenci ara" />
        <Button type="submit">
          <Search data-icon="inline-start" />
          Ara
        </Button>
      </Form>
      {q && sonuclar.length === 0 ? (
        <BosDurum ikon={Users} baslik="Öğrenci bulunamadı" />
      ) : sonuclar.length > 0 ? (
        <Card className="py-0">
          <OgrenciTablosu
            ogrenciler={sonuclar}
            sinifGoster
            baglanti={(o) => `/idare/ogrenciler/${o.id}`}
            islem={(o) => <SifreSifirlaButonu ogrenciId={o.id} ogrenciAdi={`${o.ad} ${o.soyad}`} />}
          />
        </Card>
      ) : null}
    </>
  );
}
