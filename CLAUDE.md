# CLAUDE.md — Módulo de Gestão de Apólices

## O que é
Módulo do Painel de Cobrança para a corretora gerenciar apólices, vencimentos,
renovações, comissões e repasses. Repositório separado do Painel
(`cobranca-corretoras`), mas **no mesmo banco Supabase** (projetos `dev` e `prod`).
Nasceu da planilha da corretora Ekodidé Seguros (primeiro cliente). Os dois sistemas
serão unificados depois, por isso este módulo segue as mesmas convenções do Painel.

Leia antes de qualquer tarefa:
- `docs/referencia/handoff-painel.md` — como o banco, o login e o código do Painel
  funcionam e **o que este módulo NÃO pode alterar** (parte 5)
- `docs/regras-de-negocio.md` — cálculo de comissão e impostos (fonte da verdade)
- `docs/modelo-de-dados.md` — tabelas do esquema `gestao` e ligações com o Painel
- `docs/decisoes.md` — decisões do módulo (G1, G2...), a mais recente no topo
- `docs/roadmap.md` e `docs/etapas/etapa-N.md` — etapa em andamento

A pasta do Painel pode estar aberta junto (`--add-dir`): **é só para consulta.
Nunca edite arquivos dela.** Precisa de algo no Painel? Escreva o pedido em
`docs/pedidos-ao-painel.md` e avise o Rilson.

## Pilha (igual ao Painel)
React 19 + Vite + Tailwind 4, Supabase JS v2, JavaScript (sem TypeScript),
vitest + jsdom, ESLint com regras de hooks. Publicação no Cloudflare Pages.
Copie do Painel, adaptando: `public/_headers` (CSP), `public/_redirects`,
`src/servicos/supabase.js` (limpeza do endereço), `src/servicos/hoje.js`,
`src/componentes/` (Botao, Aviso, MenuLateral, Visualizacao, EscolhaDoRamo,
EscolhaDoCorretor...), validações de `src/regras/` com seus testes.

## Banco compartilhado — regras que nunca podem ser quebradas
1. **Tabelas do módulo só no esquema `gestao`.** Nada de criar, alterar, apagar ou pôr
   gatilho/regra em objetos do `public`, do `auth` ou no espaço `comprovantes`.
2. **Tenant = `public.corretora_atual()`.** Toda tabela tem
   `corretora_id uuid not null default public.corretora_atual()`, `unique (corretora_id, id)`
   e RLS com `(select public.corretora_atual())`. O app **não envia** `corretora_id`.
3. **Ligações com o Painel levam `corretora_id` junto** e usam
   `on delete cascade` (tabela complementar) ou `on delete set null (coluna)`.
   **Nunca** uma ligação que impeça o Painel de apagar ou juntar registros.
4. **Cadastros são os do Painel** (`clientes`, `seguradoras`, `corretores`, ramos).
   O que falta fica em tabelas complementares (`gestao.segurados_dados`,
   `gestao.seguradoras_dados`, `gestao.produtores`). Ao criar um cliente pelo módulo,
   siga as regras do cadastro do Painel (handoff 5.5): CPF/CNPJ válido, telefone ou
   e-mail, procurar pelo CPF/CNPJ antes de criar.
5. **Não gravar em `public.parcelas`** (decisão G6). As parcelas do módulo ficam em
   `gestao.parcelas_apolice`.
6. **Perfis** vêm de `app_metadata.perfil_gestao` (`admin`, `operador`, `produtor`) e
   `app_metadata.produtor_gestao_id`, lidos por `gestao.perfil_atual()` e
   `gestao.produtor_atual()`. Sem a chave = `admin` (acesso total, como no Painel).
7. **Login igual ao Painel:** sem tela de cadastro; tratar `trocar_senha` e falta de
   `corretora_id` exatamente como `src/Inicio.jsx` e `src/servicos/sessao.js` do Painel.
   Só a chave `anon`/publishable no navegador.
8. **Dinheiro:** `numeric(12,2)` no banco; contas em centavos inteiros com
   `src/regras/comissao.js`. Nunca reimplemente a conta da comissão em outro lugar.
9. **Percentuais congelados** no negócio ao contratar (decisão G7).
10. **Nada de dado real** no `dev`, em testes, seeds ou exemplos.

## Migrações
- Arquivos `supabase/migrations/gNNNN_descricao.sql` (prefixo **g**, nunca `00NN`).
- O Rilson aplica à mão no SQL Editor: `dev`, testa, depois `prod`, **antes** de publicar
  o código que depende dela. Migração aplicada nunca é editada: mudança = arquivo novo.
- Cabeçalho em português: o que faz e por quê (decisão), de qual migração do Painel e
  do módulo depende (com o bloco `do $$` que confere), "Acesso explícito (decisão 126
  do Painel)", "Pode rodar mais de uma vez sem erro", "NÃO deve mais ser editada".
- Na mesma migração que cria: RLS + regras, `revoke all ... from anon, authenticated`,
  `grant` só do necessário; funções com `revoke all ... from public, anon`.
- Toda migração nova entra na consulta 1 de `supabase/admin/conferir-banco-gestao.sql`.
- Toda tarefa termina com "Migração nova: sim/não" e o nome do arquivo, e lembrando de
  rodar as duas conferências (a do Painel e a do módulo).
- O app aguenta o banco sem a migração mais nova (como o `colunasNovas.js` do Painel).
- `on delete set null (coluna)` exige Postgres 15 ou mais novo.

## Convenções (as mesmas do Painel)
- Código em português sem acento (`camelCase` no JS, `snake_case` no banco);
  comentários, commits, documentação e textos de tela em português do Brasil.
- `src/regras/` funções puras com teste em `tests/regras/`; `src/textos/` toda frase da
  tela; `src/servicos/<assunto>/` acesso a dados (Supabase e demonstração);
  `src/paginas/` uma tela por arquivo; `src/componentes/` reaproveitados.
- Supabase: `supabase.schema('gestao').from('negocios')` para as tabelas do módulo.
- Telas: um botão principal por tela; fonte ≥ 16px e alvo ≥ 44px; "Desfazer" em vez de
  confirmação; CEP preenche endereço; obrigatório marcado em vermelho; datas
  `dd/mm/aaaa`; dinheiro com `Intl.NumberFormat('pt-BR')`; datas internas `'AAAA-MM-DD'`.
- Linguagem do dia a dia, sem siglas. Paginação 10/20/30.
- `localStorage` com prefixo `gestao-apolices:` e sempre em `try/catch`.
- Commits pequenos no imperativo, uma branch por tarefa, nunca direto na `main`.
- Antes de concluir: `npm run lint` e `npm test`. Atualize docs e `docs/decisoes.md`
  na mesma entrega. Ao terminar, diga ao Rilson exatamente o que testar no navegador;
  ele testa antes do commit.
- Dúvida de regra de seguro ou de imposto: não invente; registre em "Decisões em
  aberto" do roadmap e pergunte.
