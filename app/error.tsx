"use client";

import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HataSayfasi({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <TriangleAlert className="size-10 text-destructive" aria-hidden />
      <h1 className="text-xl font-semibold">Bir sorun oluştu</h1>
      <p className="text-sm text-muted-foreground">İşlem tamamlanamadı. Lütfen tekrar deneyin.</p>
      <Button onClick={reset}>Tekrar dene</Button>
    </main>
  );
}
