-- =====================================================================
-- g0002 — Cadastros complementares do módulo de gestão (Etapa 1)
--
-- O que faz: cria as tabelas que COMPLETAM os cadastros do Painel, sem mexer
-- neles: dados do segurado (PF/PJ, endereço...), dados fiscais da seguradora
-- (ISS retido), produtores (quem recebe repasse) e a comissão padrão por
-- seguradora × ramo.
-- Por quê: decisões G2 (um cadastro só, o do Painel), G4 (ligações que nunca
-- barram o Painel) e G10 (regras por perfil e histórico), em docs/decisoes.md.
--
-- Depende de: g0001 aplicada; Painel com a 0024 (clientes e seguradoras têm
--   unique (corretora_id, id) desde a 0001; corretores ganhou a chave na 0024,
--   pedida por este módulo: docs/pedidos-ao-painel.md).
-- Perfis (decisão G3): o produtor só lê o próprio cadastro e os segurados dele;
--   só admin e operador gravam.
-- Ligações com tabelas do Painel: SEMPRE com corretora_id junto e com
--   "on delete cascade" (tabela complementar) ou "on delete set null (coluna)"
--   (registro que precisa sobreviver). Nunca "restrict": apagar ou juntar no
--   Painel não pode falhar por causa do módulo.
-- Acesso explícito (decisão 126 do Painel): grant só para authenticated.
-- Pode rodar mais de uma vez sem erro.
-- Depois de aplicada no prod, NÃO deve mais ser editada: mudança = arquivo novo.
-- =====================================================================

do $$ begin
  if to_regclass('gestao.configuracoes') is null then
    raise exception 'Falta a migração g0001 do módulo de gestão.';
  end if;
  if not exists (select 1 from pg_constraint
                 where conrelid = 'public.corretores'::regclass
                   and conname = 'corretores_corretora_id_id_key') then
    raise exception 'Falta a migração 0024 do Painel (chave corretora_id, id em public.corretores).';
  end if;
end $$;

-- ---------- Produtores (quem vende e recebe repasse) ----------
-- Não é o mesmo que "corretores" do Painel: pode haver produtor que não é
-- corretor responsável (ex.: "Indicação Seguradora"). A ligação é opcional.
create table if not exists gestao.produtores (
  id            uuid primary key default gen_random_uuid(),
  corretora_id  uuid not null default public.corretora_atual() references public.corretoras (id),
  nome          text not null,
  chave         text generated always as (gestao.chave_de(nome)) stored,
  tipo          text not null check (tipo in ('Amigo', 'Vendedor de Loja', 'Indicadora', 'Corretora',
                                              'Produtora', 'Indicação Seguradora')),
  pct_repasse   numeric(7,4) not null default 0 check (pct_repasse between 0 and 1),
  chave_pix     text,
  corretor_id   uuid,   -- opcional: o mesmo profissional em public.corretores
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (corretora_id, id),
  unique (corretora_id, chave),
  foreign key (corretora_id, corretor_id) references public.corretores (corretora_id, id)
    on delete set null (corretor_id)
);

-- ---------- Dados do segurado que o Painel não guarda ----------
create table if not exists gestao.segurados_dados (
  id              uuid primary key default gen_random_uuid(),
  corretora_id    uuid not null default public.corretora_atual() references public.corretoras (id),
  cliente_id      uuid not null,
  tipo_pessoa     text not null check (tipo_pessoa in ('PF', 'PJ')),
  contato         text,          -- nome de contato / responsável (PJ)
  data_nascimento date,          -- PF
  estado_civil    text check (estado_civil in ('Solteiro(a)', 'Casado(a)', 'Separado(a)',
                                               'Divorciado(a)', 'Viúvo(a)', 'Não se aplica')),
  ocupacao        text,
  faixa_renda     text check (faixa_renda in ('R$500 a R$1.000', 'R$1.001 a R$2.000',
                                              'R$2.001 a R$5.000', 'R$5.001 a R$10.000',
                                              'Acima de R$10.000')),
  cep             text,
  logradouro      text,
  numero          text,
  complemento     text,
  bairro          text,
  cidade          text,
  uf              char(2),
  score           smallint check (score between 0 and 5),
  produtor_id     uuid,
  observacoes     text,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  unique (corretora_id, id),
  unique (corretora_id, cliente_id),
  foreign key (corretora_id, cliente_id) references public.clientes (corretora_id, id)
    on delete cascade,
  foreign key (corretora_id, produtor_id) references gestao.produtores (corretora_id, id)
    on delete set null (produtor_id)
);

