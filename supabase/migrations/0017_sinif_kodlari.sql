-- Sınıf etkinleştirme kodları: şifresini henüz belirlememiş öğrenci, ilk girişte öğretmenin derste gösterdiği
-- 6 haneli kodu girer. Kod yalnızca o sınıfa ve kısa bir süre geçerlidir; bir sınıfın aynı anda tek geçerli kodu olur
-- (yeni kod oluşturulunca eskisi sonlandırılır). Kod oluşturan öğretmen silinirse kayıt kalır, oluşturan boşalır.
create table public.sinif_kodlari (
  id uuid primary key default gen_random_uuid(),
  sinif_id uuid not null references public.siniflar (id) on delete cascade,
  kod text not null check (kod ~ '^[0-9]{6}$'),
  olusturan_id uuid references public.ogretmenler (id) on delete set null,
  bitis timestamptz not null,
  created_at timestamptz not null default now()
);

create index sinif_kodlari_sinif_idx on public.sinif_kodlari (sinif_id, bitis desc);

alter table public.sinif_kodlari enable row level security;
revoke all on public.sinif_kodlari from anon, authenticated;
grant select, insert, update, delete on public.sinif_kodlari to service_role;
