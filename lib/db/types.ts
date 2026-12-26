/** "sistem": bilişim öğretmeni; idarenin her yetkisine ek olarak sistem panelini yönetir. */
export type PersonelRol = "ogretmen" | "idare" | "sistem";
export type Rol = "ogrenci" | PersonelRol;
export type TeslimDurumu = "bekliyor" | "onaylandi" | "duzeltilmeli";

export interface Sinif {
  id: string;
  ad: string;
}

export interface Ders {
  id: string;
  ad: string;
}

export interface Ogretmen {
  id: string;
  kullanici_adi: string;
  sifre_hash: string;
  ad_soyad: string;
  rol: PersonelRol;
  /** İdare/sistem tarafından verilen ilk (geçici) şifre: kişi girişte önce kendi şifresini belirler. */
  sifre_degismeli: boolean;
  /** Artırılınca hesabın bütün açık oturumları kapanır ("tüm cihazlardan çıkış"). */
  oturum_surumu: number;
}

export interface Ogrenci {
  id: string;
  okul_no: string;
  ad: string;
  soyad: string;
  sinif_id: string;
  /** Öğrencinin kendi şifresi; boşsa (hiç belirlenmedi veya sıfırlandı) ilk şifreyle girer. */
  sifre_hash: string | null;
  /** "okulno.tcson4" ilk şifresinin hash'i; boşsa öğrencinin giriş bilgisi henüz tanımlanmamıştır. */
  ilk_sifre_hash: string | null;
  oturum_surumu: number;
}

/** Öğrenciye gönderilen e-posta kodunun amacı: adresi doğrulama veya şifre sıfırlama. */
export type EpostaKoduAmaci = "dogrula" | "sifirla";

/** Gönderilen e-posta kodu; kodun kendisi değil yalnızca HMAC'i saklanır. */
export interface EpostaKodu {
  ogrenci_id: string;
  amac: EpostaKoduAmaci;
  eposta: string;
  kod_hash: string;
  bitis: string;
  son_gonderim: string;
  /** gonderim ve deneme sayaçlarının biriktiği 24 saatlik pencerenin başı. */
  ilk_at: string;
  gonderim: number;
  deneme: number;
}

export interface DersAtamasi {
  id: string;
  ogretmen_id: string;
  ders_id: string;
  sinif_id: string;
}

export interface Odev {
  id: string;
  ders_id: string;
  sinif_id: string;
  ogretmen_id: string;
  baslik: string;
  aciklama: string;
  son_tarih: string;
  /** Öğrencinin bu ödev için gönderebileceği en fazla fotoğraf (1-10). */
  maks_foto: number;
  /** Öğretmenin eklediği yönerge dosyaları. */
  ekler: OdevEki[];
  /** Açıksa son tarihten sonra da teslim alınır; o teslimler "geç" işaretlenir. */
  gec_teslim: boolean;
  created_at: string;
}

export interface OdevEki {
  yol: string;
  ad: string;
  tur: "foto" | "pdf";
  bayt: number;
}

/** Bir öğrenci için ödevin son tarihinin uzatılması. */
export interface OdevUzatmasi {
  odev_id: string;
  ogrenci_id: string;
  son_tarih: string;
}

/** Başarılı giriş kaydı (sistem paneli). */
export interface GirisKaydi {
  id: string;
  created_at: string;
  kullanici_id: string;
  rol: Rol;
  ad: string;
  cihaz: string;
  ip: string | null;
}

export interface Teslim {
  id: string;
  odev_id: string;
  ogrenci_id: string;
  /** Teslimin sayfa fotoğrafları, sırasıyla. Saklama süresi dolunca boşalır. */
  foto_yollari: string[];
  durum: TeslimDurumu;
  not: string | null;
  /** İsteğe bağlı puan (0-100); yalnızca onaylanan teslimde olur. */
  puan: number | null;
  /** Son gönderim, (öğrenciye özel) son tarihten sonra yapıldı. */
  gec: boolean;
  created_at: string;
  karar_at: string | null;
}

/** Ödev başına teslim sayıları (veritabanında `odev_teslim_ozet` görünümü). */
export interface OdevTeslimOzeti {
  odev_id: string;
  teslim: number;
  onaylanan: number;
  bekleyen: number;
}

export type IslemTuru =
  | "sifre"
  | "ogrenci"
  | "ogretmen"
  | "sinif"
  | "atama"
  | "odev"
  | "teslim"
  | "sistem";

/** İşlem geçmişi kaydı. Adlar kayıt anındaki haliyle metin olarak saklanır. */
export interface IslemKaydi {
  id: string;
  created_at: string;
  yapan_id: string | null;
  yapan_ad: string;
  yapan_rol: Rol;
  tur: IslemTuru;
  islem: string;
  hedef: string;
  ayrinti: string | null;
}

