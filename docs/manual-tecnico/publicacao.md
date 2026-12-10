# Publicação do módulo de gestão

Como o módulo vai para o ar. O banco é o **mesmo do Painel de Cobrança**
(projetos Supabase `dev` e `prod`); o site é um projeto **separado** no
Cloudflare Pages. O roteiro completo do banco e do login está em
`docs/manual-tecnico/publicacao.md` do repositório do Painel; aqui fica só o que
é do módulo.

## Visão geral

| | Desenvolvimento (`dev`) | Produção (`prod`) |
| --- | --- | --- |
| Banco e login | Projeto Supabase `dev` do Painel | Projeto Supabase `prod` do Painel |
| Tabelas do módulo | Esquema `gestao` (migrações `g0001`...) | O mesmo |
| Onde o app roda | `npm run dev`, em http://localhost:5173 | Cloudflare Pages (projeto próprio) |
| Configuração | Arquivo `.env` (nunca commitado) | Variáveis no painel do Cloudflare Pages |
| Sem a configuração | Modo de demonstração (banco na memória) | Tela de erro de configuração; nunca a demonstração |

Regras que valem sempre:

- O módulo **não altera nada** do Painel (esquema `public`, `auth`, espaço
  `comprovantes`). Ver `docs/referencia/handoff-painel.md`, parte 5.
- No app só entra a chave **pública** (`anon` ou `publishable`), a mesma do
  Painel. Nunca a `service_role` / `secret`.
- Os usuários são os do Painel: não há cadastro pelo app. O perfil no módulo vem
  de `app_metadata.perfil_gestao` (`docs/manual-tecnico/login-e-perfis.md`).

## 1. Preparar o Supabase (uma vez por projeto, `dev` e depois `prod`)

1. **Versão do Postgres:** 15 ou mais nova (Project Settings > Infrastructure).
   As migrações usam `on delete set null (coluna)` e visões com
   `security_invoker`, que só existem a partir da 15.
2. **Exposed schemas:** em Project Settings > API (Data API), acrescente
   `gestao` à lista de esquemas expostos, **sem tirar** o `public`. Sem isso, a
   tela Configurações avisa que falta a migração.
3. **Endereço do site (Authentication > URL Configuration):** acrescente o
   endereço do módulo em **Redirect URLs** (por exemplo
   `https://gestao-apolices.pages.dev/**` e, no `dev`,
   `https://*.gestao-apolices.pages.dev/**` para as prévias). **Não tire** os
   endereços do Painel e **não mude** o Site URL nem o cadastro público
   (continua desligado).

## 2. Aplicar as migrações do módulo (roteiro do SQL Editor)

Uma de cada vez, na ordem, **primeiro no `dev`**, testando, e depois no `prod`,
**antes** de publicar o código que depende dela. Migração aplicada nunca é
editada: mudança vira arquivo novo (`gNNNN`). Cada uma confere no começo se o
que ela precisa já existe e para com uma mensagem clara se faltar.

| Migração | O que cria | Precisa antes | Etapa |
| --- | --- | --- | --- |
| `g0001_fundacao_gestao.sql` | Esquema `gestao`, funções de perfil e de chave, `configuracoes`, `historico` | Painel com a `0023` | 0 |
| `g0002_cadastros_gestao.sql` | `produtores`, `segurados_dados`, `seguradoras_dados`, `comissoes_padrao` | `g0001` e o Painel com a **`0024`** | 1 |
| `g0003_negocios_gestao.sql` | `negocios`, `itens_segurados`, `parcelas_apolice`, `documentos`, espaço `documentos-apolices`, visão `vencimentos` | `g0002` | 2 e 3 |
| `g0004_repasses_gestao.sql` | `repasses` | `g0003` | 4 |

**A `g0002` precisa da migração `0024` do Painel**
(`0024_chave_dos_corretores_para_gestao.sql`, decisão 194 do Painel), que
acrescenta `unique (corretora_id, id)` em `public.corretores`. Aplique a 0024
pelo roteiro do Painel antes. Sem ela, a `g0002` para logo no começo com
"Falta a migração 0024 do Painel" e não grava nada. A consulta 1 do
`conferir-banco-gestao.sql` mostra `painel_m0024`.

## 3. Depois de cada migração: as duas conferências

No SQL Editor do mesmo projeto:

1. `supabase/admin/conferir-banco-gestao.sql` (deste repositório): a consulta 1
   mostra `true` em cada migração aplicada; as consultas 2 e 3 mostram RLS
   ligado, nada para `anon` e só os acessos de cada migração.
2. `supabase/admin/conferir-banco.sql` **do Painel**: tudo continua `true` e as
   16 tabelas do `public` continuam iguais. Se algo do Painel mudou, não
   publique o módulo: avise o suporte.

## 4. Publicar no Cloudflare Pages

1. Em Workers & Pages > Create > Pages > Connect to Git, escolha o repositório
   `gestao-corretoras`.
2. Build: comando `npm run build`, pasta de saída `dist`, Node 22.
3. Variáveis (Settings > Variables and Secrets):
   - **Production**: `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` do projeto
     `prod` (os mesmos valores que o Painel usa no `prod`).
   - **Preview**: os do projeto `dev`, para as prévias das branches.
4. Cada merge na `main` publica; cada branch ganha uma prévia
   (`https://<branch>.gestao-apolices.pages.dev`), onde o dono testa antes do merge.
5. `public/_headers` (segurança e CSP) e `public/_redirects` (todas as páginas
   abrem o app) foram copiados do Painel e já vão no build.

Sem as variáveis, o site publicado mostra "O sistema ainda não foi configurado"
(nunca a demonstração).
