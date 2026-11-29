export { cn } from "cn";

/** Dosya boyutunu okunur yazar: "340 KB", "2,1 MB". */
export function boyutYaz(bayt: number): string {
  return bayt >= 1024 * 1024
    ? `${(bayt / 1024 / 1024).toFixed(1).replace(".", ",")} MB`
    : `${Math.max(1, Math.round(bayt / 1024))} KB`;
}
