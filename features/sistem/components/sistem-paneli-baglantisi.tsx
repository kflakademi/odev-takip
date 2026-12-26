import Link from "next/link";
import { ServerCog } from "lucide-react";
import { Button } from "@/components/ui/button";
import { mevcutPersonel } from "@/lib/auth/guard";

/**
 * İdare panelinin menüsünde yalnızca sistem yöneticisine görünen "Sistem paneli" bağlantısı.
 * Oturumu okuduğu için layout'ta Suspense içinde kullanılır; diğer kullanıcılar için hiçbir şey çizmez.
 */
export async function SistemPaneliBaglantisi() {
  const personel = await mevcutPersonel();
  if (personel?.rol !== "sistem") return null;
  return (
    <Button asChild size="sm">
      <Link href="/sistem">
        <ServerCog data-icon="inline-start" />
        Sistem paneli
      </Link>
    </Button>
  );
}