-- ---------- Dados fiscais da seguradora ----------
create table if not exists gestao.seguradoras_dados (
  id              uuid primary key default gen_random_uuid(),
  corretora_id    uuid not null default public.corretora_atual() references public.corretoras (id),
  seguradora_id   uuid not null,
  cnpj            text,
  pct_iss_retido  numeric(7,4) not null default 0.0200 check (pct_iss_retido between 0 and 1),
  atualizado_em   timestamptz not null default now(),
  unique (corretora_id, id),
  unique (corretora_id, seguradora_id),
  foreign key (corretora_id, seguradora_id) references public.seguradoras (corretora_id, id)
    on delete cascade
);

-- ---------- Comissão padrão por seguradora × ramo ----------
-- O ramo é o NOME da lista de ramos do Painel (padrão do código + tabela ramos),
-- comparado pela chave, como o Painel faz em parcelas.ramo.
create table if not exists gestao.comissoes_padrao (
  id              uuid primary key default gen_random_uuid(),
  corretora_id    uuid not null default public.corretora_atual() references public.corretoras (id),
  seguradora_id   uuid not null,
  ramo            text not null,
  ramo_chave      text generated always as (gestao.chave_de(ramo)) stored,
  pct_comissao    numeric(7,4) not null check (pct_comissao between 0 and 1),
  atualizado_em   timestamptz not null default now(),
  unique (corretora_id, id),
  unique (corretora_id, seguradora_id, ramo_chave),
  foreign key (corretora_id, seguradora_id) references public.seguradoras (corretora_id, id)
    on delete cascade
);

-- ---------- RLS: por corretora e por perfil (decisões G3 e G10) ----------
-- Uma regra por ação (ver, cadastrar, alterar, apagar), sem "for all": uma regra
-- "for all" também vale para ver e abriria a leitura para todos os perfis.
-- Ver: admin e operador veem tudo da corretora; o produtor vê só o próprio
--   cadastro (sem o PIX e o % de repasse dos outros) e os segurados ligados a ele.
--   Dados da seguradora e comissões padrão não são pessoais: todos veem.
-- Gravar: admin e operador.
alter table gestao.produtores        enable row level security;
alter table gestao.segurados_dados   enable row level security;
alter table gestao.seguradoras_dados enable row level security;
alter table gestao.comissoes_padrao  enable row level security;

-- Regras antigas desta migração (uma "for all" por tabela), caso ela já tenha rodado no dev.
drop policy if exists produtores_da_corretora        on gestao.produtores;
drop policy if exists segurados_dados_da_corretora   on gestao.segurados_dados;
drop policy if exists seguradoras_dados_da_corretora on gestao.seguradoras_dados;
drop policy if exists comissoes_padrao_da_corretora  on gestao.comissoes_padrao;

drop policy if exists produtores_ver on gestao.produtores;
create policy produtores_ver on gestao.produtores for select to authenticated
  using (corretora_id = (select public.corretora_atual())
         and ((select gestao.perfil_atual()) <> 'produtor' or id = (select gestao.produtor_atual())));

drop policy if exists segurados_dados_ver on gestao.segurados_dados;
create policy segurados_dados_ver on gestao.segurados_dados for select to authenticated
  using (corretora_id = (select public.corretora_atual())
         and ((select gestao.perfil_atual()) <> 'produtor' or produtor_id = (select gestao.produtor_atual())));

