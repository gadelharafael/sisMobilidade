-- sisMobilidade: histórico guardado pelo e-mail, o mesmo no celular e no computador.
-- FASE DE TESTE, SEM SENHA: quem souber o e-mail de alguém lê e altera o histórico dessa pessoa.
-- O app só envia o que a pessoa aceitou guardar, e os percursos no mapa não vêm para cá.
-- No Supabase: SQL Editor > New query > cole tudo > Run. Pode rodar de novo sem perder dados.

create table if not exists public.historicos_por_email (
  email text primary key,
  dados jsonb not null,
  atualizado_em timestamptz not null default now()
);

-- Ninguém lista a tabela pela internet: só dá para pedir um e-mail de cada vez, pelas funções abaixo.
alter table public.historicos_por_email enable row level security;
revoke all on public.historicos_por_email from anon, authenticated;

drop function if exists public.ler_historico_email(text);
drop function if exists public.guardar_historico_email(text, jsonb);

create function public.ler_historico_email(p_email text)
returns json
language sql
stable
security definer set search_path = ''
as $$
  select json_build_object(
    'dados', (select h.dados from public.historicos_por_email h where h.email = lower(btrim(p_email)))
  );
$$;

create function public.guardar_historico_email(p_email text, p_dados jsonb)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_email text := lower(btrim(p_email));
begin
  if v_email is null or length(v_email) > 120 or v_email !~ '^[^@\s=+-][^@\s]*@[^@\s]+\.[^@\s]+$' then
    raise exception 'e-mail inválido';
  end if;
  if jsonb_typeof(p_dados) is distinct from 'object' or length(p_dados::text) > 1000000 then
    raise exception 'dados inválidos';
  end if;

  insert into public.historicos_por_email (email, dados)
  values (v_email, p_dados)
  on conflict (email) do update set dados = excluded.dados, atualizado_em = now();
end;
$$;

revoke execute on function public.ler_historico_email(text) from public;
grant execute on function public.ler_historico_email(text) to anon, authenticated;
revoke execute on function public.guardar_historico_email(text, jsonb) from public;
grant execute on function public.guardar_historico_email(text, jsonb) to anon, authenticated;

-- Para apagar o que alguém guardou:
-- delete from public.historicos_por_email where email = 'pessoa@exemplo.com';
