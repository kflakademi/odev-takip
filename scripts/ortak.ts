import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";

export function supabase(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error("NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY .env.local içinde tanımlı olmalı.");
    process.exit(1);
  }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/**
 * Basit CSV okuyucu: UTF-8 (BOM olabilir), virgül veya noktalı virgül ayraç,
 * çift tırnaklı alanlar ve "" kaçışı desteklenir. İlk satır başlıktır.
 */
export function csvOku(dosya: string): Record<string, string>[] {
  const metin = readFileSync(dosya, "utf8").replace(/^﻿/, "");
  const ilkSatir = metin.split(/\r?\n/, 1)[0] ?? "";
  const ayrac = ilkSatir.includes(";") && !ilkSatir.includes(",") ? ";" : ",";

  const satirlar: string[][] = [];
  let alan = "";
  let satir: string[] = [];
  let tirnak = false;
  for (let i = 0; i < metin.length; i++) {
    const c = metin[i];
    if (tirnak) {
      if (c === '"' && metin[i + 1] === '"') {
        alan += '"';
        i++;
      } else if (c === '"') tirnak = false;
      else alan += c;
    } else if (c === '"') tirnak = true;
    else if (c === ayrac) {
      satir.push(alan);
      alan = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && metin[i + 1] === "\n") i++;
      satir.push(alan);
      satirlar.push(satir);
      satir = [];
      alan = "";
    } else alan += c;
  }
  if (alan || satir.length) {
    satir.push(alan);
    satirlar.push(satir);
  }

  const [baslik, ...veri] = satirlar.filter((s) => s.some((h) => h.trim() !== ""));
  if (!baslik) return [];
  const anahtarlar = baslik.map((h) => h.trim().toLowerCase());
  return veri.map((s) => Object.fromEntries(anahtarlar.map((k, i) => [k, (s[i] ?? "").trim()])));
}

export function sutunlariDenetle(satirlar: Record<string, string>[], gerekli: string[]) {
  const eksik = gerekli.filter((k) => satirlar.length > 0 && !(k in satirlar[0]));
  if (satirlar.length === 0 || eksik.length > 0) {
    console.error(`CSV boş veya eksik sütun var. Gerekli sütunlar: ${gerekli.join(", ")}`);
    process.exit(1);
  }
}

/** Ada göre kayıt bulur, yoksa oluşturur (siniflar, dersler). */
export async function adlaGetirVeyaOlustur(
  db: SupabaseClient,
  tablo: "siniflar" | "dersler",
  adlar: string[],
): Promise<Map<string, string>> {
  const benzersiz = [...new Set(adlar)];
  if (benzersiz.length > 0) {
    const { error } = await db
      .from(tablo)
      .upsert(
        benzersiz.map((ad) => ({ ad })),
        { onConflict: "ad", ignoreDuplicates: true },
      );
    if (error) throw new Error(`${tablo}: ${error.message}`);
  }
  const { data, error } = await db.from(tablo).select("id, ad").in("ad", benzersiz);
  if (error) throw new Error(`${tablo}: ${error.message}`);
  return new Map((data ?? []).map((r: { id: string; ad: string }) => [r.ad, r.id]));
}

export function sor(soru: string, gizli = false): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  if (gizli) {
    // Girilen karakterleri ekrana yazdırma.
    const r = rl as unknown as { _writeToOutput: (s: string) => void; output: NodeJS.WriteStream };
    r._writeToOutput = (s: string) => {
      if (s.includes(soru)) r.output.write(s);
    };
  }
  return new Promise((resolve) =>
    rl.question(soru, (cevap) => {
      if (gizli) process.stdout.write("\n");
      rl.close();
      resolve(cevap.trim());
    }),
  );
}
