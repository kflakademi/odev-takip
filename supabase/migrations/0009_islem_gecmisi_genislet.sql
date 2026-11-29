-- İşlem geçmişi öğrencinin kendi işlemlerini (şifre belirleme/değiştirme, ödev gönderme) ve
-- öğretmenin teslim kararlarını da kaydeder: yapan rolüne 'ogrenci', türlere 'teslim' eklenir.
-- Yalnızca izin verilen değerler genişler; mevcut kayıtların hepsi yeni kısıtı zaten sağlar.

alter table public.islem_gecmisi drop constraint islem_gecmisi_yapan_rol_check;
alter table public.islem_gecmisi
  add constraint islem_gecmisi_yapan_rol_check check (yapan_rol in ('ogrenci', 'ogretmen', 'idare'));

alter table public.islem_gecmisi drop constraint islem_gecmisi_tur_check;
alter table public.islem_gecmisi
  add constraint islem_gecmisi_tur_check
  check (tur in ('sifre', 'ogrenci', 'ogretmen', 'sinif', 'atama', 'odev', 'teslim'));
