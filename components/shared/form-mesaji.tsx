import { CircleAlert, CircleCheck } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function FormMesaji({ hata, mesaj }: { hata?: string; mesaj?: string }) {
  if (hata) {
    return (
      <Alert variant="destructive" role="alert">
        <CircleAlert />
        <AlertDescription>{hata}</AlertDescription>
      </Alert>
    );
  }
  if (mesaj) {
    return (
      <Alert role="status">
        <CircleCheck />
        <AlertDescription>{mesaj}</AlertDescription>
      </Alert>
    );
  }
  return null;
}
