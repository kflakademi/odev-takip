export function OranCubugu({ oran, etiket }: { oran: number; etiket?: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{etiket ?? "Teslim oranı"}</span>
        <span className="font-medium text-foreground tabular-nums">%{oran}</span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-secondary"
        role="progressbar"
        aria-valuenow={oran}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={etiket ?? "Teslim oranı"}
      >
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${oran}%` }} />
      </div>
    </div>
  );
}
