-- Ödev takip sistemi: ilk şema.
-- Tüm tablolarda RLS açık ve hiçbir policy yok: anon/authenticated roller erişemez.
-- Veritabanına yalnızca sunucu kodu service role anahtarı ile erişir.

create extension if not exists pgcrypto;

create table public.siniflar (
  id uuid primary key default gen_random_uuid(),
  ad text not null unique,
  created_at timestamptz not null default now()
);

create table public.dersler (
  id uuid primary key default gen_random_uuid(),
  ad text not null unique,
  created_at timestamptz not null default now()
);

create table public.ogretmenler (
  id uuid primary key default gen_random_uuid(),
  kullanici_adi text not null unique,
  sifre_hash text not null,
  ad_soyad text not null,
  rol text not null default 'ogretmen' check (rol in ('ogretmen', 'idare')),
  created_at timestamptz not null default now()
);

create table public.ogrenciler (
  id uuid primary key default gen_random_uuid(),
  okul_no text not null unique,
  ad text not null,
  soyad text not null,
  sinif_id uuid not null references public.siniflar (id) on delete restrict,
  sifre_hash text,
  created_at timestamptz not null default now()
);
create index ogrenciler_sinif_id_idx on public.ogrenciler (sinif_id);

create table public.ders_atamalari (
  id uuid primary key default gen_random_uuid(),
  ogretmen_id uuid not null references public.ogretmenler (id) on delete cascade,
  ders_id uuid not null references public.dersler (id) on delete cascade,
  sinif_id uuid not null references public.siniflar (id) on delete cascade,
  unique (ogretmen_id, ders_id, sinif_id)
);
create index ders_atamalari_sinif_id_idx on public.ders_atamalari (sinif_id);
create index ders_atamalari_ders_id_idx on public.ders_atamalari (ders_id);

create table public.odevler (
  id uuid primary key default gen_random_uuid(),
  ders_id uuid not null references public.dersler (id) on delete restrict,
  sinif_id uuid not null references public.siniflar (id) on delete restrict,
  ogretmen_id uuid not null references public.ogretmenler (id) on delete restrict,
  baslik text not null check (char_length(baslik) between 1 and 200),
  aciklama text not null default '' check (char_length(aciklama) <= 2000),
  son_tarih timestamptz not null,
  created_at timestamptz not null default now()
);
create index odevler_sinif_id_idx on public.odevler (sinif_id);
create index odevler_ogretmen_id_idx on public.odevler (ogretmen_id);
create index odevler_ders_id_idx on public.odevler (ders_id);

create table public.teslimler (
  id uuid primary key default gen_random_uuid(),
  odev_id uuid not null references public.odevler (id) on delete cascade,
  ogrenci_id uuid not null references public.ogrenciler (id) on delete cascade,
  foto_yolu text,
  durum text not null default 'bekliyor' check (durum in ('bekliyor', 'onaylandi', 'duzeltilmeli')),
  "not" text check (char_length("not") <= 500),
  created_at timestamptz not null default now(),
  karar_at timestamptz,
  unique (odev_id, ogrenci_id)
);
create index teslimler_ogrenci_id_idx on public.teslimler (ogrenci_id);
-- Temizlik işi: fotoğrafı duran, karar verilmiş teslimler.
create index teslimler_temizlik_idx on public.teslimler (karar_at)
  where foto_yolu is not null and durum in ('onaylandi', 'duzeltilmeli');

-- Ödev başına teslim sayıları (raporlar). security_invoker: çağıranın yetkileriyle çalışır.
create view public.odev_teslim_ozet with (security_invoker = true) as
select
  odev_id,
  count(*)::int as teslim,
  (count(*) filter (where durum = 'onaylandi'))::int as onaylanan,
  (count(*) filter (where durum = 'bekliyor'))::int as bekleyen
from public.teslimler
group by odev_id;

alter table public.siniflar enable row level security;
alter table public.dersler enable row level security;
alter table public.ogretmenler enable row level security;
alter table public.ogrenciler enable row level security;
alter table public.ders_atamalari enable row level security;
alter table public.odevler enable row level security;
alter table public.teslimler enable row level security;

-- Görünüm ve tablolar istemci rollerine kapalı (RLS'ye ek olarak).
revoke all on public.siniflar, public.dersler, public.ogretmenler, public.ogrenciler,
  public.ders_atamalari, public.odevler, public.teslimler, public.odev_teslim_ozet
  from anon, authenticated;

-- Private fotoğraf bucket'ı: public URL yok, yalnızca sunucuda üretilen signed URL.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('odev-fotograflari', 'odev-fotograflari', false, 1572864, array['image/jpeg'])
on conflict (id) do nothing;
