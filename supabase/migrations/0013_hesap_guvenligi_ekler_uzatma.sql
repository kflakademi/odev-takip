-- 1) İlk şifre: idare/sistem tarafından verilen (geçici) şifreyle girilince kişi önce kendi şifresini belirler.
alter table public.ogretmenler add column sifre_degismeli boolean not null default false;

-- 2) Tüm cihazlardan çıkış: sürüm artırılınca o hesabın açık oturumları geçersiz olur (şifre değişmeden).
alter table public.ogretmenler add column oturum_surumu integer not null default 0;
alter table public.ogrenciler add column oturum_surumu integer not null default 0;

-- 3) Ödev ekleri (yönerge fotoğrafı/PDF): [{ "yol", "ad", "tur": "foto"|"pdf", "bayt" }]
alter table public.odevler add column ekler jsonb not null default '[]'::jsonb;

-- 4) Öğrenciye özel süre uzatma: ödevin son tarihi yalnızca o öğrenci için ileri alınır.
create table public.odev_uzatmalari (
  id uuid primary key default gen_random_uuid(),
  odev_id uuid not null references public.odevler (id) on delete cascade,
  ogrenci_id uuid not null references public.ogrenciler (id) on delete cascade,
  son_tarih timestamptz not null,
  created_at timestamptz not null default now(),
  unique (odev_id, ogrenci_id)
);
create index odev_uzatmalari_ogrenci_idx on public.odev_uzatmalari (ogrenci_id);
alter table public.odev_uzatmalari enable row level security;
revoke all on public.odev_uzatmalari from anon, authenticated;
grant select, insert, update, delete on public.odev_uzatmalari to service_role;

-- 5) Başarılı giriş geçmişi (sistem paneli). Ad kayıt anında saklanır; 90 gün sonra temizlik işi siler.
create table public.giris_kayitlari (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kullanici_id uuid not null,
  rol text not null check (rol in ('ogrenci', 'ogretmen', 'idare', 'sistem')),
  ad text not null,
  cihaz text not null,
  ip text
);
create index giris_kayitlari_zaman_idx on public.giris_kayitlari (created_at desc);
create index giris_kayitlari_rol_zaman_idx on public.giris_kayitlari (rol, created_at desc);
alter table public.giris_kayitlari enable row level security;
revoke all on public.giris_kayitlari from anon, authenticated;
grant select, insert, delete on public.giris_kayitlari to service_role;
