-- Öğrenci ilk şifresi: kendi şifresi olmayan (sifre_hash boş) öğrenci, okul numarası ve TC kimlik numarasının
-- son 4 hanesiyle ("999.1111") girer, sonra kendi şifresini belirler. TC hanelerinin kendisi saklanmaz; yalnızca
-- "okulno.tcson4" metninin bcrypt hash'i tutulur. Şifre sıfırlanınca sifre_hash boşalır ve öğrenci yine bu ilk
-- şifreyle girer.
alter table public.ogrenciler add column ilk_sifre_hash text;
