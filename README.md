# Gestão de Apólices

Módulo do Painel de Cobrança para a corretora gerenciar apólices, vencimentos,
renovações, comissões e repasses. Repositório separado, **mesmo banco Supabase**
do Painel (tabelas no esquema `gestao`).

Antes de qualquer tarefa, leia o `CLAUDE.md` e `docs/` (comece por
`docs/referencia/handoff-painel.md` e `docs/roadmap.md`).

## Comandos

- `npm install`: instala as dependências
- `npm run dev`: sobe o app local; sem o `.env`, abre o modo de demonstração
- `npm test`: roda os testes
- `npm run lint`: verifica o código
- `npm run build`: gera a versão de publicação em `dist/` (Cloudflare Pages)

Configuração: copie `.env.example` para `.env` com os dados do projeto Supabase
`dev` do Painel. Publicação e migrações: `docs/manual-tecnico/publicacao.md`.
