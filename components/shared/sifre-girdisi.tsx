"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Şifre alanı: sağdaki göz düğmesiyle yazılan şifre gösterilip gizlenebilir.
 * Input ile aynı özellikleri alır; yalnızca "type" bileşen tarafından yönetilir.
 */
export function SifreGirdisi({ className, ...props }: Omit<React.ComponentProps<typeof Input>, "type">) {
  const [gorunur, setGorunur] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={gorunur ? "text" : "password"} className={cn("pr-11", className)} />
      <button
        type="button"
        onClick={() => setGorunur((g) => !g)}
        aria-label={gorunur ? "Şifreyi gizle" : "Şifreyi göster"}
        aria-pressed={gorunur}
        aria-controls={props.id}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {gorunur ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
      </button>
    </div>
  );
}
