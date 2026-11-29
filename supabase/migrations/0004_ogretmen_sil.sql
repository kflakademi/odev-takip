-- Öğretmeni ödevleri ve o ödevlerin teslimleriyle birlikte tek işlemde siler.
-- Silinen teslimlerin fotoğraf yollarını döndürür; dosyalar sunucu kodu tarafından depodan kaldırılır.
-- Öğretmen bulunamazsa (veya idare hesabıysa) hata verir ve hiçbir şey silinmez.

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
