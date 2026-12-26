const SAAT_DILIMI = "Europe/Istanbul";

const tarihSaat = new Intl.DateTimeFormat("tr-TR", {
  timeZone: SAAT_DILIMI,
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function tarihYaz(iso: string): string {
  return tarihSaat.format(new Date(iso));
}

/** `datetime-local` değerini Türkiye saati (UTC+3, yaz saati uygulanmıyor) olarak ISO'ya çevirir. */
export function yerelTarihtenIso(deger: string): string {
  return new Date(`${deger}:00+03:00`).toISOString();
}

export function suresiGectiMi(iso: string, simdi: Date = new Date()): boolean {
  return new Date(iso).getTime() < simdi.getTime();
}

export function yuzde(pay: number, payda: number): number {
  return payda === 0 ? 0 : Math.round((pay / payda) * 100);
}

/** Varsayılan son tarih: bugünden `gun` gün sonra 23:59 (Türkiye saati), `datetime-local` biçiminde. */
export function varsayilanSonTarih(gun = 7): string {
  const d = new Date(Date.now() + gun * 24 * 60 * 60 * 1000);
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: SAAT_DILIMI }).format(d);
  return `${ymd}T23:59`;
}

const yerelParcalar = new Intl.DateTimeFormat("en-CA", {
  timeZone: SAAT_DILIMI,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** ISO zamanı Türkiye saatine göre `datetime-local` biçimine çevirir (yerelTarihtenIso'nun tersi). */
export function isoYerelTarihe(iso: string): string {
  const p = yerelParcalar.formatToParts(new Date(iso));
  const al = (t: Intl.DateTimeFormatPartTypes) => p.find((x) => x.type === t)?.value ?? "00";
  return `${al("year")}-${al("month")}-${al("day")}T${al("hour")}:${al("minute")}`;
}

/** Süre uzatmada önerilen tarih (`datetime-local`): ödevin tarihinden, süresi geçtiyse şimdiden iki gün sonra. */
export function uzatmaOnerisi(sonTarih: string): string {
  const taban = Math.max(new Date(sonTarih).getTime(), Date.now());
  return isoYerelTarihe(new Date(taban + 2 * 24 * 60 * 60 * 1000).toISOString());
}

const gunBicimi = new Intl.DateTimeFormat("en-CA", { timeZone: SAAT_DILIMI });

/** ISO zamanın Türkiye saatine göre günü: "2026-12-01" (takvimde günlere göre gruplamak için). */
export function gunAnahtari(iso: string | number): string {
  return gunBicimi.format(new Date(iso));
}

/** Türkiye saatine göre bugünün günü. */
export function bugununAnahtari(): string {
  return gunAnahtari(Date.now());
}
