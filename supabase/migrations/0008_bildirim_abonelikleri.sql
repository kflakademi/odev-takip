-- Web Push abonelikleri: her satır bir cihaz/tarayıcıdır. Aynı cihazda başka hesapla giriş yapılırsa
-- (endpoint aynı) abonelik yeni kullanıcıya geçer. Kullanıcı öğrenci veya personel olabileceği için
-- yabancı anahtar yoktur; silinen kullanıcının aboneliğine bildirim gitmez, gönderimde temizlenir.
create table public.bildirim_abonelikleri (
  id uuid primary key default gen_random_uuid(),
  kullanici_id uuid not null,
  rol text not null check (rol in ('ogrenci', 'ogretmen', 'idare')),
  endpoint text not null unique check (endpoint like 'https://%' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);

create index bildirim_abonelikleri_kullanici_idx on public.bildirim_abonelikleri (kullanici_id);

alter table public.bildirim_abonelikleri enable row level security;
revoke all on public.bildirim_abonelikleri from anon, authenticated;
grant select, insert, update, delete on public.bildirim_abonelikleri to service_role;
