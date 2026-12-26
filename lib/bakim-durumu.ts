// Proxy'de çalışır: bakım modunun açık olup olmadığını sistem ayarlarından okur.
// Proxy her istekte çalıştığı için değer kısa süre önbellekte tutulur; panelden yapılan değişiklik
// en geç ONBELLEK_MS içinde tüm sunuculara yansır. 'server-only' içermez (proxy dosyasından içe aktarılır).

const ONBELLEK_MS = 15_000;
let onbellek: { acik: boolean; zaman: number } | null = null;

export async function bakimdaMi(): Promise<boolean> {
  // Acil durum anahtarı: veritabanına ulaşılamasa bile siteyi bakıma almak için ortam değişkeni.
  if (process.env.BAKIM_MODU === "1") return true;
  // Yalnızca geliştirmede: yerel denemede bakım ekranını atlamak için (canlıda etkisizdir).
  if (process.env.NODE_ENV !== "production" && process.env.BAKIM_MODU === "0") return false;
  if (onbellek && Date.now() - onbellek.zaman < ONBELLEK_MS) return onbellek.acik;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anahtar = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anahtar) return false;

  let acik = onbellek?.acik ?? false;
  try {
    const yanit = await fetch(`${url}/rest/v1/sistem_ayarlari?anahtar=eq.bakim&select=deger`, {
      headers: { apikey: anahtar, Authorization: `Bearer ${anahtar}` },
      cache: "no-store",
      signal: AbortSignal.timeout(2000),
    });
    if (yanit.ok) {
      const satirlar = (await yanit.json()) as { deger?: { acik?: unknown } }[];
      acik = satirlar[0]?.deger?.acik === true;
    }
  } catch {
    // Okunamazsa son bilinen durum korunur.
  }
  onbellek = { acik, zaman: Date.now() };
  return acik;
}
