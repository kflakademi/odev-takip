import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import type {
  BildirimAboneligi,
  Db,
  Ders,
  GirisKaydi,
  IslemKaydi,
  OdevUzatmasi,
  DersAtamasi,
  EpostaKodu,
  Odev,
  OdevTeslimOzeti,
  Ogrenci,
  Ogretmen,
  Sinif,
  Teslim,
} from "./types";

const SAYFA = 1000;

type Sorgu<T> = {
  range(
    from: number,
    to: number,
  ): PromiseLike<{ data: T[] | null; error: { message: string } | null }>;
};

/** Supabase tek istekte en fazla 1000 satır döndürür; tüm satırları sayfalayarak alır. */
async function hepsi<T>(sorgu: () => Sorgu<T>): Promise<T[]> {
  const sonuc: T[] = [];
  for (let from = 0; ; from += SAYFA) {
    const { data, error } = await sorgu().range(from, from + SAYFA - 1);
    if (error) throw new Error(error.message);
    sonuc.push(...(data ?? []));
    if (!data || data.length < SAYFA) return sonuc;
  }
}

function tek<T>({
  data,
  error,
}: {
  data: T | null;
  error: { message: string } | null;
}): T | null {
  if (error) throw new Error(error.message);
  return data;
}

function kontrol({ error }: { error: { message: string } | null }) {
  if (error) throw new Error(error.message);
}

const db = () => supabaseAdmin();

type GecmisTablosu = "islem_gecmisi" | "giris_kayitlari";

