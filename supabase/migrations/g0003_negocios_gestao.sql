-- =====================================================================
-- g0003 — Negócios, apólices, parcelas e documentos do módulo (Etapas 2 e 3)
--
-- O que faz: cria os negócios (cotação e apólice na mesma tabela), os itens
-- segurados, as parcelas da apólice (com comissão prevista e recebida), os
-- documentos, o espaço de arquivos "documentos-apolices" e a visão de
-- vencimentos usada no painel de renovações.
-- Por quê: decisões G2, G4, G6, G7 e G10 (docs/decisoes.md).
--
-- Depende de: g0002 aplicada (e, por ela, o Painel com a 0024).
-- NÃO grava em public.parcelas (decisão G6): as parcelas daqui são do módulo.
-- A apólice usa a mesma identidade do Painel (seguradora + apólice + endosso,
--   endosso '' quando não há) para uma ligação futura com a fila de cobrança.
-- Acesso explícito (decisão 126 do Painel): grant só para authenticated.
-- Pode rodar mais de uma vez sem erro.
-- Depois de aplicada no prod, NÃO deve mais ser editada: mudança = arquivo novo.
-- =====================================================================

do $$ begin
  if to_regclass('gestao.produtores') is null then
    raise exception 'Falta a migração g0002 do módulo de gestão.';
  end if;
end $$;

-- ---------- Negócios / apólices ----------
create table if not exists gestao.negocios (
  id                      uuid primary key default gen_random_uuid(),
  corretora_id            uuid not null default public.corretora_atual() references public.corretoras (id),
  cliente_id              uuid,          -- public.clientes; nulo só se o Painel apagar o cliente
  produtor_id             uuid,
  seguradora_id           uuid,          -- public.seguradoras; nulo só se o Painel apagar/juntar
  ramo                    text not null, -- nome da lista de ramos do Painel
  ramo_chave              text generated always as (gestao.chave_de(ramo)) stored,
  tipo                    text not null default 'seguro_novo' check (tipo in
                            ('seguro_novo', 'renovacao', 'renovacao_outra_corretora', 'recuperacao', 'endosso')),
  estagio                 text not null default 'cotacao' check (estagio in
                            ('prospeccao', 'cotacao', 'contratado', 'desistencia')),
  situacao                text check (situacao in ('vigente', 'vencida', 'renovada', 'cancelada')),
  status_renovacao        text check (status_renovacao in ('a_fazer', 'cotando', 'renovada', 'perdida')),
  renovacao_automatica    boolean not null default false,
  renovacao_de_id         uuid,          -- apólice anterior (gestao.negocios)
  numero_proposta         text,
  apolice                 text,
  endosso                 text not null default '',   -- igual ao Painel: '' quando não há
  data_inicio_negociacao  date,
  data_contratacao        date,
  inicio_vigencia         date,
  fim_vigencia            date,          -- vencimento
  forma_pagamento         text check (forma_pagamento in ('cartao_credito', 'debito_conta', 'boleto')),
  qtd_parcelas            smallint check (qtd_parcelas between 1 and 24),
  premio_bruto            numeric(12,2),
  iof                     numeric(12,2),
  premio_liquido          numeric(12,2),
  -- percentuais congelados na contratação (decisão G7)
  pct_comissao            numeric(7,4) check (pct_comissao between 0 and 1),
  pct_iss_retido          numeric(7,4) check (pct_iss_retido between 0 and 1),
  aliquota_corretora      numeric(7,4) check (aliquota_corretora between 0 and 1),
  modo_iss                text check (modo_iss in ('somar', 'abater_do_imposto')),
  pct_produtor            numeric(7,4) check (pct_produtor between 0 and 1),
  -- valores calculados pelo motor (src/regras/comissao.js) e gravados
  comissao_bruta          numeric(12,2),
  iss_retido              numeric(12,2),
  comissao_liquida        numeric(12,2),
  imposto_corretora       numeric(12,2),
  comissao_apos_impostos  numeric(12,2),
  total_impostos          numeric(12,2),
  comissao_produtor       numeric(12,2),
  comissao_corretora      numeric(12,2),
  observacoes             text,
  criado_por              uuid default auth.uid(),
  criado_em               timestamptz not null default now(),
  atualizado_em           timestamptz not null default now(),
  unique (corretora_id, id),
  check (fim_vigencia is null or inicio_vigencia is null or fim_vigencia > inicio_vigencia),
  check (estagio <> 'contratado' or (situacao is not null and inicio_vigencia is not null
                                     and fim_vigencia is not null)),
  foreign key (corretora_id, cliente_id) references public.clientes (corretora_id, id)
    on delete set null (cliente_id),
  foreign key (corretora_id, seguradora_id) references public.seguradoras (corretora_id, id)
    on delete set null (seguradora_id),
  foreign key (corretora_id, produtor_id) references gestao.produtores (corretora_id, id)
    on delete set null (produtor_id),
  foreign key (corretora_id, renovacao_de_id) references gestao.negocios (corretora_id, id)
    on delete set null (renovacao_de_id)
);
-- Mesma identidade de apólice do Painel (sem duplicar a mesma apólice/endosso).
create unique index if not exists negocios_apolice_unica on gestao.negocios
  (corretora_id, seguradora_id, apolice, endosso)
  where apolice is not null and seguradora_id is not null;
