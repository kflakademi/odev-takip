-- 0005-0008 geri alma. Yalnızca elle ve bilinçli olarak, önceki kod sürümüne dönülürken çalıştırın.
-- DİKKAT: işlem geçmişi ve bildirim abonelikleri kalıcı olarak silinir; çok sayfalı teslimlerde
-- yalnızca ilk sayfa eski `foto_yolu` sütununa geri yazılır (diğer sayfaların dosyaları depoda kalır).

-- 0008
drop table if exists public.bildirim_abonelikleri;

-- 0006 + 0007
alter table public.teslimler add column if not exists foto_yolu text;
update public.teslimler set foto_yolu = foto_yollari[1] where cardinality(foto_yollari) > 0 and foto_yolu is null;
create index if not exists teslimler_temizlik_idx on public.teslimler (karar_at)
  where foto_yolu is not null and durum in ('onaylandi', 'duzeltilmeli');

create or replace function public.ogretmen_sil(p_id uuid)
returns setof text
language plpgsql
set search_path = public
as $$
declare
  yollar text[];
begin
  select coalesce(array_agg(t.foto_yolu) filter (where t.foto_yolu is not null), '{}')
    into yollar
    from teslimler t
    join odevler o on o.id = t.odev_id
   where o.ogretmen_id = p_id;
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

drop index if exists public.teslimler_temizlik_coklu_idx;
alter table public.teslimler drop column if exists foto_yollari;

-- 0005
drop table if exists public.islem_gecmisi;
