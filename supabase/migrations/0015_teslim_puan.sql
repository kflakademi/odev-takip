-- İsteğe bağlı puan (0-100): öğretmen onaylarken verebilir. Düzeltme istenince, karar geri alınınca veya
-- öğrenci yeniden gönderince boşalır.
alter table public.teslimler
  add column puan smallint check (puan between 0 and 100);
