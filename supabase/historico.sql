-- sisMobilidade: histórico de quem entra com senha, o mesmo no celular e no computador.
-- No Supabase: SQL Editor > New query > cole tudo > Run. Pode rodar de novo sem perder dados.
-- Rode antes o cadastro.sql (o nome vem de public.pessoas).

create table if not exists public.historicos (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  dados jsonb not null,
  atualizado_em timestamptz not null default now()
);

-- Como nas outras tabelas: ninguém lê nem grava direto. Só pelas funções abaixo, cada conta a sua.
alter table public.historicos enable row level security;
revoke all on public.historicos from anon, authenticated;

drop function if exists public.ler_historico();
drop function if exists public.guardar_historico(jsonb);

create function public.ler_historico()
returns json
language sql
stable
security definer set search_path = ''
as $$
  select json_build_object(
    'nome', (select p.nome from public.pessoas p where p.email = lower((select auth.jwt()) ->> 'email')),
    'dados', (select h.dados from public.historicos h where h.usuario_id = (select auth.uid()))
  );
$$;

create function public.guardar_historico(p_dados jsonb)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'acesso negado' using errcode = '42501';
  end if;
  if jsonb_typeof(p_dados) is distinct from 'object' or length(p_dados::text) > 3000000 then
    raise exception 'dados inválidos';
  end if;

  insert into public.historicos (usuario_id, dados)
  values ((select auth.uid()), p_dados)
  on conflict (usuario_id) do update set dados = excluded.dados, atualizado_em = now();
end;
$$;

revoke execute on function public.ler_historico() from public, anon;
grant execute on function public.ler_historico() to authenticated;
revoke execute on function public.guardar_historico(jsonb) from public, anon;
grant execute on function public.guardar_historico(jsonb) to authenticated;
