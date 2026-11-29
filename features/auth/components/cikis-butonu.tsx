import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cikisAction } from "../actions";

export function CikisButonu() {
  return (
    <form action={cikisAction}>
      <Button type="submit" variant="ghost" size="sm">
        <LogOut data-icon="inline-start" />
        Çıkış
      </Button>
    </form>
  );
}
