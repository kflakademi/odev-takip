"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormMesaji } from "@/components/shared/form-mesaji";
import { SifreAlanlari } from "@/components/shared/sifre-alanlari";
import { ilkSifreBelirleAction } from "../actions";

/** İlk şifre ekranındaki form: kurallara uyan yeni şifre ve tekrarı; başarıda kendi paneline geçer. */
export function IlkSifreFormu({ hesap, cikis }: { hesap: string; cikis: "ogrenci" | "personel" }) {
  const [hazir, setHazir] = useState(false);
  const [durum, gonder, bekliyor] = useActionState(ilkSifreBelirleAction, undefined);

  return (
    <form action={gonder} className="space-y-5">
      <p className="rounded-lg bg-muted px-3 py-2 text-sm">
        Hesap: <span className="font-medium">{hesap}</span>
      </p>
      <SifreAlanlari etiket="Yeni şifre" onHazir={setHazir} otomatikOdak />
      <FormMesaji hata={durum?.hata} />
      <Button type="submit" className="h-11 w-full text-base" disabled={bekliyor || !hazir}>
        Şifremi kaydet ve devam et
      </Button>
      <Button asChild variant="ghost" className="h-11 w-full text-base">
        <Link href={`/cikis?hedef=${cikis}`} prefetch={false}>
          <LogOut data-icon="inline-start" />
          Çıkış yap
        </Link>
      </Button>
    </form>
  );
}