/** Bir cihazın Web Push aboneliği. */
export interface BildirimAboneligi {
  kullanici_id: string;
  rol: Rol;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface YeniOgretmen {
  kullanici_adi: string;
  sifre_hash: string;
  ad_soyad: string;
  rol: PersonelRol;
  sifre_degismeli?: boolean;
}

export interface YeniOdev {
  ders_id: string;
  sinif_id: string;
  ogretmen_id: string;
  baslik: string;
  aciklama: string;
  son_tarih: string;
  maks_foto: number;
  ekler?: OdevEki[];
  gec_teslim?: boolean;
}

/**
 * Veri erişim katmanı. Supabase ve bellek içi (geliştirme) olmak üzere iki uygulaması vardır.
 * Yetki kontrolü burada değil, feature servislerinde yapılır.
 */
export interface Db {
  siniflar(): Promise<Sinif[]>;
  sinif(id: string): Promise<Sinif | null>;
  /** Aynı adla sınıf varsa null döner. */
  sinifOlustur(ad: string): Promise<Sinif | null>;
  /** Aynı adla başka sınıf varsa false döner. */
  sinifAdiniDegistir(id: string, ad: string): Promise<boolean>;
  /** Sınıfta öğrenci veya ödev varsa silmez, false döner (atamalar sınıfla birlikte silinir). */
  sinifSil(id: string): Promise<boolean>;
  dersler(): Promise<Ders[]>;
  ders(id: string): Promise<Ders | null>;
  dersBulVeyaOlustur(ad: string): Promise<Ders>;

  ogretmenler(): Promise<Ogretmen[]>;
  ogretmen(id: string): Promise<Ogretmen | null>;
  ogretmenByKullaniciAdi(kullaniciAdi: string): Promise<Ogretmen | null>;
  /** Kullanıcı adı alınmışsa null döner. */
  ogretmenOlustur(ogretmen: YeniOgretmen): Promise<Ogretmen | null>;
  /** `sifreDegismeli`: başkası (idare/sistem) verdiyse true, kişi kendisi belirlediyse false. */
  ogretmenSifreGuncelle(
    id: string,
    sifreHash: string,
    sifreDegismeli: boolean,
  ): Promise<void>;
  /** Hesabın oturum sürümünü artırır (tüm açık oturumlar geçersiz olur) ve yeni sürümü döner. */
  oturumSurumuArtir(
    tablo: "ogrenciler" | "ogretmenler",
    id: string,
  ): Promise<number>;
  /** Personelin ad soyad ve kullanıcı adını günceller; kullanıcı adı başkasındaysa false döner. */
  personelGuncelle(
    id: string,
    alanlar: Pick<Ogretmen, "ad_soyad" | "kullanici_adi">,
  ): Promise<boolean>;
  /** Yalnızca verilen roldeki hesabı siler (ödevi olmayan idare hesapları için). Silindiyse true. */
  personelSil(id: string, rol: PersonelRol): Promise<boolean>;
  /**
   * Öğretmeni, ödevlerini ve bu ödevlerin teslimlerini tek işlemde siler (veritabanı fonksiyonu
   * `ogretmen_sil`). Silinen teslimlerin fotoğraf yollarını döner; öğretmen yoksa veya idare hesabıysa null.
   */
  ogretmenSil(id: string): Promise<string[] | null>;

  /** Öğrenci listeleri okul numarasına göre sayısal sıralı döner (145, 146, 147...). */
  ogrenciler(): Promise<Ogrenci[]>;
  ogrenci(id: string): Promise<Ogrenci | null>;
  ogrenciByOkulNo(okulNo: string): Promise<Ogrenci | null>;
  sinifOgrencileri(sinifId: string): Promise<Ogrenci[]>;
  /** Yalnızca şifresi boşsa yazar. Yazıldıysa true döner (eşzamanlı ilk girişlerde tek kazanan olur). */
  ogrenciSifreBelirle(id: string, sifreHash: string): Promise<boolean>;
  ogrenciSifreSifirla(id: string): Promise<void>;
  ogrenciSifreGuncelle(id: string, sifreHash: string): Promise<void>;
  /** Okul numarası alınmışsa null döner. */
  ogrenciOlustur(
    ogrenci: Omit<Ogrenci, "id" | "sifre_hash" | "oturum_surumu">,
  ): Promise<Ogrenci | null>;
  ogrenciGuncelle(
    id: string,
    alanlar: Pick<Ogrenci, "ad" | "soyad" | "sinif_id"> & Partial<Pick<Ogrenci, "ilk_sifre_hash">>,
  ): Promise<void>;
  /** Öğrenciyi ve teslim kayıtlarını siler. */
  ogrenciSil(id: string): Promise<void>;

