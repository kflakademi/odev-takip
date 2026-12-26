-- Öğrencinin kendi şifresini e-postayla sıfırlayabilmesi.
-- ogrenci_epostalari: öğrencinin doğruladığı adres. Öğrenci tablosundan ayrı tutulur; öğrenci listeleri ("select *")
-- adresi taşımaz, yalnızca öğrencinin kendisi ve sıfırlama akışı okur. Öğrenci silinince adres de silinir.
create table public.ogrenci_epostalari (
  ogrenci_id uuid primary key references public.ogrenciler (id) on delete cascade,
  eposta text not null check (char_length(eposta) between 3 and 254),
  dogrulandi_at timestamptz not null default now()
);

-- eposta_kodlari: gönderilen 6 haneli kodun yalnızca HMAC'i saklanır. Öğrenci ve amaç (adres doğrulama veya şifre
-- sıfırlama) başına tek satır olur; yeni kod eskisinin yerine geçer. gonderim ve deneme sayaçları ilk_at'ten
-- itibaren 24 saat boyunca birikir (yeni kod istemek hatalı deneme hakkını sıfırlamaz).
create table public.eposta_kodlari (
  ogrenci_id uuid not null references public.ogrenciler (id) on delete cascade,
  amac text not null check (amac in ('dogrula', 'sifirla')),
  eposta text not null,
  kod_hash text not null,
  bitis timestamptz not null,
  son_gonderim timestamptz not null default now(),
  ilk_at timestamptz not null default now(),
  gonderim int not null default 1,
  deneme int not null default 0,
  primary key (ogrenci_id, amac)
);

alter table public.ogrenci_epostalari enable row level security;
alter table public.eposta_kodlari enable row level security;
revoke all on public.ogrenci_epostalari from anon, authenticated;
revoke all on public.eposta_kodlari from anon, authenticated;
grant select, insert, update, delete on public.ogrenci_epostalari to service_role;
grant select, insert, update, delete on public.eposta_kodlari to service_role;
