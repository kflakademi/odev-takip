"use client";

import { useRef, useState, useTransition } from "react";
import { LoaderCircle, Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FormMesaji } from "@/components/shared/form-mesaji";
import { MAKS_EK_BAYT } from "@/lib/storage/sinirlar";
import type { FormDurumu } from "@/lib/validations";
import { EK_KABUL, ekHazirla, toplamBayt } from "./ek-hazirla";

/** Var olan ödeve dosya ekler: seçilen dosyalar hazırlanıp hemen yüklenir. */
export function EkEkleButonu({
  kalan,
  eylem,
}: {
  /** Eklenebilecek dosya sayısı. */
  kalan: number;
  eylem: (fd: FormData) => Promise<FormDurumu>;
}) {
  const girdi = useRef<HTMLInputElement>(null);
  const [durum, setDurum] = useState<FormDurumu>();
  const [bekliyor, baslat] = useTransition();

  function sec(e: React.ChangeEvent<HTMLInputElement>) {
    const dosyalar = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (dosyalar.length === 0) return;
    setDurum(undefined);
    baslat(async () => {
      try {
        if (dosyalar.length > kalan) throw new Error(`En fazla ${kalan} dosya daha ekleyebilirsiniz.`);
        const hazir = await Promise.all(dosyalar.map(ekHazirla));
        if (toplamBayt(hazir) > MAKS_EK_BAYT)
          throw new Error("Dosyalar çok büyük. Bir seferde en fazla 4 MB eklenebilir.");
        const fd = new FormData();
        hazir.forEach((h) => fd.append("ek", h.blob, h.ad));
        setDurum(await eylem(fd));
      } catch (hata) {
        setDurum({ hata: hata instanceof Error ? hata.message : "Dosya eklenemedi. Tekrar deneyin." });
      }
    });
  }

  return (
    <div className="space-y-3">
      <input ref={girdi} type="file" accept={EK_KABUL} multiple hidden onChange={sec} />
      <Button
        type="button"
        variant="outline"
        className="h-11 w-full text-base sm:h-9 sm:w-auto sm:text-sm"
        disabled={bekliyor || kalan <= 0}
        onClick={() => girdi.current?.click()}
      >
        {bekliyor ? (
          <LoaderCircle className="animate-spin" data-icon="inline-start" />
        ) : (
          <Paperclip data-icon="inline-start" />
        )}
        {bekliyor ? "Yükleniyor..." : "Dosya ekle"}
      </Button>
      <FormMesaji hata={durum?.hata} mesaj={durum?.mesaj} />
    </div>
  );
}

/** Ekin yanındaki küçük kaldırma düğmesi; onay ister. */
export function EkKaldirButonu({ ad, eylem }: { ad: string; eylem: () => Promise<FormDurumu> }) {
  const [acik, setAcik] = useState(false);
  const [sonuc, setSonuc] = useState<FormDurumu>();
  const [bekliyor, baslat] = useTransition();

  return (
    <Dialog
      open={acik}
      onOpenChange={(v) => {
        setAcik(v);
        if (v) setSonuc(undefined);
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="secondary"
          size="icon"
          className="size-8 shrink-0 shadow-sm"
          aria-label={`${ad} dosyasını kaldır`}
        >
          <X />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Dosya kaldırılsın mı?</DialogTitle>
          <DialogDescription className="break-words">
            &quot;{ad}&quot; ödevden kaldırılır ve öğrenciler artık göremez.
          </DialogDescription>
        </DialogHeader>
        <FormMesaji hata={sonuc?.hata} />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Vazgeç</Button>
          </DialogClose>
          <Button
            variant="destructive"
            disabled={bekliyor}
            onClick={() =>
              baslat(async () => {
                const s = await eylem();
                setSonuc(s);
                if (s?.tamam) setAcik(false);
              })
            }
          >
            Kaldır
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
