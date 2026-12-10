-- =====================================================================
-- Conferência do banco — módulo de gestão de apólices
-- Rode no SQL Editor, primeiro no dev e depois no prod, depois de aplicar
-- g0001 a g0004. Rode também a conferir-banco.sql do PAINEL (consultas 1 a 3):
-- ela tem de continuar mostrando tudo true e as 16 tabelas do public iguais.
-- Toda migração nova do módulo entra na consulta 1 (coluna gNNNN) e neste
-- cabeçalho.
-- =====================================================================

-- Consulta 1 — migrações aplicadas (tudo deve ser true)
-- painel_m0024: a migração 0024 do Painel, que a g0002 exige.
select
  exists (select 1 from pg_constraint where conname = 'corretores_corretora_id_id_key') as painel_m0024,
  to_regclass('gestao.configuracoes')    is not null as g0001,
  to_regclass('gestao.comissoes_padrao') is not null as g0002,
  to_regclass('gestao.vencimentos')      is not null as g0003,
  to_regclass('gestao.repasses')         is not null as g0004;

-- Consulta 2 — tabelas e visões do esquema gestao: RLS, regras e acessos
-- Esperado: rls = true nas tabelas; regras >= 1; anon vazio;
-- authenticated só com o que cada migração deu.
select c.relname as tabela,
       c.relkind as tipo,                      -- r = tabela, v = visão
       c.relrowsecurity as rls,
       (select count(*) from pg_policies p where p.schemaname = 'gestao' and p.tablename = c.relname) as regras,
       (select string_agg(privilege_type, ', ' order by privilege_type)
          from information_schema.role_table_grants g
         where g.table_schema = 'gestao' and g.table_name = c.relname and g.grantee = 'anon') as anon,
       (select string_agg(privilege_type, ', ' order by privilege_type)
          from information_schema.role_table_grants g
         where g.table_schema = 'gestao' and g.table_name = c.relname and g.grantee = 'authenticated') as authenticated
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'gestao' and c.relkind in ('r', 'v')
order by c.relname;

-- Consulta 3 — esquema e funções sem acesso para anon (tudo deve ser false)
select 'esquema gestao' as objeto, has_schema_privilege('anon', 'gestao', 'usage') as anon_tem_acesso
union all
select 'função ' || p.proname, has_function_privilege('anon', p.oid, 'execute')
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'gestao'
order by 1;

-- Consulta 4 — espaço de arquivos do módulo
select id, public, file_size_limit, allowed_mime_types
from storage.buckets where id = 'documentos-apolices';
select policyname, cmd from pg_policies
where schemaname = 'storage' and tablename = 'objects' and policyname like 'documentos_apolices_%'
order by policyname;

-- Consulta 5 — negócios que perderam a ligação com o Painel
-- (cliente apagado ou seguradora apagada/juntada no Painel). Corrija pela tela
-- do módulo, escolhendo de novo o segurado ou a seguradora.
select n.corretora_id, n.id, n.apolice, n.endosso, n.estagio,
       n.cliente_id is null as sem_cliente,
       n.seguradora_id is null as sem_seguradora
from gestao.negocios n
where n.estagio = 'contratado' and (n.cliente_id is null or n.seguradora_id is null)
order by n.corretora_id, n.fim_vigencia;
