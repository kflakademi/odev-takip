-- Geç teslim: öğretmen ödevi verirken açarsa son tarihten sonra da teslim alınır; o teslimler "geç" işaretlenir.
alter table public.odevler add column gec_teslim boolean not null default false;
alter table public.teslimler add column gec boolean not null default false;
