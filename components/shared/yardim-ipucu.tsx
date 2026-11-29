"use client";

import type { ReactNode } from "react";
import { CircleHelp } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/**
 * Form etiketinin yanındaki küçük "?" düğmesi. Telefonda üzerine gelme olmadığı için ipucu
 * dokununca açılan bir balonda gösterilir; dışarı dokununca veya Esc ile kapanır.
 */
export function YardimIpucu({ etiket, children }: { etiket: string; children: ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${etiket} hakkında bilgi`}
          className="-m-1.5 inline-flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <CircleHelp className="size-4" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={16} className="w-72 max-w-[calc(100vw-2rem)] text-sm leading-relaxed">
        {children}
      </PopoverContent>
    </Popover>
  );
}