  /** Öğrencinin doğrulanmış e-posta adresi. */
  ogrenciEpostasi(ogrenciId: string): Promise<string | null>;
  ogrenciEpostasiKaydet(ogrenciId: string, eposta: string): Promise<void>;
  ogrenciEpostasiSil(ogrenciId: string): Promise<void>;
  epostaKodu(ogrenciId: string, amac: EpostaKoduAmaci): Promise<EpostaKodu | null>;
  /** Öğrenci ve amaç başına tek kod olur; varsa yerine yazar. */
  epostaKoduKaydet(kod: EpostaKodu): Promise<void>;
  /**
   * Bir deneme hakkı harcar: deneme sayısı hâlâ `mevcut` ise bir artırır ve true döner. Eşzamanlı iki tahminden
   * yalnızca biri geçer, böylece her tahmin mutlaka bir hak harcar.
   */
  epostaKoduDenemeHarca(ogrenciId: string, amac: EpostaKoduAmaci, mevcut: number): Promise<boolean>;
  epostaKoduSil(ogrenciId: string, amac: EpostaKoduAmaci): Promise<void>;

  atamalar(): Promise<DersAtamasi[]>;
  ogretmenAtamalari(ogretmenId: string): Promise<DersAtamasi[]>;
  sinifAtamalari(sinifId: string): Promise<DersAtamasi[]>;
  /** Aynı atama zaten varsa false döner. */
  atamaEkle(
    ogretmenId: string,
    dersId: string,
    sinifId: string,
  ): Promise<boolean>;
  atamaSil(id: string): Promise<void>;

  odevler(): Promise<Odev[]>;
  odev(id: string): Promise<Odev | null>;
  ogretmenOdevleri(ogretmenId: string): Promise<Odev[]>;
  sinifOdevleri(sinifId: string): Promise<Odev[]>;
  /** Aynı ödevi birden fazla sınıfa tek komutla (hepsi ya da hiçbiri) oluşturur. */
  odevleriOlustur(odevler: YeniOdev[]): Promise<Odev[]>;
  odevGuncelle(
    id: string,
    alanlar: Pick<
      Odev,
      "baslik" | "aciklama" | "son_tarih" | "maks_foto" | "gec_teslim"
    >,
  ): Promise<void>;
  /** Ödevi siler; teslimleri veritabanında aynı komutla (on delete cascade) silinir. */
  odevSil(id: string): Promise<void>;
  odevEkleriGuncelle(id: string, ekler: OdevEki[]): Promise<void>;
  odevUzatmalari(odevId: string): Promise<OdevUzatmasi[]>;
  ogrenciUzatmalari(ogrenciId: string): Promise<OdevUzatmasi[]>;
  uzatmaKaydet(
    odevId: string,
    ogrenciId: string,
    sonTarih: string,
  ): Promise<void>;
  uzatmaSil(odevId: string, ogrenciId: string): Promise<void>;
  /** Son tarihi verilen aralıkta (bas < t <= bit) olan uzatmalar (son gün hatırlatması). */
  araliktakiUzatmalar(bas: Date, bit: Date): Promise<OdevUzatmasi[]>;

  teslim(id: string): Promise<Teslim | null>;
  ogrenciTeslimi(odevId: string, ogrenciId: string): Promise<Teslim | null>;
  odevTeslimleri(odevId: string): Promise<Teslim[]>;
  ogrenciTeslimleri(ogrenciId: string): Promise<Teslim[]>;
  /**
   * Teslimi oluşturur veya fotoğrafını yeniler; durum "bekliyor", not ve karar tarihi boşalır.
   * Teslim onaylanmışsa hiçbir şey yazmaz ve null döner.
   */
  teslimFotoKaydet(
    odevId: string,
    ogrenciId: string,
    fotoYollari: string[],
    gec: boolean,
  ): Promise<Teslim | null>;
  teslimKarar(
    id: string,
    durum: Exclude<TeslimDurumu, "bekliyor">,
    not: string | null,
    puan: number | null,
  ): Promise<void>;
  /**
   * Kararı geri alır (teslim yeniden "bekliyor" olur). Yalnızca teslim hâlâ verilen durumdaysa yazar;
   * araya yeni bir yükleme veya başka bir karar girdiyse false döner.
   */
  teslimKararGeriAl(
    id: string,
    durum: Exclude<TeslimDurumu, "bekliyor">,
  ): Promise<boolean>;
  teslimOzetleri(): Promise<OdevTeslimOzeti[]>;
  /** Verilen ödevlerdeki onay bekleyen teslimler, en eski gönderim önce. */
  bekleyenTeslimler(odevIdleri: string[]): Promise<Teslim[]>;
  /** Tüm teslimlerin yalnızca ödev, öğrenci ve durum bilgisi (oran hesapları için). */
  teslimDurumlari(): Promise<
    Pick<Teslim, "odev_id" | "ogrenci_id" | "durum">[]
  >;