drop policy if exists seguradoras_dados_ver on gestao.seguradoras_dados;
create policy seguradoras_dados_ver on gestao.seguradoras_dados for select to authenticated
  using (corretora_id = (select public.corretora_atual()));

drop policy if exists comissoes_padrao_ver on gestao.comissoes_padrao;
create policy comissoes_padrao_ver on gestao.comissoes_padrao for select to authenticated
  using (corretora_id = (select public.corretora_atual()));

-- Gravar (cadastrar, alterar, apagar): admin e operador, nas quatro tabelas.
do $$
declare
  t text;
begin
  foreach t in array array['produtores', 'segurados_dados', 'seguradoras_dados', 'comissoes_padrao'] loop
    execute format('drop policy if exists %I on gestao.%I', t || '_cadastrar', t);
    execute format($p$create policy %I on gestao.%I for insert to authenticated
      with check (corretora_id = (select public.corretora_atual())
                  and (select gestao.perfil_atual()) in ('admin', 'operador'))$p$, t || '_cadastrar', t);
    execute format('drop policy if exists %I on gestao.%I', t || '_alterar', t);
    execute format($p$create policy %I on gestao.%I for update to authenticated
      using (corretora_id = (select public.corretora_atual())
             and (select gestao.perfil_atual()) in ('admin', 'operador'))
      with check (corretora_id = (select public.corretora_atual()))$p$, t || '_alterar', t);
    execute format('drop policy if exists %I on gestao.%I', t || '_apagar', t);
    execute format($p$create policy %I on gestao.%I for delete to authenticated
      using (corretora_id = (select public.corretora_atual())
             and (select gestao.perfil_atual()) in ('admin', 'operador'))$p$, t || '_apagar', t);
  end loop;
end $$;

revoke all on gestao.produtores, gestao.segurados_dados, gestao.seguradoras_dados,
              gestao.comissoes_padrao from anon, authenticated;
grant select, insert, update, delete on gestao.produtores, gestao.segurados_dados,
              gestao.seguradoras_dados, gestao.comissoes_padrao to authenticated;

-- ---------- Gatilhos (só em tabelas do módulo; nunca em tabelas do Painel) ----------
drop trigger if exists produtores_atualizado on gestao.produtores;
create trigger produtores_atualizado before update on gestao.produtores
  for each row execute function gestao.marcar_atualizado_em();
drop trigger if exists segurados_dados_atualizado on gestao.segurados_dados;
create trigger segurados_dados_atualizado before update on gestao.segurados_dados
  for each row execute function gestao.marcar_atualizado_em();
drop trigger if exists seguradoras_dados_atualizado on gestao.seguradoras_dados;
create trigger seguradoras_dados_atualizado before update on gestao.seguradoras_dados
  for each row execute function gestao.marcar_atualizado_em();
drop trigger if exists comissoes_padrao_atualizado on gestao.comissoes_padrao;
create trigger comissoes_padrao_atualizado before update on gestao.comissoes_padrao
  for each row execute function gestao.marcar_atualizado_em();

drop trigger if exists produtores_historico on gestao.produtores;
create trigger produtores_historico after insert or update or delete on gestao.produtores
  for each row execute function gestao.registrar_historico();
drop trigger if exists segurados_dados_historico on gestao.segurados_dados;
create trigger segurados_dados_historico after insert or update or delete on gestao.segurados_dados
  for each row execute function gestao.registrar_historico();
-- Também nas duas tabelas que o Painel apaga em cascata ao juntar seguradoras
-- (juntar_seguradoras): o que sumiu fica no histórico para refazer (decisão G10).
drop trigger if exists seguradoras_dados_historico on gestao.seguradoras_dados;
create trigger seguradoras_dados_historico after insert or update or delete on gestao.seguradoras_dados
  for each row execute function gestao.registrar_historico();
drop trigger if exists comissoes_padrao_historico on gestao.comissoes_padrao;
create trigger comissoes_padrao_historico after insert or update or delete on gestao.comissoes_padrao
  for each row execute function gestao.registrar_historico();
