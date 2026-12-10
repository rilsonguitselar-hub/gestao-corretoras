-- =====================================================================
-- g0004 — Repasses aos produtores (Etapa 4)
--
-- O que faz: cria os repasses (o que cada produtor tem a receber, por parcela)
-- com regra de acesso por perfil: o produtor vê só os próprios; só o admin grava.
-- Por quê: decisões G3 e G7 (docs/decisoes.md).
--
-- Depende de: g0003 aplicada.
-- Acesso explícito (decisão 126 do Painel): grant só para authenticated.
-- Pode rodar mais de uma vez sem erro.
-- Depois de aplicada no prod, NÃO deve mais ser editada: mudança = arquivo novo.
-- =====================================================================

do $$ begin
  if to_regclass('gestao.parcelas_apolice') is null then
    raise exception 'Falta a migração g0003 do módulo de gestão.';
  end if;
end $$;

create table if not exists gestao.repasses (
  id            uuid primary key default gen_random_uuid(),
  corretora_id  uuid not null default public.corretora_atual() references public.corretoras (id),
  produtor_id   uuid not null,
  negocio_id    uuid not null,
  parcela_id    uuid,
  valor         numeric(12,2) not null,
  pago_em       date,
  observacoes   text,
  criado_em     timestamptz not null default now(),
  unique (corretora_id, id),
  foreign key (corretora_id, produtor_id) references gestao.produtores (corretora_id, id),
  foreign key (corretora_id, negocio_id)  references gestao.negocios (corretora_id, id) on delete cascade,
  foreign key (corretora_id, parcela_id)  references gestao.parcelas_apolice (corretora_id, id)
    on delete set null (parcela_id)
);

alter table gestao.repasses enable row level security;

drop policy if exists repasses_ver on gestao.repasses;
create policy repasses_ver on gestao.repasses for select to authenticated
  using (corretora_id = (select public.corretora_atual())
         and ((select gestao.perfil_atual()) <> 'produtor' or produtor_id = (select gestao.produtor_atual())));
drop policy if exists repasses_gravar on gestao.repasses;
create policy repasses_gravar on gestao.repasses for all to authenticated
  using (corretora_id = (select public.corretora_atual()) and (select gestao.perfil_atual()) = 'admin')
  with check (corretora_id = (select public.corretora_atual()));

revoke all on gestao.repasses from anon, authenticated;
grant select, insert, update, delete on gestao.repasses to authenticated;

drop trigger if exists repasses_historico on gestao.repasses;
create trigger repasses_historico after insert or update or delete on gestao.repasses
  for each row execute function gestao.registrar_historico();