  /** Anahtarların her biri için `sonra` tarihinden beri kaydedilen başarısız giriş sayısı. */
  girisDenemeSayilari(
    anahtarlar: string[],
    sonra: Date,
  ): Promise<Map<string, number>>;
  girisDenemesiEkle(anahtarlar: string[]): Promise<void>;
  girisDenemeleriniSil(anahtar: string): Promise<void>;
  /** Anahtarın `sonra` tarihinden beri kaydedilen hatalı deneme zamanları, en yeni önce. */
  girisDenemeZamanlari(anahtar: string, sonra: Date): Promise<string[]>;
  /** Bir hesabın tüm cihazlardaki deneme kayıtlarını siler (şifre sıfırlanınca kilit de kalkar). */
  hesapDenemeleriniSil(hesap: string): Promise<void>;
  eskiGirisDenemeleriniSil(once: Date): Promise<void>;
  /** `sonra` tarihinden beri kaydedilen başarısız giriş denemelerinin anahtarları (sistem paneli için). */
  girisDenemeleri(sonra: Date): Promise<string[]>;
  /** Tüm giriş engellerini kaldırır (sistem paneli). */
  tumGirisDenemeleriniSil(): Promise<void>;
  abonelikSayisi(): Promise<number>;

  /** Aynı cihaz (endpoint) başka hesapla kaydedilirse abonelik o hesaba geçer. */
  abonelikKaydet(abonelik: BildirimAboneligi): Promise<void>;
  /** Yalnızca kendi aboneliğini siler (başkasının cihazını kapatamaz). */
  abonelikSil(endpoint: string, kullaniciId: string): Promise<void>;
  abonelikler(kullaniciIdleri: string[]): Promise<BildirimAboneligi[]>;
  /** Push servisi "artık geçerli değil" dediği abonelikleri temizler. */
  gecersizAbonelikleriSil(endpointler: string[]): Promise<void>;

  /** Sistem ayarlarının ham değerleri (anahtar -> JSON). Doğrulama ve varsayılanlar lib/ayarlar.ts'tedir. */
  sistemAyarlari(): Promise<
    Record<
      string,
      { deger: unknown; guncelleyen: string | null; updated_at: string }
    >
  >;
  sistemAyariKaydet(
    anahtar: string,
    deger: unknown,
    guncelleyen: string,
  ): Promise<void>;
  /** Teslim fotoğraflarının sayısı ve toplam boyutu (bayt). */
  depoOzeti(): Promise<{ dosya: number; bayt: number }>;
  /** Veritabanının toplam boyutu ve uygulama tablolarının kayıt sayısı ile kapladığı alan (indeksler dahil). */
  veritabaniOzeti(): Promise<{
    toplam: number;
    tablolar: { ad: string; bayt: number; satir: number }[];
  }>;

  girisKaydiEkle(kayit: Omit<GirisKaydi, "id" | "created_at">): Promise<void>;
  /** En yeni önce; `limit + 1` satır istenerek daha eski kayıt olup olmadığı anlaşılır. */
  girisKayitlari(filtre: {
    rol?: Rol;
    kullaniciId?: string;
    once?: string;
    limit: number;
  }): Promise<GirisKaydi[]>;
  /** Verilen zamandan eski giriş kayıtlarını siler (zaman verilmezse hepsini) ve silinen sayıyı döner. */
  eskiGirisKayitlariniSil(once?: Date): Promise<number>;
  /** Giriş kaydı sayısı; zaman verilirse ondan eski olanlar. */
  girisSayisi(once?: Date): Promise<number>;

  islemEkle(kayit: Omit<IslemKaydi, "id" | "created_at">): Promise<void>;
  /** En yeni kayıt önce; `limit + 1` satır istenerek daha eski kayıt olup olmadığı anlaşılır. */
  islemler(filtre: {
    tur?: IslemTuru;
    once?: string;
    limit: number;
  }): Promise<IslemKaydi[]>;
  /** Verilen zamandan eski kayıtları siler (zaman verilmezse hepsini) ve silinen sayıyı döner. */
  eskiIslemleriSil(once?: Date): Promise<number>;
  /** Kayıt sayısı; zaman verilirse ondan eski olanlar. */
  islemSayisi(once?: Date): Promise<number>;

  /** Karar tarihi `once` tarihinden eski, fotoğrafı duran onaylı/reddedilmiş teslimler. */
  suresiDolanFotolar(
    once: Date,
    limit: number,
  ): Promise<{ id: string; foto_yollari: string[] }[]>;
  /** Yalnızca fotoğraf yolları hâlâ verilen değerse temizler (araya yeni yükleme girdiyse dokunmaz). */
  fotolariTemizle(id: string, fotoYollari: string[]): Promise<void>;
}