create index if not exists negocios_vencimento_idx on gestao.negocios (corretora_id, fim_vigencia)
  where situacao = 'vigente';
create index if not exists negocios_cliente_idx on gestao.negocios (corretora_id, cliente_id);

-- ---------- Itens segurados (o bem ou a pessoa) ----------
create table if not exists gestao.itens_segurados (
  id            uuid primary key default gen_random_uuid(),
  corretora_id  uuid not null default public.corretora_atual() references public.corretoras (id),
  negocio_id    uuid not null,
  tipo          text not null,   -- veiculo, imovel, pessoa, equipamento...
  descricao     text,
  dados         jsonb not null default '{}'::jsonb,  -- ex.: {"placa":"ABC1D23","chassi":"..."}
  unique (corretora_id, id),
  foreign key (corretora_id, negocio_id) references gestao.negocios (corretora_id, id) on delete cascade
);

-- ---------- Parcelas da apólice (comissão prevista × recebida) ----------
-- Não confundir com public.parcelas (fila de cobrança do Painel).
create table if not exists gestao.parcelas_apolice (
  id                 uuid primary key default gen_random_uuid(),
  corretora_id       uuid not null default public.corretora_atual() references public.corretoras (id),
  negocio_id         uuid not null,
  numero             smallint not null check (numero >= 1),
  vencimento         date,
  valor              numeric(12,2) not null,
  comissao_prevista  numeric(12,2) not null default 0,
  comissao_recebida  numeric(12,2),
  data_recebimento   date,
  atualizado_em      timestamptz not null default now(),
  unique (corretora_id, id),
  unique (corretora_id, negocio_id, numero),
  foreign key (corretora_id, negocio_id) references gestao.negocios (corretora_id, id) on delete cascade
);

-- ---------- Documentos (arquivos no espaço "documentos-apolices") ----------
create table if not exists gestao.documentos (
  id               uuid primary key default gen_random_uuid(),
  corretora_id     uuid not null default public.corretora_atual() references public.corretoras (id),
  negocio_id       uuid,
  cliente_id       uuid,
  tipo             text not null default 'apolice' check (tipo in
                     ('apolice', 'proposta', 'boleto', 'ficha_cadastral', 'outro')),
  nome_arquivo     text not null,
  caminho          text not null,  -- <corretora_id>/<negocio_id ou cliente_id>/<arquivo>
  enviado_por      uuid default auth.uid(),
  enviado_em       timestamptz not null default now(),
  unique (corretora_id, id),
  foreign key (corretora_id, negocio_id) references gestao.negocios (corretora_id, id) on delete cascade,
  foreign key (corretora_id, cliente_id) references public.clientes (corretora_id, id)
    on delete set null (cliente_id)
);

-- ---------- RLS ----------
-- Leitura: produtor (perfil_gestao = 'produtor') vê só os próprios negócios.
-- Gravação: admin e operador. Sem perfil no app_metadata = admin (decisão G3).
alter table gestao.negocios         enable row level security;
alter table gestao.itens_segurados  enable row level security;
alter table gestao.parcelas_apolice enable row level security;
alter table gestao.documentos       enable row level security;

