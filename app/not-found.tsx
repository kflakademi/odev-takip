import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function BulunamadiSayfasi() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <SearchX className="size-10 text-muted-foreground" aria-hidden />
      <h1 className="text-xl font-semibold">Sayfa bulunamadı</h1>
      <p className="text-sm text-muted-foreground">Aradığınız sayfa yok veya bu sayfayı görme yetkiniz bulunmuyor.</p>
      <Button asChild variant="outline">
        <Link href="/">Ana sayfaya dön</Link>
      </Button>
    </main>
  );
}
