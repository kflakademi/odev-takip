-- Sistem paneli için veritabanı kullanımı: toplam boyut ve uygulama tablolarının kayıt sayısı ile kapladığı alan
-- (indeksler dahil). Katalog tabloları PostgREST ile açık olmadığından fonksiyon olarak sunulur; yalnızca sunucu çağırır.
create or replace function public.sistem_veritabani_ozeti()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  tablolar jsonb := '[]'::jsonb;
  t record;
  satir bigint;
begin
  for t in
    select c.oid, c.relname
      from pg_catalog.pg_class c
      join pg_catalog.pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r'
  loop
    execute format('select count(*) from public.%I', t.relname) into satir;
    tablolar := tablolar || jsonb_build_object(
      'ad', t.relname,
      'bayt', pg_catalog.pg_total_relation_size(t.oid),
      'satir', satir
    );
  end loop;
  return jsonb_build_object(
    'toplam', pg_catalog.pg_database_size(pg_catalog.current_database()),
    'tablolar', tablolar
  );
end;
$$;

revoke all on function public.sistem_veritabani_ozeti() from public, anon, authenticated;
grant execute on function public.sistem_veritabani_ozeti() to service_role;
