-- Başarısız giriş denemeleri: deneme yanılma saldırılarını sınırlamak için.
-- anahtar: "hesap:<tür>:<kimlik>" veya "ip:<adres>". Eski kayıtlar temizlik işi tarafından silinir.

create table public.giris_denemeleri (
  id bigint generated always as identity primary key,
  anahtar text not null,
  zaman timestamptz not null default now()
);
create index giris_denemeleri_anahtar_zaman_idx on public.giris_denemeleri (anahtar, zaman);
create index giris_denemeleri_zaman_idx on public.giris_denemeleri (zaman);

alter table public.giris_denemeleri enable row level security;
revoke all on public.giris_denemeleri from anon, authenticated;
grant select, insert, delete on public.giris_denemeleri to service_role;
