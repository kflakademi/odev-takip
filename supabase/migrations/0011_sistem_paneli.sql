-- Sistem paneli: "sistem" rolü (bilişim öğretmeni) idarenin her yetkisine ek olarak sistem ayarlarını yönetir.

-- 1) Rol: personel hesapları, işlem geçmişi ve bildirim abonelikleri "sistem" rolünü kabul eder.
alter table public.ogretmenler drop constraint ogretmenler_rol_check;
alter table public.ogretmenler add constraint ogretmenler_rol_check check (rol in ('ogretmen', 'idare', 'sistem'));

alter table public.islem_gecmisi drop constraint islem_gecmisi_yapan_rol_check;
alter table public.islem_gecmisi
  add constraint islem_gecmisi_yapan_rol_check check (yapan_rol in ('ogrenci', 'ogretmen', 'idare', 'sistem'));

alter table public.islem_gecmisi drop constraint islem_gecmisi_tur_check;
alter table public.islem_gecmisi
  add constraint islem_gecmisi_tur_check
  check (tur in ('sifre', 'ogrenci', 'ogretmen', 'sinif', 'atama', 'odev', 'teslim', 'sistem'));

alter table public.bildirim_abonelikleri drop constraint bildirim_abonelikleri_rol_check;
alter table public.bildirim_abonelikleri
  add constraint bildirim_abonelikleri_rol_check check (rol in ('ogrenci', 'ogretmen', 'idare', 'sistem'));

-- 2) Sistem ayarları: anahtar başına bir JSON değer. Okunamayan veya olmayan anahtar için kod varsayılanı kullanır.
create table public.sistem_ayarlari (
  anahtar text primary key,
  deger jsonb not null,
  guncelleyen text,
  updated_at timestamptz not null default now()
);
alter table public.sistem_ayarlari enable row level security;
revoke all on public.sistem_ayarlari from anon, authenticated;
grant select, insert, update, delete on public.sistem_ayarlari to service_role;

-- Site şu anda bakımda (BAKIM_MODU ortam değişkeniyle açılmıştı); geçişte açık kalır, sistem panelinden kapatılır.
insert into public.sistem_ayarlari (anahtar, deger, guncelleyen)
values ('bakim', '{"acik": true, "mesaj": ""}', 'Kurulum')
on conflict (anahtar) do nothing;

-- 3) Depolama özeti: fotoğraf sayısı ve toplam boyut (storage şeması PostgREST ile açık olmadığı için fonksiyon).
create or replace function public.sistem_depo_ozeti()
returns table (dosya bigint, bayt bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::bigint, coalesce(sum((metadata ->> 'size')::bigint), 0)::bigint
    from storage.objects
   where bucket_id = 'odev-fotograflari';
$$;
revoke all on function public.sistem_depo_ozeti() from public, anon, authenticated;
grant execute on function public.sistem_depo_ozeti() to service_role;
