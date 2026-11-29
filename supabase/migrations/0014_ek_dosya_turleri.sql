-- Ödev ekleri: öğretmen yönerge olarak PDF de yükleyebilir (en fazla 4 MB). Öğrenci fotoğraflarının
-- 1.5 MB sınırı uygulamada denetlenmeye devam eder.
update storage.buckets
set allowed_mime_types = array['image/jpeg', 'application/pdf'],
    file_size_limit = 4194304
where id = 'odev-fotograflari';
