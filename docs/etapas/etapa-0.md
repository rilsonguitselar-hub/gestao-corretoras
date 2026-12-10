# Etapa 0 — Fundação do módulo

## Objetivo
Deixar o módulo de pé, com a mesma cara, o mesmo login e as mesmas convenções do
Painel, ligado ao banco compartilhado sem mexer em nada do Painel.

## Antes de começar (o Rilson faz)
1. Supabase `dev`: confirmar que a versão do Postgres é 15 ou mais nova
   (Project Settings > Infrastructure).
2. Incluir `gestao` em Project Settings > API > Exposed schemas (dev).
3. Aplicar `supabase/migrations/g0001_fundacao_gestao.sql` no SQL Editor do `dev`.
4. Rodar `supabase/admin/conferir-banco-gestao.sql` (consultas 1 e 3) e a
   `conferir-banco.sql` do Painel (tudo deve continuar `true`).

## Entregas
1. **Projeto Vite + React 19 + Tailwind 4**, com os mesmos `package.json` scripts, ESLint,
   vitest e versões do Painel. `public/_headers` e `public/_redirects` copiados do Painel.
2. **Copiar do Painel (sem alterar o Painel):** `src/servicos/supabase.js`,
   `src/servicos/hoje.js`, `src/servicos/modoDoApp.js`, `src/servicos/sessao.js`,
   o fluxo de `src/Inicio.jsx` (Entrar, Trocar minha senha, Acesso não liberado),
   `src/componentes/` (estilos, Botao, Aviso, MenuLateral) e `src/textos/suporte.js`.
   Ajustar textos e o prefixo do `localStorage` para `gestao-apolices:`.
3. **Motor de cálculo:** `src/regras/comissao.js` e `tests/regras/comissao.test.js`
   (já prontos no kit). `npm test` precisa passar.
4. **Serviço de configurações** em `src/servicos/configuracoes/` (Supabase +
   demonstração), lendo e gravando `gestao.configuracoes` com
   `supabase.schema('gestao')`. Se a tabela não existir (migração não aplicada), a tela
   mostra aviso, como o Painel faz.
5. **Menu lateral:** Início, Segurados, Negócios, Renovações, Comissões, Cadastros
   (Produtores, Seguradoras, Comissões padrão), Configurações. O que ainda não existe
   aparece como "Em breve".
6. **Configurações > Impostos** (só perfil admin): alíquota de imposto da corretora e
   "Como tratar o ISS retido pela seguradora" (Somar ao imposto / Abater do imposto),
   com texto simples explicando cada opção. Grava na hora com "Desfazer".
7. **Perfil:** `src/servicos/perfil.js` lendo `perfil_gestao` do `app_metadata`
   (sem a chave = admin). Esconde Configurações para quem não é admin.
8. **Modo de demonstração** igual ao Painel (só em `npm run dev` sem `.env`).
9. **Docs:** `docs/manual-tecnico/publicacao.md` com o roteiro de migrações do módulo
   e o passo de rodar as duas conferências.

## Fora do escopo
Cadastros, negócios, importação. Nenhuma alteração no repositório ou no banco do Painel.

## Pronto quando (o Rilson testa assim)
1. `npm run dev` sem `.env`: abre em demonstração.
2. Com `.env` do `dev`: entrar com um usuário que já usa o Painel; aparece o nome da
   corretora no alto e o menu.
3. Configurações > Impostos: mudar a alíquota para 5%, recarregar e ver 5%; clicar em
   "Desfazer" volta para 6%.
4. Entrar com um usuário de outra corretora: a alíquota dela é a própria (ou o padrão).
5. Abrir o Painel com o mesmo usuário: tudo funciona como antes.
6. `npm run lint` e `npm test` sem erro. Migração nova: g0001 (já aplicada no início).
