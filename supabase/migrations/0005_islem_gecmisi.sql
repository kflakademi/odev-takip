-- İdarenin görebildiği işlem geçmişi. Yapan ve hedefin adları kayıt anında metin olarak saklanır;
-- kişi, sınıf veya ödev sonradan silinse de geçmiş okunur kalır (bu yüzden yabancı anahtar yok).
create table public.islem_gecmisi (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  yapan_id uuid,
  yapan_ad text not null,
  yapan_rol text not null check (yapan_rol in ('ogretmen', 'idare')),
  tur text not null check (tur in ('sifre', 'ogrenci', 'ogretmen', 'sinif', 'atama', 'odev')),
  islem text not null,
  hedef text not null,
  ayrinti text
);

create index islem_gecmisi_zaman_idx on public.islem_gecmisi (created_at desc);
create index islem_gecmisi_tur_zaman_idx on public.islem_gecmisi (tur, created_at desc);

alter table public.islem_gecmisi enable row level security;
revoke all on public.islem_gecmisi from anon, authenticated;
grant select, insert, delete on public.islem_gecmisi to service_role;
