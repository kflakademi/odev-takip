-- Teslim başına birden fazla fotoğraf (sayfa). Kesintisiz geçiş için iki aşamalıdır:
-- 0006 (yeni kod yayına çıkmadan ÖNCE): yeni sütun eklenir ve mevcut fotoğraflar kopyalanır.
--   Eski `foto_yolu` sütunu, yayındaki eski kod çalışmaya devam edebilsin diye şimdilik kalır.
-- 0007 (yeni kod yayına çıktıktan SONRA): arada eski kodla yüklenenler de kopyalanır, eski sütun kaldırılır.
--
-- Tek bir dizi sütunu seçildi: "onaylı değilse yaz" koşullu güncellemesi ve temizlik işindeki
-- "yollar hâlâ aynıysa temizle" karşılaştırması tek satırda atomik kalır.

alter table public.teslimler add column foto_yollari text[] not null default '{}';

update public.teslimler
   set foto_yollari = array[foto_yolu]
 where foto_yolu is not null and cardinality(foto_yollari) = 0;

-- Temizlik işi: fotoğrafı duran, karar verilmiş teslimler.
create index teslimler_temizlik_coklu_idx on public.teslimler (karar_at)
  where cardinality(foto_yollari) > 0 and durum in ('onaylandi', 'duzeltilmeli');
