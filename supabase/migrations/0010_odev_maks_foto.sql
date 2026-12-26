-- Öğretmen her ödev için öğrencinin gönderebileceği en fazla fotoğraf (sayfa) sayısını belirler.
-- Mevcut ödevler şimdiye kadarki sabit sınırla (5) devam eder.
alter table public.odevler
  add column maks_foto smallint not null default 5 check (maks_foto between 1 and 10);
