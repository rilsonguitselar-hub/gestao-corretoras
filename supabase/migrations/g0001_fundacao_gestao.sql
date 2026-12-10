-- =====================================================================
-- g0001 — Fundação do módulo de gestão de apólices
--
-- O que faz: cria o esquema "gestao", as funções de perfil, a função de
-- "chave" (mesma regra do Painel), as configurações fiscais da corretora e
-- o histórico de alterações do módulo.
-- Por quê: decisões G1, G2, G3 e G5 (docs/decisoes.md deste repositório).
--
-- Depende de: Painel com a migração 0023 aplicada (public.corretoras,
--   public.corretora_atual(), public.corretores).
-- Acesso explícito (decisão 126 do Painel): grant só para authenticated,
--   nada para anon. NÃO altera nenhum objeto do esquema public.
-- Antes de aplicar: incluir "gestao" em Project Settings > API > Exposed schemas.
-- Pode rodar mais de uma vez sem erro.
-- Depois de aplicada no prod, NÃO deve mais ser editada: mudança = arquivo novo.
-- =====================================================================

do $$ begin
  if to_regprocedure('public.corretora_atual()') is null then
    raise exception 'Falta a função public.corretora_atual() do Painel.';
  end if;
  if to_regclass('public.corretores') is null then
    raise exception 'Falta a migração 0023 do Painel (public.corretores).';
  end if;
end $$;

-- ---------- Esquema ----------
create schema if not exists gestao;
revoke all on schema gestao from public, anon;
grant usage on schema gestao to authenticated, service_role;

-- ---------- Perfil do usuário no módulo (decisão G3) ----------
-- Lido de app_metadata.perfil_gestao. Sem a chave = 'admin' (acesso total),
-- para que os usuários de hoje continuem como estão no Painel.
create or replace function gestao.perfil_atual() returns text
language sql stable set search_path = '' as $$
  select coalesce(nullif(auth.jwt() -> 'app_metadata' ->> 'perfil_gestao', ''), 'admin')
$$;

-- Produtor ligado ao usuário (só usado quando perfil_gestao = 'produtor').
create or replace function gestao.produtor_atual() returns uuid
language sql stable set search_path = '' as $$
  select nullif(auth.jwt() -> 'app_metadata' ->> 'produtor_gestao_id', '')::uuid
$$;

-- ---------- Chave de comparação (mesma regra do Painel) ----------
-- Sem acento, minúsculas, só a-z, 0-9 e &, espaços únicos.
create or replace function gestao.chave_de(texto text) returns text
language sql immutable set search_path = '' as $$
  select trim(regexp_replace(lower(translate(coalesce(texto, ''),
    'ÁÀÂÃÄáàâãäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ',
    'AAAAAaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn')), '[^a-z0-9&]+', ' ', 'g'))
$$;

revoke all on function gestao.perfil_atual()   from public, anon;
revoke all on function gestao.produtor_atual() from public, anon;
revoke all on function gestao.chave_de(text)   from public, anon;
grant execute on function gestao.perfil_atual()   to authenticated, service_role;
grant execute on function gestao.produtor_atual() to authenticated, service_role;
grant execute on function gestao.chave_de(text)   to authenticated, service_role;

-- ---------- Configurações fiscais da corretora (decisão G5) ----------
create table if not exists gestao.configuracoes (
  corretora_id      uuid primary key default public.corretora_atual()
                    references public.corretoras (id),
  aliquota_imposto  numeric(7,4) not null default 0.0600 check (aliquota_imposto between 0 and 1),
  modo_iss          text not null default 'somar' check (modo_iss in ('somar', 'abater_do_imposto')),
  atualizado_em     timestamptz not null default now()
);

alter table gestao.configuracoes enable row level security;
drop policy if exists configuracoes_ver on gestao.configuracoes;
create policy configuracoes_ver on gestao.configuracoes for select to authenticated
  using (corretora_id = (select public.corretora_atual()));
drop policy if exists configuracoes_gravar on gestao.configuracoes;
create policy configuracoes_gravar on gestao.configuracoes for insert to authenticated
  with check (corretora_id = (select public.corretora_atual()) and (select gestao.perfil_atual()) = 'admin');
drop policy if exists configuracoes_alterar on gestao.configuracoes;
create policy configuracoes_alterar on gestao.configuracoes for update to authenticated
  using (corretora_id = (select public.corretora_atual()) and (select gestao.perfil_atual()) = 'admin')
  with check (corretora_id = (select public.corretora_atual()));

revoke all on gestao.configuracoes from anon, authenticated;
grant select, insert, update on gestao.configuracoes to authenticated;

-- ---------- Histórico de alterações do módulo ----------
create table if not exists gestao.historico (
  id            bigint generated always as identity primary key,
  corretora_id  uuid not null references public.corretoras (id),
  usuario_id    uuid,
  tabela        text not null,
  registro_id   uuid not null,
  acao          text not null check (acao in ('insert', 'update', 'delete')),
  antes         jsonb,
  depois        jsonb,
  em            timestamptz not null default now()
);
create index if not exists historico_registro_idx on gestao.historico (corretora_id, tabela, registro_id);

alter table gestao.historico enable row level security;
drop policy if exists historico_ver on gestao.historico;
create policy historico_ver on gestao.historico for select to authenticated
  using (corretora_id = (select public.corretora_atual()) and (select gestao.perfil_atual()) = 'admin');

revoke all on gestao.historico from anon, authenticated;
grant select on gestao.historico to authenticated;
-- Ninguém grava direto: só o gatilho abaixo (security definer).

-- Um apagamento no Painel pode apagar em cascata uma tabela do módulo e disparar
-- este gatilho. Por isso uma falha aqui NUNCA barra a gravação: vira só um aviso.
create or replace function gestao.registrar_historico() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  begin
    insert into gestao.historico (corretora_id, usuario_id, tabela, registro_id, acao, antes, depois)
    values (
      case when tg_op = 'DELETE' then old.corretora_id else new.corretora_id end,
      auth.uid(),
      tg_table_name,
      case when tg_op = 'DELETE' then old.id else new.id end,
      lower(tg_op),
      case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
      case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
    );
  exception when others then
    raise warning 'gestao.registrar_historico falhou em %: %', tg_table_name, sqlerrm;
  end;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

create or replace function gestao.marcar_atualizado_em() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

revoke all on function gestao.registrar_historico()  from public, anon, authenticated;
revoke all on function gestao.marcar_atualizado_em() from public, anon, authenticated;

drop trigger if exists configuracoes_atualizado on gestao.configuracoes;
create trigger configuracoes_atualizado before update on gestao.configuracoes
  for each row execute function gestao.marcar_atualizado_em();