drop policy if exists negocios_ver on gestao.negocios;
create policy negocios_ver on gestao.negocios for select to authenticated
  using (corretora_id = (select public.corretora_atual())
         and ((select gestao.perfil_atual()) <> 'produtor' or produtor_id = (select gestao.produtor_atual())));
drop policy if exists negocios_cadastrar on gestao.negocios;
create policy negocios_cadastrar on gestao.negocios for insert to authenticated
  with check (corretora_id = (select public.corretora_atual())
              and (select gestao.perfil_atual()) in ('admin', 'operador'));
drop policy if exists negocios_alterar on gestao.negocios;
create policy negocios_alterar on gestao.negocios for update to authenticated
  using (corretora_id = (select public.corretora_atual())
         and (select gestao.perfil_atual()) in ('admin', 'operador'))
  with check (corretora_id = (select public.corretora_atual()));
drop policy if exists negocios_apagar on gestao.negocios;
create policy negocios_apagar on gestao.negocios for delete to authenticated
  using (corretora_id = (select public.corretora_atual())
         and (select gestao.perfil_atual()) in ('admin', 'operador'));

-- Filhas: veem o que o negócio deixa ver; gravam admin e operador.
drop policy if exists itens_ver on gestao.itens_segurados;
create policy itens_ver on gestao.itens_segurados for select to authenticated
  using (corretora_id = (select public.corretora_atual())
         and exists (select 1 from gestao.negocios n where n.corretora_id = itens_segurados.corretora_id
                                                         and n.id = itens_segurados.negocio_id));
drop policy if exists itens_gravar on gestao.itens_segurados;
create policy itens_gravar on gestao.itens_segurados for all to authenticated
  using (corretora_id = (select public.corretora_atual())
         and (select gestao.perfil_atual()) in ('admin', 'operador'))
  with check (corretora_id = (select public.corretora_atual()));

drop policy if exists parcelas_ver on gestao.parcelas_apolice;
create policy parcelas_ver on gestao.parcelas_apolice for select to authenticated
  using (corretora_id = (select public.corretora_atual())
         and exists (select 1 from gestao.negocios n where n.corretora_id = parcelas_apolice.corretora_id
                                                         and n.id = parcelas_apolice.negocio_id));
drop policy if exists parcelas_gravar on gestao.parcelas_apolice;
create policy parcelas_gravar on gestao.parcelas_apolice for all to authenticated
  using (corretora_id = (select public.corretora_atual())
         and (select gestao.perfil_atual()) in ('admin', 'operador'))
  with check (corretora_id = (select public.corretora_atual()));

-- Documento de um negócio: quem vê o negócio vê o documento. Documento só do
-- segurado (ficha cadastral, sem negócio): o produtor vê só dos segurados dele
-- (o RLS de segurados_dados já filtra); admin e operador veem todos (decisão G10).
drop policy if exists documentos_ver on gestao.documentos;
create policy documentos_ver on gestao.documentos for select to authenticated
  using (corretora_id = (select public.corretora_atual())
         and (
           (negocio_id is not null
            and exists (select 1 from gestao.negocios n where n.corretora_id = documentos.corretora_id
                                                         and n.id = documentos.negocio_id))
           or (negocio_id is null
               and ((select gestao.perfil_atual()) <> 'produtor'
                    or exists (select 1 from gestao.segurados_dados sd
                               where sd.corretora_id = documentos.corretora_id
                                 and sd.cliente_id = documentos.cliente_id)))
         ));

-- O produtor também vê os dados dos segurados dos negócios dele, mesmo que o
-- segurado esteja ligado a outro produtor (substitui a regra da g0002).
drop policy if exists segurados_dados_ver on gestao.segurados_dados;
create policy segurados_dados_ver on gestao.segurados_dados for select to authenticated
  using (corretora_id = (select public.corretora_atual())
         and ((select gestao.perfil_atual()) <> 'produtor'
              or produtor_id = (select gestao.produtor_atual())
              or exists (select 1 from gestao.negocios n where n.corretora_id = segurados_dados.corretora_id
                                                           and n.cliente_id = segurados_dados.cliente_id)));
