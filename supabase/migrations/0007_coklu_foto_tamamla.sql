-- 0006'nın ikinci aşaması: yeni kod yayına çıktıktan SONRA uygulanır.
-- DURUM: henüz uygulanmadı. İsteğe bağlı temizliktir; kod `foto_yolu` sütununu kullanmaz ve öğretmen silerken
-- fotoğraf yollarını `foto_yollari` sütunundan kendisi toplar. Yeni kod 2026-11-27 15:37:41 UTC'de yayına çıktı.
--
-- Geçiş sırasında eski kodla yeniden yüklenen teslimlerde yeni fotoğraf yalnızca `foto_yolu`na yazılmış olur;
-- bunlar diziye alınır. Yeni kodla yüklenenlerde ise `foto_yolu` silinmiş ESKİ yolu tutar ve dokunulmamalıdır.
-- İkisini ayırmak için yalnızca yeni kodun yayına çıktığı andan (:gecis_zamani) önce gönderilmiş teslimler eşitlenir.
-- Uygulamadan önce :gecis_zamani yerine yayın zamanını (ör. '2026-11-27 16:00:00+00') yazın.

update public.teslimler
   set foto_yollari = array[foto_yolu]
 where foto_yolu is not null
   and not (foto_yolu = any (foto_yollari))
   and created_at < :gecis_zamani;

drop index if exists public.teslimler_temizlik_idx;
alter table public.teslimler drop column foto_yolu;

-- ogretmen_sil artık tüm sayfaların yollarını döndürür.
create or replace function public.ogretmen_sil(p_id uuid)
returns setof text
language plpgsql
set search_path = public
as $$
declare
  yollar text[];
begin
  select coalesce(array_agg(y), '{}')
    into yollar
    from teslimler t
    join odevler o on o.id = t.odev_id
    cross join lateral unnest(t.foto_yollari) as y
   where o.ogretmen_id = p_id;

  -- Teslimler ödev silinince (on delete cascade) silinir; atamalar öğretmenle birlikte silinir.
  delete from odevler where ogretmen_id = p_id;
  delete from ogretmenler where id = p_id and rol = 'ogretmen';
  if not found then
    raise exception 'ogretmen_bulunamadi';
  end if;

  return query select unnest(yollar);
end;
$$;

revoke all on function public.ogretmen_sil(uuid) from public, anon, authenticated;
grant execute on function public.ogretmen_sil(uuid) to service_role;
