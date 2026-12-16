"use client";

import { startTransition, useActionState, useState } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMesaji } from "@/components/shared/form-mesaji";
import type { FormDurumu } from "@/lib/validations";
import { epostaAyarAction, epostaKaldirAction, type EpostaAyarDurumu } from "../actions";

/** Öğrenci ayarları: şifre sıfırlama için e-posta adresi ekleme, değiştirme ve kaldırma. */
export function EpostaAyari({ eposta }: { eposta: string | null }) {
  const [duzenle, setDuzenle] = useState(false);
  const [kaldirDurumu, kaldir, kaldiriliyor] = useActionState<FormDurumu>(epostaKaldirAction, undefined);

  return (
    <Card>
      <CardHeader>
        <CardTitle>E-posta adresi</CardTitle>
        <CardDescription>
          Şifreni unutursan bu adrese gelen kodla kendin yenileyebilirsin. Adresin yalnızca bunun için kullanılır.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {eposta && !duzenle ? (
          <>
            <div className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2.5 text-sm">
              <Mail className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0 truncate font-medium">{eposta}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => setDuzenle(true)}>
                Değiştir
              </Button>
              <form action={kaldir}>
                <Button type="submit" variant="ghost" disabled={kaldiriliyor}>
                  Kaldır
                </Button>
              </form>
            </div>
          </>
        ) : (
          <EpostaFormu
            iptal={eposta ? () => setDuzenle(false) : undefined}
            onKaydedildi={() => setDuzenle(false)}
          />
        )}
        {!duzenle && <FormMesaji hata={kaldirDurumu?.hata} mesaj={eposta ? undefined : kaldirDurumu?.mesaj} />}
      </CardContent>
    </Card>
  );
}

function EpostaFormu({ iptal, onKaydedildi }: { iptal?: () => void; onKaydedildi: () => void }) {
  const [durum, eylem, bekliyor] = useActionState(async (onceki: EpostaAyarDurumu, fd: FormData) => {
    const s = await epostaAyarAction(onceki, fd);
    if (s.tamam) onKaydedildi();
    return s;
  }, { adim: "adres" } as EpostaAyarDurumu);

  const islem = (ad: string) => {
    const fd = new FormData();
    fd.set("islem", ad);
    startTransition(() => eylem(fd));
  };

  return (
    <form action={eylem} className="space-y-4" noValidate>
      {durum.adim === "adres" ? (
        <div className="space-y-2">
          <Label htmlFor="eposta">E-posta adresin</Label>
          <Input
            id="eposta"
            name="eposta"
            type="email"
            inputMode="email"
            autoComplete="email"
            defaultValue={durum.eposta}
            placeholder="ornek@gmail.com"
            className="h-11 text-base"
            required
          />
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{durum.eposta}</span> adresine 6 haneli bir kod gönderdik.
            Gelen kutunda yoksa gereksiz (spam) klasörüne de bak.
          </p>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="eposta-kod">Kod</Label>
              <Button
                type="button"
                variant="link"
                size="sm"
                className="h-auto p-0"
                disabled={bekliyor}
                onClick={() => islem("tekrar")}
              >
                Kodu tekrar gönder
              </Button>
            </div>
            <Input
              id="eposta-kod"
              name="kod"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              placeholder="6 haneli kod"
              className="h-11 text-base tracking-widest tabular-nums"
              autoFocus
              required
            />
          </div>
        </>
      )}

      <FormMesaji hata={durum.hata} mesaj={durum.mesaj} />

      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="islem" value={durum.adim === "adres" ? "gonder" : "dogrula"} disabled={bekliyor}>
          {durum.adim === "adres" ? "Kod gönder" : "Doğrula ve kaydet"}
        </Button>
        {durum.adim === "kod" ? (
          <Button type="button" variant="ghost" disabled={bekliyor} onClick={() => islem("geri")}>
            Adresi değiştir
          </Button>
        ) : (
          iptal && (
            <Button type="button" variant="ghost" disabled={bekliyor} onClick={iptal}>
              Vazgeç
            </Button>
          )
        )}
      </div>
    </form>
  );
}