drop policy if exists documentos_gravar on gestao.documentos;
create policy documentos_gravar on gestao.documentos for all to authenticated
  using (corretora_id = (select public.corretora_atual())
         and (select gestao.perfil_atual()) in ('admin', 'operador'))
  with check (corretora_id = (select public.corretora_atual()));

revoke all on gestao.negocios, gestao.itens_segurados, gestao.parcelas_apolice, gestao.documentos
  from anon, authenticated;
grant select, insert, update, delete on gestao.negocios, gestao.itens_segurados,
  gestao.parcelas_apolice, gestao.documentos to authenticated;

-- ---------- Gatilhos ----------
drop trigger if exists negocios_atualizado on gestao.negocios;
create trigger negocios_atualizado before update on gestao.negocios
  for each row execute function gestao.marcar_atualizado_em();
drop trigger if exists parcelas_apolice_atualizado on gestao.parcelas_apolice;
create trigger parcelas_apolice_atualizado before update on gestao.parcelas_apolice
  for each row execute function gestao.marcar_atualizado_em();

drop trigger if exists negocios_historico on gestao.negocios;
create trigger negocios_historico after insert or update or delete on gestao.negocios
  for each row execute function gestao.registrar_historico();
drop trigger if exists parcelas_apolice_historico on gestao.parcelas_apolice;
create trigger parcelas_apolice_historico after insert or update or delete on gestao.parcelas_apolice
  for each row execute function gestao.registrar_historico();
drop trigger if exists itens_segurados_historico on gestao.itens_segurados;
create trigger itens_segurados_historico after insert or update or delete on gestao.itens_segurados
  for each row execute function gestao.registrar_historico();
drop trigger if exists documentos_historico on gestao.documentos;
create trigger documentos_historico after insert or update or delete on gestao.documentos
  for each row execute function gestao.registrar_historico();

-- ---------- Espaço de arquivos (mesmo padrão do "comprovantes" do Painel) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documentos-apolices', 'documentos-apolices', false, 10485760,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- O produtor só abre o arquivo de um documento que ele pode ver em
-- gestao.documentos (o RLS de documentos filtra); admin e operador, todos da corretora.
drop policy if exists documentos_apolices_ver on storage.objects;
create policy documentos_apolices_ver on storage.objects for select to authenticated
  using (bucket_id = 'documentos-apolices'
         and (storage.foldername(name))[1] = (select public.corretora_atual())::text
         and ((select gestao.perfil_atual()) <> 'produtor'
              or exists (select 1 from gestao.documentos d where d.caminho = objects.name)));
drop policy if exists documentos_apolices_enviar on storage.objects;
create policy documentos_apolices_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'documentos-apolices'
              and (storage.foldername(name))[1] = (select public.corretora_atual())::text
              and (select gestao.perfil_atual()) in ('admin', 'operador'));
drop policy if exists documentos_apolices_apagar on storage.objects;
create policy documentos_apolices_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'documentos-apolices'
         and (storage.foldername(name))[1] = (select public.corretora_atual())::text
         and (select gestao.perfil_atual()) in ('admin', 'operador'));

-- ---------- Visão do painel de vencimentos ----------
-- Colunas do Painel usadas (conferidas com as migrações 0001 a 0024):
-- public.clientes (nome, telefone, email) e public.seguradoras (nome).
create or replace view gestao.vencimentos with (security_invoker = true) as
select n.id, n.corretora_id, n.apolice, n.endosso, n.ramo, n.fim_vigencia,
       (n.fim_vigencia - current_date) as dias_para_vencer,
       coalesce(n.status_renovacao, 'a_fazer') as status_renovacao,
       n.cliente_id, c.nome as segurado, c.telefone, c.email,
       n.seguradora_id, s.nome as seguradora,
       n.produtor_id, p.nome as produtor,
       n.premio_bruto
from gestao.negocios n
left join public.clientes    c on c.corretora_id = n.corretora_id and c.id = n.cliente_id
left join public.seguradoras s on s.corretora_id = n.corretora_id and s.id = n.seguradora_id
left join gestao.produtores  p on p.corretora_id = n.corretora_id and p.id = n.produtor_id
where n.situacao = 'vigente'
  and n.fim_vigencia <= current_date + 90;

revoke all on gestao.vencimentos from anon, authenticated;
grant select on gestao.vencimentos to authenticated;