/** Geçmiş tablosunda verilen zamandan eski kayıtları siler (zaman verilmezse hepsini); silinen sayıyı döner. */
async function eskileriSil(tablo: GecmisTablosu, once?: Date): Promise<number> {
  // Zaman verilmezse tüm kayıtlar (delete koşulsuz çalışmadığı için her zaman sağlanan koşul).
  const sinir = (once ?? new Date(Date.now() + 864e5)).toISOString();
  const { count, error } = await db()
    .from(tablo)
    .delete({ count: "exact" })
    .lt("created_at", sinir);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

/** Geçmiş tablosundaki kayıt sayısı; zaman verilirse ondan eski olanlar. */
async function eskiSayisi(tablo: GecmisTablosu, once?: Date): Promise<number> {
  let q = db().from(tablo).select("id", { count: "exact", head: true });
  if (once) q = q.lt("created_at", once.toISOString());
  const { count, error } = await q;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

const BENZERSIZLIK_IHLALI = "23505";

/**
 * Öğrenciler okul numarasına göre sayısal sıralanır (145, 146, 1000). Veritabanı metin olarak
 * sıralar ("1000" < "145"); sorgudaki order yalnızca sayfalamanın kararlı olması içindir.
 */
/** PostgREST eşitlik filtresi için Postgres dizi değişmezi: {"a","b"}. */
const diziDegismezi = (degerler: string[]) =>
  `{${degerler.map((v) => `"${v.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`).join(",")}}`;

const okulNoSirasi = (a: Ogrenci, b: Ogrenci) =>
  a.okul_no.localeCompare(b.okul_no, "tr", { numeric: true });

export const supabaseDb: Db = {
  siniflar: () =>
    hepsi(() => db().from("siniflar").select("id, ad").order("ad")),
  sinif: async (id) =>
    tek(
      await db().from("siniflar").select("id, ad").eq("id", id).maybeSingle(),
    ),
  sinifOlustur: async (ad) => {
    const r = await db()
      .from("siniflar")
      .insert({ ad })
      .select("id, ad")
      .single();
    if (r.error?.code === BENZERSIZLIK_IHLALI) return null;
    return tek<Sinif>(r);
  },
  sinifAdiniDegistir: async (id, ad) => {
    const { error } = await db().from("siniflar").update({ ad }).eq("id", id);
    if (error?.code === BENZERSIZLIK_IHLALI) return false;
    if (error) throw new Error(error.message);
    return true;
  },
  sinifSil: async (id) => {
    const { error } = await db().from("siniflar").delete().eq("id", id);
    // Yabancı anahtar ihlali: sınıfa bağlı öğrenci veya ödev var.
    if (error?.code === "23503") return false;
    if (error) throw new Error(error.message);
    return true;
  },
  dersler: () => hepsi(() => db().from("dersler").select("id, ad").order("ad")),
  ders: async (id) =>
    tek(await db().from("dersler").select("id, ad").eq("id", id).maybeSingle()),

  dersBulVeyaOlustur: async (ad) => {
    // ignoreDuplicates: ders zaten varsa dokunmaz; ardından kayıt ada göre okunur.
    kontrol(
      await db()
        .from("dersler")
        .upsert({ ad }, { onConflict: "ad", ignoreDuplicates: true }),
    );
    const ders = tek<Ders>(
      await db().from("dersler").select("id, ad").eq("ad", ad).single(),
    );
    if (!ders) throw new Error("Ders oluşturulamadı.");
    return ders;
  },

  ogretmenler: () =>
    hepsi<Ogretmen>(() =>
      db().from("ogretmenler").select("*").order("ad_soyad"),
    ),
  ogretmen: async (id) =>
    tek(await db().from("ogretmenler").select("*").eq("id", id).maybeSingle()),
  ogretmenByKullaniciAdi: async (k) =>
    tek(
      await db()
        .from("ogretmenler")
        .select("*")
        .eq("kullanici_adi", k)
        .maybeSingle(),
    ),

  ogretmenOlustur: async (ogretmen) => {
    const r = await db()
      .from("ogretmenler")
      .insert(ogretmen)
      .select("*")
      .single();
    if (r.error?.code === BENZERSIZLIK_IHLALI) return null;
    return tek<Ogretmen>(r);
  },

  ogretmenSifreGuncelle: async (id, hash, sifreDegismeli) =>
    kontrol(
      await db()
        .from("ogretmenler")
        .update({ sifre_hash: hash, sifre_degismeli: sifreDegismeli })
        .eq("id", id),
    ),
  oturumSurumuArtir: async (tablo, id) => {
    const { data, error } = await db()
      .from(tablo)
      .select("oturum_surumu")
      .eq("id", id)
      .single();
    if (error) throw new Error(error.message);
    const yeni = Number(data.oturum_surumu ?? 0) + 1;
    kontrol(
      await db().from(tablo).update({ oturum_surumu: yeni }).eq("id", id),
    );
    return yeni;
  },

  personelGuncelle: async (id, alanlar) => {
    const { error } = await db()
      .from("ogretmenler")
      .update(alanlar)
      .eq("id", id);
    if (error?.code === BENZERSIZLIK_IHLALI) return false;
    if (error) throw new Error(error.message);
    return true;
  },
  personelSil: async (id, rol) => {
    const { data, error } = await db()
      .from("ogretmenler")
      .delete()
      .eq("id", id)
      .eq("rol", rol)
      .select("id");
    if (error) throw new Error(error.message);
    return (data ?? []).length === 1;
  },

  ogretmenSil: async (id) => {
    const { data, error } = await db().rpc("ogretmen_sil", { p_id: id });
    if (error?.message.includes("ogretmen_bulunamadi")) return null;
    if (error) throw new Error(error.message);
    return (data ?? []) as string[];
  },

  ogrenciler: async () =>
    (
      await hepsi<Ogrenci>(() =>
        db().from("ogrenciler").select("*").order("okul_no"),
      )
    ).sort(okulNoSirasi),
  ogrenci: async (id) =>
    tek(await db().from("ogrenciler").select("*").eq("id", id).maybeSingle()),
  ogrenciByOkulNo: async (no) =>
    tek(
      await db().from("ogrenciler").select("*").eq("okul_no", no).maybeSingle(),
    ),
  sinifOgrencileri: async (sinifId) =>
    (
      await hepsi<Ogrenci>(() =>
        db()
          .from("ogrenciler")
          .select("*")
          .eq("sinif_id", sinifId)
          .order("okul_no"),
      )
    ).sort(okulNoSirasi),
  ogrenciSifreBelirle: async (id, hash) => {
    const { data, error } = await db()
      .from("ogrenciler")
      .update({ sifre_hash: hash })
      .eq("id", id)
      .is("sifre_hash", null)
      .select("id");
    if (error) throw new Error(error.message);
    return (data ?? []).length === 1;
  },
  ogrenciSifreSifirla: async (id) =>
    kontrol(
      await db().from("ogrenciler").update({ sifre_hash: null }).eq("id", id),
    ),

  ogrenciSifreGuncelle: async (id, hash) =>
    kontrol(
      await db().from("ogrenciler").update({ sifre_hash: hash }).eq("id", id),
    ),
  ogrenciOlustur: async (ogrenci) => {
    const r = await db()
      .from("ogrenciler")
      .insert(ogrenci)
      .select("*")
      .single();
    if (r.error?.code === BENZERSIZLIK_IHLALI) return null;
    return tek<Ogrenci>(r);
  },
  ogrenciGuncelle: async (id, alanlar) =>
    kontrol(await db().from("ogrenciler").update(alanlar).eq("id", id)),
  ogrenciSil: async (id) =>
    kontrol(await db().from("ogrenciler").delete().eq("id", id)),

  ogrenciEpostasi: async (ogrenciId) =>
    tek<{ eposta: string }>(
      await db().from("ogrenci_epostalari").select("eposta").eq("ogrenci_id", ogrenciId).maybeSingle(),
    )?.eposta ?? null,
  ogrenciEpostasiKaydet: async (ogrenciId, eposta) =>
    kontrol(
      await db()
        .from("ogrenci_epostalari")
        .upsert({ ogrenci_id: ogrenciId, eposta, dogrulandi_at: new Date().toISOString() }),
    ),
  ogrenciEpostasiSil: async (ogrenciId) =>
    kontrol(await db().from("ogrenci_epostalari").delete().eq("ogrenci_id", ogrenciId)),
  epostaKodu: async (ogrenciId, amac) =>
    tek<EpostaKodu>(
      await db().from("eposta_kodlari").select("*").eq("ogrenci_id", ogrenciId).eq("amac", amac).maybeSingle(),
    ),
  epostaKoduKaydet: async (kod) => kontrol(await db().from("eposta_kodlari").upsert(kod)),
  epostaKoduDenemeHarca: async (ogrenciId, amac, mevcut) => {
    const { data, error } = await db()
      .from("eposta_kodlari")
      .update({ deneme: mevcut + 1 })
      .eq("ogrenci_id", ogrenciId)
      .eq("amac", amac)
      .eq("deneme", mevcut)
      .select("ogrenci_id");
    if (error) throw new Error(error.message);
    return (data ?? []).length > 0;
  },
  epostaKoduSil: async (ogrenciId, amac) =>
    kontrol(await db().from("eposta_kodlari").delete().eq("ogrenci_id", ogrenciId).eq("amac", amac)),

  atamalar: () =>
    hepsi<DersAtamasi>(() => db().from("ders_atamalari").select("*")),
  ogretmenAtamalari: (id) =>
    hepsi<DersAtamasi>(() =>
      db().from("ders_atamalari").select("*").eq("ogretmen_id", id),
    ),
  sinifAtamalari: (id) =>
    hepsi<DersAtamasi>(() =>
      db().from("ders_atamalari").select("*").eq("sinif_id", id),
    ),

  atamaEkle: async (ogretmenId, dersId, sinifId) => {
    const { error } = await db()
      .from("ders_atamalari")
      .insert({ ogretmen_id: ogretmenId, ders_id: dersId, sinif_id: sinifId });
    if (error?.code === BENZERSIZLIK_IHLALI) return false;
    if (error) throw new Error(error.message);
    return true;
  },
  atamaSil: async (id) =>
    kontrol(await db().from("ders_atamalari").delete().eq("id", id)),

  odevler: () =>
    hepsi<Odev>(() =>
      db().from("odevler").select("*").order("son_tarih", { ascending: false }),
    ),
  odev: async (id) =>
    tek(await db().from("odevler").select("*").eq("id", id).maybeSingle()),
  ogretmenOdevleri: (id) =>
    hepsi<Odev>(() =>
      db()
        .from("odevler")
        .select("*")
        .eq("ogretmen_id", id)
        .order("son_tarih", { ascending: false }),
    ),
  sinifOdevleri: (id) =>
    hepsi<Odev>(() =>
      db()
        .from("odevler")
        .select("*")
        .eq("sinif_id", id)
        .order("son_tarih", { ascending: false }),
    ),
  odevleriOlustur: async (odevler) => {
    const { data, error } = await db()
      .from("odevler")
      .insert(odevler)
      .select("*");
    if (error) throw new Error(error.message);
    if (!data || data.length !== odevler.length)
      throw new Error("Ödev oluşturulamadı.");
    return data as Odev[];
  },

  odevGuncelle: async (id, alanlar) =>
    kontrol(await db().from("odevler").update(alanlar).eq("id", id)),
  odevSil: async (id) =>
    kontrol(await db().from("odevler").delete().eq("id", id)),
  odevEkleriGuncelle: async (id, ekler) =>
    kontrol(await db().from("odevler").update({ ekler }).eq("id", id)),
  odevUzatmalari: (odevId) =>
    hepsi<OdevUzatmasi>(() =>
      db()
        .from("odev_uzatmalari")
        .select("odev_id, ogrenci_id, son_tarih")
        .eq("odev_id", odevId)
        .order("id"),
    ),
  ogrenciUzatmalari: (ogrenciId) =>
    hepsi<OdevUzatmasi>(() =>
      db()
        .from("odev_uzatmalari")
        .select("odev_id, ogrenci_id, son_tarih")
        .eq("ogrenci_id", ogrenciId)
        .order("id"),
    ),
  uzatmaKaydet: async (odevId, ogrenciId, sonTarih) =>
    kontrol(
      await db()
        .from("odev_uzatmalari")
        .upsert(
          { odev_id: odevId, ogrenci_id: ogrenciId, son_tarih: sonTarih },
          { onConflict: "odev_id,ogrenci_id" },
        ),
    ),
  araliktakiUzatmalar: (bas, bit) =>
    hepsi<OdevUzatmasi>(() =>
      db()
        .from("odev_uzatmalari")
        .select("odev_id, ogrenci_id, son_tarih")
        .gt("son_tarih", bas.toISOString())
        .lte("son_tarih", bit.toISOString())
        .order("id"),
    ),
  uzatmaSil: async (odevId, ogrenciId) =>
    kontrol(
      await db()
        .from("odev_uzatmalari")
        .delete()
        .eq("odev_id", odevId)
        .eq("ogrenci_id", ogrenciId),
    ),

  teslim: async (id) =>
    tek(await db().from("teslimler").select("*").eq("id", id).maybeSingle()),
  ogrenciTeslimi: async (odevId, ogrenciId) =>
    tek(
      await db()
        .from("teslimler")
        .select("*")
        .eq("odev_id", odevId)
        .eq("ogrenci_id", ogrenciId)
        .maybeSingle(),
    ),
  odevTeslimleri: (id) =>
    hepsi<Teslim>(() => db().from("teslimler").select("*").eq("odev_id", id)),
  ogrenciTeslimleri: (id) =>
    hepsi<Teslim>(() =>
      db().from("teslimler").select("*").eq("ogrenci_id", id),
    ),
  teslimFotoKaydet: async (odevId, ogrenciId, fotoYollari, gec) => {
    const yeni = {
      foto_yollari: fotoYollari,
      durum: "bekliyor",
      not: null,
      puan: null,
      gec,
      karar_at: null,
      created_at: new Date().toISOString(),
    };
    // Onaylanmış teslim değiştirilmez: koşul güncellemenin kendisinde, araya giren onayı da korur.
    const { data, error } = await db()
      .from("teslimler")
      .update(yeni)
      .eq("odev_id", odevId)
      .eq("ogrenci_id", ogrenciId)
      .neq("durum", "onaylandi")
      .select("*");
    if (error) throw new Error(error.message);
    if (data && data.length > 0) return data[0] as Teslim;

    const ekle = await db()
      .from("teslimler")
      .insert({ odev_id: odevId, ogrenci_id: ogrenciId, ...yeni })
      .select("*")
      .single();
    // Benzersizlik ihlali: kayıt zaten var ve onaylı (ya da eşzamanlı başka bir yükleme kazandı).
    if (ekle.error?.code === "23505") return null;
    const row = tek<Teslim>(ekle);
    if (!row) throw new Error("Teslim kaydedilemedi.");
    return row;
  },
  teslimKarar: async (id, durum, not, puan) =>
    kontrol(
      await db()
        .from("teslimler")
        .update({
          durum,
          not,
          puan: durum === "onaylandi" ? puan : null,
          karar_at: new Date().toISOString(),
        })
        .eq("id", id),
    ),
  teslimKararGeriAl: async (id, durum) => {
    const { data, error } = await db()
      .from("teslimler")
      .update({ durum: "bekliyor", not: null, puan: null, karar_at: null })
      .eq("id", id)
      .eq("durum", durum)
      .select("id");
    if (error) throw new Error(error.message);
    return (data ?? []).length === 1;
  },
  bekleyenTeslimler: async (odevIdleri) => {
    // URL uzunluğunu sınırlı tutmak için kimlikler 100'lük gruplar halinde sorgulanır.
    const sonuc: Teslim[] = [];
    for (let i = 0; i < odevIdleri.length; i += 100) {
      const grup = odevIdleri.slice(i, i + 100);
      sonuc.push(
        ...(await hepsi<Teslim>(() =>
          db()
            .from("teslimler")
            .select("*")
            .in("odev_id", grup)
            .eq("durum", "bekliyor")
            .order("created_at"),
        )),
      );
    }
    return sonuc.sort((a, b) => a.created_at.localeCompare(b.created_at));
  },
  teslimDurumlari: () =>
    hepsi<Pick<Teslim, "odev_id" | "ogrenci_id" | "durum">>(() =>
      db().from("teslimler").select("odev_id, ogrenci_id, durum").order("id"),
    ),
  teslimOzetleri: () =>
    hepsi<OdevTeslimOzeti>(() => db().from("odev_teslim_ozet").select("*")),

  girisDenemeSayilari: async (anahtarlar, sonra) => {
    const sayilar = await Promise.all(
      anahtarlar.map(async (a) => {
        const { count, error } = await db()
          .from("giris_denemeleri")
          .select("id", { count: "exact", head: true })
          .eq("anahtar", a)
          .gte("zaman", sonra.toISOString());
        if (error) throw new Error(error.message);
        return [a, count ?? 0] as const;
      }),
    );
    return new Map(sayilar);
  },
  girisDenemesiEkle: async (anahtarlar) =>
    kontrol(
      await db()
        .from("giris_denemeleri")
        .insert(anahtarlar.map((anahtar) => ({ anahtar }))),
    ),
  girisDenemeZamanlari: async (anahtar, sonra) => {
    const { data, error } = await db()
      .from("giris_denemeleri")
      .select("zaman")
      .eq("anahtar", anahtar)
      .gte("zaman", sonra.toISOString())
      .order("zaman", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => r.zaman as string);
  },
  hesapDenemeleriniSil: async (hesap) =>
    kontrol(
      await db()
        .from("giris_denemeleri")
        .delete()
        .or(
          `anahtar.eq."hesap:${hesap}",anahtar.like."hesap:${hesap}|cihaz:*"`,
        ),
    ),
  girisDenemeleriniSil: async (anahtar) =>
    kontrol(
      await db().from("giris_denemeleri").delete().eq("anahtar", anahtar),
    ),
  eskiGirisDenemeleriniSil: async (once) =>
    kontrol(
      await db()
        .from("giris_denemeleri")
        .delete()
        .lt("zaman", once.toISOString()),
    ),

  abonelikKaydet: async (a) =>
    kontrol(
      await db()
        .from("bildirim_abonelikleri")
        .upsert(a, { onConflict: "endpoint" }),
    ),
  abonelikSil: async (endpoint, kullaniciId) =>
    kontrol(
      await db()
        .from("bildirim_abonelikleri")
        .delete()
        .eq("endpoint", endpoint)
        .eq("kullanici_id", kullaniciId),
    ),
  abonelikler: async (kullaniciIdleri) => {
    const sonuc: BildirimAboneligi[] = [];
    for (let i = 0; i < kullaniciIdleri.length; i += 100) {
      const grup = kullaniciIdleri.slice(i, i + 100);
      sonuc.push(
        ...(await hepsi<BildirimAboneligi>(() =>
          db()
            .from("bildirim_abonelikleri")
            .select("kullanici_id, rol, endpoint, p256dh, auth")
            .in("kullanici_id", grup)
            .order("id"),
        )),
      );
    }
    return sonuc;
  },
  gecersizAbonelikleriSil: async (endpointler) => {
    for (let i = 0; i < endpointler.length; i += 50) {
      kontrol(
        await db()
          .from("bildirim_abonelikleri")
          .delete()
          .in("endpoint", endpointler.slice(i, i + 50)),
      );
    }
  },

  sistemAyarlari: async () => {
    const { data, error } = await db()
      .from("sistem_ayarlari")
      .select("anahtar, deger, guncelleyen, updated_at");
    if (error) throw new Error(error.message);
    return Object.fromEntries(
      (data ?? []).map((r) => [
        r.anahtar as string,
        {
          deger: r.deger,
          guncelleyen: r.guncelleyen,
          updated_at: r.updated_at,
        },
      ]),
    );
  },
  sistemAyariKaydet: async (anahtar, deger, guncelleyen) =>
    kontrol(
      await db()
        .from("sistem_ayarlari")
        .upsert(
          { anahtar, deger, guncelleyen, updated_at: new Date().toISOString() },
          { onConflict: "anahtar" },
        ),
    ),
  depoOzeti: async () => {
    const { data, error } = await db().rpc("sistem_depo_ozeti");
    if (error) throw new Error(error.message);
    const r = (data as { dosya: number; bayt: number }[] | null)?.[0];
    return { dosya: Number(r?.dosya ?? 0), bayt: Number(r?.bayt ?? 0) };
  },

  girisDenemeleri: async (sonra) =>
    (
      await hepsi<{ anahtar: string }>(() =>
        db()
          .from("giris_denemeleri")
          .select("anahtar")
          .gte("zaman", sonra.toISOString())
          .order("id"),
      )
    ).map((r) => r.anahtar),
  tumGirisDenemeleriniSil: async () =>
    kontrol(
      await db()
        .from("giris_denemeleri")
        .delete()
        .gte("zaman", "1970-01-01T00:00:00Z"),
    ),
  abonelikSayisi: async () => {
    const { count, error } = await db()
      .from("bildirim_abonelikleri")
      .select("id", { count: "exact", head: true });
    if (error) throw new Error(error.message);
    return count ?? 0;
  },

  veritabaniOzeti: async () => {
    const { data, error } = await db().rpc("sistem_veritabani_ozeti");
    if (error) throw new Error(error.message);
    const v = data as {
      toplam?: number;
      tablolar?: { ad: string; bayt: number; satir: number }[];
    } | null;
    return {
      toplam: Number(v?.toplam ?? 0),
      tablolar: (v?.tablolar ?? []).map((t) => ({
        ad: t.ad,
        bayt: Number(t.bayt),
        satir: Number(t.satir),
      })),
    };
  },

  girisKaydiEkle: async (kayit) =>
    kontrol(await db().from("giris_kayitlari").insert(kayit)),
  girisKayitlari: async ({ rol, kullaniciId, once, limit }) => {
    let q = db()
      .from("giris_kayitlari")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (rol) q = q.eq("rol", rol);
    if (kullaniciId) q = q.eq("kullanici_id", kullaniciId);
    if (once) q = q.lt("created_at", once);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data ?? []) as GirisKaydi[];
  },
  eskiGirisKayitlariniSil: (once) => eskileriSil("giris_kayitlari", once),
  girisSayisi: (once) => eskiSayisi("giris_kayitlari", once),

  islemEkle: async (kayit) =>
    kontrol(await db().from("islem_gecmisi").insert(kayit)),
  islemler: async ({ tur, once, limit }) => {
    let q = db()
      .from("islem_gecmisi")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (tur) q = q.eq("tur", tur);
    if (once) q = q.lt("created_at", once);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data ?? []) as IslemKaydi[];
  },
  eskiIslemleriSil: (once) => eskileriSil("islem_gecmisi", once),
  islemSayisi: (once) => eskiSayisi("islem_gecmisi", once),

  suresiDolanFotolar: async (once, limit) => {
    const { data, error } = await db()
      .from("teslimler")
      .select("id, foto_yollari")
      .neq("foto_yollari", "{}")
      .in("durum", ["onaylandi", "duzeltilmeli"])
      .lt("karar_at", once.toISOString())
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []) as { id: string; foto_yollari: string[] }[];
  },
  fotolariTemizle: async (id, fotoYollari) =>
    kontrol(
      await db()
        .from("teslimler")
        .update({ foto_yollari: [] })
        .eq("id", id)
        .eq("foto_yollari", diziDegismezi(fotoYollari)),
    ),
};
