-- Sunucu kodu service role ile erişir. Bu projede public şemasına varsayılan yetki verilmediği için
-- service_role'a tablo yetkileri açıkça verilir. anon ve authenticated kapalı kalır.

grant usage on schema public to service_role;

grant select, insert, update, delete on
  public.siniflar, public.dersler, public.ogretmenler, public.ogrenciler,
  public.ders_atamalari, public.odevler, public.teslimler
  to service_role;

grant select on public.odev_teslim_ozet to service_role;
