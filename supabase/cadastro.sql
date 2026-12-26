-- sisMobilidade: cadastro de quem testa o app e contagem de acessos.
-- No Supabase: SQL Editor > New query > cole tudo > Run. Pode rodar de novo sem perder dados.

create table if not exists public.pessoas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  email text not null unique,
  criado_em timestamptz not null default now(),
  ultimo_acesso timestamptz not null default now(),
  acessos integer not null default 1
);

create table if not exists public.acessos (
  id bigint generated always as identity primary key,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  quando timestamptz not null default now()
);

create index if not exists acessos_pessoa on public.acessos (pessoa_id);

-- Proteção: com RLS ligado e sem nenhuma política, ninguém lê nem grava as tabelas pela internet.
alter table public.pessoas enable row level security;
alter table public.acessos enable row level security;
revoke all on public.pessoas, public.acessos from anon, authenticated;

-- Para o app saem só números: quantas pessoas e quantos acessos.
create or replace function public.contadores()
returns json
language sql
stable
security definer set search_path = ''
as $$
  select json_build_object(
    'pessoas', (select count(*) from public.pessoas),
    'acessos', (select count(*) from public.acessos)
  );
$$;

-- Única porta de entrada: cadastra (ou reconhece pelo e-mail) e conta um acesso.
create or replace function public.registrar_acesso(p_nome text, p_email text)
returns json
language plpgsql
security definer set search_path = ''
as $$
declare
  -- Sem = + - @ no começo: numa exportação para o Excel virariam fórmula.
  v_nome text := left(btrim(regexp_replace(regexp_replace(p_nome, '\s+', ' ', 'g'), '^[=+@ -]+', '')), 60);
  v_email text := lower(btrim(p_email));
  v_id uuid;
begin
  if v_nome is null or length(v_nome) < 2 or v_email is null or length(v_email) > 120
     or v_email !~ '^[^@\s=+-][^@\s]*@[^@\s]+\.[^@\s]+$' then
    raise exception 'dados inválidos';
  end if;

  insert into public.pessoas as p (nome, email)
  values (v_nome, v_email)
  on conflict (email) do update set ultimo_acesso = now(), acessos = p.acessos + 1
  returning p.id into v_id;

  insert into public.acessos (pessoa_id) values (v_id);
  return public.contadores();
end;
$$;

revoke execute on function public.contadores() from public;
revoke execute on function public.registrar_acesso(text, text) from public;
grant execute on function public.contadores() to anon;
grant execute on function public.registrar_acesso(text, text) to anon;

-- Só para você, no Table Editor: acessos e pessoas por dia (horário de Brasília).
create or replace view public.estatisticas_por_dia with (security_invoker = true) as
  select (quando at time zone 'America/Sao_Paulo')::date as dia,
         count(*) as acessos,
         count(distinct pessoa_id) as pessoas
  from public.acessos
  group by 1
  order by 1 desc;
revoke all on public.estatisticas_por_dia from anon, authenticated;

-- Se alguém pedir para ser apagado (os acessos saem junto):
-- delete from public.pessoas where email = 'pessoa@exemplo.com';
