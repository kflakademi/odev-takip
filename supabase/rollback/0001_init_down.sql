-- 0001-0003 geri alma. DİKKAT: tüm ödev, teslim ve öğrenci verisini kalıcı olarak siler.
-- Yalnızca elle ve bilinçli olarak çalıştırın. Bucket içindeki dosyalar önce
-- Supabase panelinden (Storage) boşaltılmalıdır; bucket dolu iken silinemez.

drop table if exists public.giris_denemeleri;
drop view if exists public.odev_teslim_ozet;
drop table if exists public.teslimler;
drop table if exists public.odevler;
drop table if exists public.ders_atamalari;
drop table if exists public.ogrenciler;
drop table if exists public.ogretmenler;
drop table if exists public.dersler;
drop table if exists public.siniflar;

delete from storage.buckets where id = 'odev-fotograflari';
