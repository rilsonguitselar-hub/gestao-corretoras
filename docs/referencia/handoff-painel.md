# Passagem para o módulo de gestão de apólices

Para quem vai criar o **módulo de gestão de apólices** num repositório separado,
usando o **mesmo banco Supabase** do Painel de Cobrança (projetos `dev` e `prod`).

Este documento mostra como o banco, o login e o código do Painel funcionam hoje
(até a migração 0024 e a decisão 194). Também diz o que o módulo novo pode
reaproveitar e o que ele **não pode mudar** sem quebrar o Painel.

Fontes de verdade, neste repositório (`cobranca-corretoras`):

| Assunto | Arquivo |
| --- | --- |
| Tabelas, colunas e segurança | `docs/modelo-de-dados.md` |
| Migrações (o banco de fato) | `supabase/migrations/0001` a `0024` |
| Roteiro de publicação e migrações | `docs/manual-tecnico/publicacao.md` |
| Login e modo do app | `docs/manual-tecnico/login.md` |
| Conferência do banco | `supabase/admin/conferir-banco.sql` |
| Regras de negócio | `docs/regras-de-negocio.md` |
| Decisões (a mais recente no topo) | `docs/decisoes.md` |
| Instruções para o Claude | `CLAUDE.md` |

Se este documento e um desses arquivos divergirem, vale o arquivo (e este
documento precisa ser corrigido).

---

## 1. Banco, tenant, login e segurança

### 1.1. Os projetos Supabase

- Uma organização própria, na conta pessoal do dono, região São Paulo
  (decisão 124).
- Dois projetos:
  - `dev`: só dados fictícios, com `supabase/seed_dev.sql`;
  - `prod`: dados reais.
- Nos dois:
  - o cadastro público ("Allow new users to sign up") está **desligado**;
  - nenhuma tabela ou função dá acesso ao papel `anon`.
- O `prod` roda com **"Automatically expose new tables and functions"
  desligado** (decisão 126). Tabela ou função nova só fica acessível pela API
  se a migração der o `grant` explícito.

### 1.2. O tenant: `corretoras`

O tenant é a **corretora**. A tabela `public.corretoras` tem estas colunas:

| Coluna | Tipo | Observação |
| --- | --- | --- |
| `id` | uuid | Identificador do tenant |
| `nome` | text | Aparece no alto do sistema |
| `cnpj` | text | Opcional |
| `valor_alto_corte` | numeric(12,2) | Corte de "valor alto" da fila do Painel (padrão R$ 2.000,00) |
| `criado_em` | timestamptz | |

- O app **só lê** `corretoras`: `authenticated` tem apenas `SELECT`, e a regra
  `corretoras_propria` mostra só a do usuário.
- Quem cria ou altera uma corretora é o dono, pelo SQL Editor, com
  `supabase/admin/cadastrar-corretora-e-usuario.sql`.
- Toda tabela de operação tem `corretora_id uuid not null default
  public.corretora_atual() references public.corretoras (id)`. O banco preenche
  a coluna sozinho com a corretora de quem está conectado, e o app **não envia**
  `corretora_id` nos inserts.

### 1.3. As 16 tabelas do esquema `public`

| Tabela | Para que serve | Acesso de `authenticated` |
| --- | --- | --- |
| `corretoras` | Tenant | `SELECT` |
| `seguradoras` | Seguradoras da corretora, com tolerância de cancelamento, outros nomes e link do portal | `SELECT, INSERT, UPDATE, DELETE` |
| `clientes` | Segurados (nome, CPF/CNPJ, telefone e e-mail principais, `campos_extras`) | idem |
| `parcelas` | Parcelas a cobrar. **A apólice do Painel é o grupo `seguradora_id` + `apolice` + `endosso`** dentro de `parcelas`: não existe tabela de apólices | idem |
| `contatos` | Histórico de cobrança (canal, resultado, observação, comprovante) | idem |
| `agenda` | Retornos e tarefas (`retorno`, `correcao_cadastro`, `aviso_gestor`...) | idem |
| `importacoes` | Histórico de cada planilha importada | idem |
| `mapeamentos` | Colunas da planilha → campos do sistema, por seguradora | idem |
| `modelos_mensagem` | Modelos de mensagem da corretora (para o segurado e para o corretor) | idem |
| `meios_de_contato` | Telefones e e-mails a mais do cliente | idem |
| `campos_personalizados` | Campos que a corretora cria (destino `segurado` ou `apolice`) | idem |
| `filtros_salvos` | Filtros personalizados da fila | idem |
| `exportacoes` | Registro de cada relatório CSV baixado (LGPD) | `SELECT, INSERT` |
| `ramos` | Ramos que a corretora cadastrou, além da lista padrão do código | `SELECT, INSERT` |
| `equivalencias_de_ramo` | Texto da planilha → ramo da lista | `SELECT, INSERT, UPDATE` |
| `corretores` | Corretores responsáveis (nome, chave, WhatsApp, e-mail) | `SELECT, INSERT, UPDATE, DELETE` |

As colunas de cada uma estão em `docs/modelo-de-dados.md`. Os pontos que mais
importam para um módulo de apólices:

- **Identidade da parcela:** a restrição `parcelas_identificacao_unica` é
  `unique (corretora_id, seguradora_id, apolice, endosso, numero_parcela)`, e
  `endosso` é `''` (texto vazio, nunca nulo) quando não há endosso. A importação
  do Painel depende dela para achar a parcela que já existe.
- **Dados da apólice gravados em cada parcela:**
  - `ramo`;
  - `corretor_responsavel` (texto, com o nome de um corretor de `corretores`);
  - `prazo_cancelamento_dias`, `data_limite`;
  - endereço `endereco_*`, veículo `veiculo_*` e equipamento `equipamento_*`;
  - `campos_extras` (campos personalizados de destino `apolice`).

  A correção pelo Painel grava esses dados em **todas as parcelas da apólice**.
- **`parcelas.situacao`:** `aberta`, `em_conferencia` (legado), `paga` ou
  `cancelada`. Datas ligadas: `paga_em`, `cancelada_em` e `corretor_avisado_em`.
- **`clientes.cpf_cnpj`:**
  - guardado só com números (ou CNPJ com letras), sempre validado nos dígitos;
  - único por corretora quando preenchido (índice `clientes_cpf_cnpj_unico`);
  - clientes antigos podem não ter documento.
- **Ligações entre tabelas levam o `corretora_id` junto**, por exemplo
  `foreign key (corretora_id, cliente_id) references clientes (corretora_id, id)`.
  Para isso, a tabela de destino precisa de `unique (corretora_id, id)`. Assim o
  banco recusa ligar dados de corretoras diferentes. **Repita esse padrão nas
  tabelas novas.**
  - **Têm a chave:** `seguradoras`, `clientes`, `importacoes`, `parcelas`,
    `contatos`, `agenda`, `exportacoes` e, a partir da migração 0024 (pedida
    pelo módulo de gestão), `corretores`.
  - **Não têm:** `ramos`, `equivalencias_de_ramo`, `mapeamentos`,
    `modelos_mensagem`, `meios_de_contato`, `campos_personalizados`,
    `filtros_salvos` e a própria `corretoras` (o tenant). Para ligar uma tabela
    nova a uma delas, peça antes uma migração do Painel que acrescente a chave.
    Sem ela, o Postgres recusa a ligação ("there is no unique constraint
    matching given keys").
- **Nomes comparados por "chave"** (sem acento, minúsculas, só `a-z`, `0-9` e
  `&`, espaços únicos), em `ramos.chave`, `corretores.chave` e
  `equivalencias_de_ramo.texto`:
  - em JS: `chaveDoRamo` / `chaveDoCorretor` (`src/regras/ramos.js`,
    `src/regras/corretores.js`);
  - em SQL: `trim(regexp_replace(lower(translate(x, 'ÁÀÂÃÄáàâãäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ', 'AAAAAaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn')), '[^a-z0-9&]+', ' ', 'g'))`.

  Quem grava nessas tabelas precisa calcular a chave **do mesmo jeito**.

### 1.4. Storage

Há um espaço só, `comprovantes` (migração 0020):

- privado, até 10 MB, só PDF, JPG, PNG e WEBP;
- caminho `<corretora_id>/<cliente_id>/<contato_id>.<extensão>`;
- as regras em `storage.objects` (`comprovantes_ver`, `comprovantes_enviar`,
  `comprovantes_apagar`) só aceitam a pasta cuja primeira parte é a
  `corretora_atual()`;
- o arquivo abre por link assinado de 5 minutos.

Documentos de apólice do módulo novo devem ir para um **espaço próprio**, com
regras no mesmo padrão.

### 1.5. Login

Pelo Supabase Auth, com e-mail e senha e **sem tela de cadastro** (decisão 123).

1. O dono cria o usuário em **Authentication > Users > Add user** (com "Auto
   Confirm User").
2. O dono roda `supabase/admin/cadastrar-corretora-e-usuario.sql`, que grava no
   **`app_metadata`** do usuário:
   - `corretora_id`: o uuid da corretora (o tenant do usuário);
   - `trocar_senha: true`: senha provisória. No primeiro acesso, o app abre
     "Trocar minha senha" antes de qualquer outra tela (decisão 132).
3. O `app_metadata` só muda no servidor; o usuário não consegue alterá-lo.

Mudou o `app_metadata`? O usuário precisa **sair e entrar de novo**, porque o
valor vem dentro do JWT.

Fluxo do app (`src/Inicio.jsx`, `src/servicos/sessao.js`):

- sem sessão: tela "Entrar";
- com `trocar_senha`: "Trocar minha senha", obrigatória;
- sem `corretora_id`, ou com uma corretora que o RLS não devolve: "Seu acesso
  ainda não foi liberado. Fale com o suporte.";
- com corretora: o sistema.

Outros detalhes do login:

- "Esqueci a senha" não manda e-mail: mostra o contato do suporte
  (`src/textos/suporte.js`). O dono define senha provisória com
  `supabase/admin/senha-provisoria.sql`. E-mail próprio (SMTP) fica para a Fase 1.
- "Sair" usa `signOut({ scope: 'local' })`: sai só daquele navegador
  (decisão 127).
- O `App` é montado de novo a cada troca de usuário (`key`), para não sobrar
  nada do usuário anterior.

Para o módulo novo:

- **Os usuários são os mesmos** (`auth.users` é um só). O mesmo e-mail e senha
  entram nos dois sistemas.
- Em domínios diferentes, cada sistema tem a **sua sessão** no navegador.
- Os dois precisam tratar `trocar_senha` e a falta de `corretora_id` do mesmo
  jeito.

### 1.6. Perfis

**Não existem perfis ou papéis no Painel hoje.** Todo usuário ligado a uma
corretora pode tudo o que o app oferece dentro dela. "Gestor" no Painel é só o
nome de uma coluna de Pendências ("Recusas para o gestor"), não um papel.

Se o módulo de gestão precisar de perfis (por exemplo, gestor e analista):

- use uma **chave nova no `app_metadata`** (por exemplo, `perfil_gestao`), lida
  por uma **função nova**;
- trate a falta da chave com o comportamento atual (acesso total), para o
  Painel e os usuários de hoje não mudarem;
- **não** mude `corretora_atual()` nem as regras das tabelas do Painel por causa
  de perfil.

### 1.7. RLS

- RLS ligado em **todas** as tabelas.
- Regra padrão (uma por tabela, `for all to authenticated`):
  ```sql
  using (corretora_id = (select public.corretora_atual()))
  with check (corretora_id = (select public.corretora_atual()))
  ```
  O `(select ...)` em volta faz o Postgres calcular a função uma vez por
  consulta, não uma vez por linha.
- Regras diferentes do padrão:
  - `corretoras_propria`: só `select`, `id = corretora_atual()`;
  - `corretores`: quatro regras separadas (ver, cadastrar, alterar, apagar),
    com a mesma condição;
  - `equivalencias_de_ramo`: três regras (ver, cadastrar, trocar), sem apagar;
  - `ramos` e `exportacoes`: só ver e incluir;
  - na `exportacoes`, a inclusão confere que `usuario_id` e `usuario_email` são
    os de quem está conectado.
- Usuário sem `corretora_id` não vê nenhuma linha, porque `corretora_atual()`
  devolve nulo.
- O papel `anon` não tem nada; o RLS vem **em cima** do `grant`.

### 1.8. Funções do banco

| Função | Tipo | Para que serve | Quem executa |
| --- | --- | --- | --- |
| `public.corretora_atual()` | `sql stable`, `search_path = ''` | `nullif(auth.jwt() -> 'app_metadata' ->> 'corretora_id', '')::uuid`. **Base de todo o RLS** e do valor padrão de `corretora_id` | `authenticated`, `service_role` |
| `public.marcar_atualizado_em()` | gatilho | Mantém `modelos_mensagem.atualizado_em` | `authenticated`, `service_role` |
| `public.mudar_destino_do_campo(uuid, text)` | `security invoker` | Leva um campo personalizado de `apolice` para `segurado` (ou o contrário), com os valores | `authenticated` |
| `public.juntar_seguradoras(uuid, uuid)` | `security invoker` | Junta uma seguradora na outra (parcelas, mapeamentos, importações, nomes) e apaga a de origem | `authenticated` |
| `public.marcar_senha_trocada()` | `security definer` | Tira só a chave `trocar_senha` do `app_metadata` do próprio usuário (`auth.uid()`) | `authenticated` |

`supabase/admin/conferir-banco.sql`, consulta 3, confere que `anon` não executa
nenhuma delas.

### 1.9. Variáveis e chaves

- O app usa só `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (chave
  **pública**: `anon`/`publishable`). Nunca a `service_role`/`secret`.
- Ficam no `.env`, que nunca é commitado (há um `.env.example`), e nas
  variáveis do Cloudflare Pages.
- `src/servicos/supabase.js` limpa o endereço: tira `/rest/v1/` e as barras do
  fim.

---

## 2. Migrações: como são criadas e aplicadas

### 2.1. Como o Painel faz hoje

- Ficam em `supabase/migrations/`, com número de 4 dígitos e nome descritivo:
  `0023_corretores_e_aviso.sql`.
- **Não se usa a Supabase CLI** nem tabela de controle de migrações. O dono
  aplica cada arquivo à mão, um de cada vez e em ordem, no **SQL Editor**:
  primeiro no `dev`, testa, depois no `prod`, **antes** de publicar o código que
  depende dele.
- **Migração aplicada nunca é editada.** Mudou? Arquivo novo.
- Cabeçalho de toda migração, em português:
  - o que faz e por quê, com o número da decisão;
  - "Acesso explícito (decisão 126)";
  - "Pode rodar mais de uma vez sem erro" (`if not exists`, `drop policy if
    exists` + `create policy`, `on conflict do nothing`);
  - "Depois de aplicada... NÃO deve mais ser editada".
- Toda tabela ou função nova, **na mesma migração que a cria**:
  - `alter table ... enable row level security` e as regras;
  - `revoke all on ... from anon;`;
  - `revoke all on ... from authenticated;` e `grant <só o necessário> on ... to authenticated;`;
  - nas funções: `revoke all on function ... from public, anon;` e
    `grant execute ... to authenticated;`.
- Só **acrescentar** sempre que possível: a versão publicada antes da migração
  continua funcionando sem ela.
- Toda migração nova entra em três lugares (decisão 130):
  1. a **consulta 1** de `supabase/admin/conferir-banco.sql`, com uma coluna
     `m00NN` que dá `true` quando ela já foi aplicada (por exemplo,
     `to_regclass('public.corretores') is not null as m0023`);
  2. o comentário "Rode depois de aplicar 0001 a 00NN" do mesmo arquivo;
  3. a tabela do roteiro em `docs/manual-tecnico/publicacao.md`.
- Toda tarefa termina dizendo "Migração nova: sim/não" e o nome do arquivo.
- As consultas 2 e 3 do `conferir-banco.sql` conferem RLS, regras e `grant` de
  todas as tabelas do esquema `public` e das funções do app.

**O app aguenta um banco sem a migração mais nova.** Enquanto o dono não aplica:

- coluna nova faltando: `src/servicos/colunasNovas.js` lê de novo sem a coluna
  (erros `42703` e `PGRST204`);
- tabela nova faltando: o repositório devolve lista vazia e `disponivel: false`
  (erros `42P01` e `PGRST205`), e a tela mostra um aviso.

### 2.2. O que muda com dois repositórios no mesmo banco

São duas sequências de migrações no mesmo banco, e isso precisa de combinação.
Proposta, para decidir no módulo novo:

1. **Numeração separada.** O módulo novo usa prefixo próprio, por exemplo
   `supabase/migrations/g0001_...sql`, e **nunca** um número da sequência do
   Painel (`00NN`). Assim os dois roteiros não se confundem.
2. **Um esquema próprio para as tabelas novas**, por exemplo `gestao`, em vez de
   `public`.
   - Por quê: as consultas 2 e 3 do `conferir-banco.sql` do Painel olham só o
     `public` e esperam as 16 tabelas. Não há risco de nome repetido. E fica claro
     de quem é cada tabela.
   - Custo: no Supabase, incluir `gestao` em **Project Settings > API > Exposed
     schemas** e, na migração, dar `grant usage on schema gestao to
     authenticated` (e nada para `anon`).
   - Alternativa: tabelas no `public` com prefixo (`gestao_...`). Nesse caso,
     avise o Painel: a consulta 2 do `conferir-banco.sql` vai listar mais tabelas.
3. **Um `conferir-banco` próprio** no repositório novo, com a mesma ideia: uma
   coluna `gNNNN` por migração, e RLS e `grant` das tabelas dele.
4. **Ordem de aplicação:** migração do módulo novo que **depende** de algo do
   Painel (por exemplo, uma chave estrangeira para `parcelas`) diz no cabeçalho
   qual migração do Painel precisa já estar aplicada e confere isso no começo:
   ```sql
   do $$ begin
     if to_regclass('public.corretores') is null then
       raise exception 'Falta a migração 0023 do Painel.';
     end if;
   end $$;
   ```
5. Migração do módulo novo **não mexe** em objeto do Painel (ver a parte 5). Se
   precisar de algo novo numa tabela do Painel, peça no repositório do Painel:
   a migração entra na sequência `00NN` de lá.
6. Antes de aplicar no `prod`, rode no `dev` as duas conferências: a do Painel
   (`conferir-banco.sql`, que deve continuar mostrando tudo `true` e as 16
   tabelas certas) e a do módulo novo.

Também ficam com o dono, no SQL Editor:

- SQL de administração, na pasta `supabase/admin/`, sempre **só com espaços para
  preencher** e nunca com dado real no repositório. Exemplos:
  `padronizar-ramos.sql` e `padronizar-corretores.sql`;
- roteiros "tudo ou nada": um bloco `do $$` que confere tudo e para com
  `raise exception` antes de gravar, com avisos (`raise notice`) das
  quantidades no fim.

---

## 3. Convenções de código e padrões de tela

### 3.1. Pilha

- React 19 + Vite + Tailwind 4; Supabase JS v2.
- `vitest` (com `jsdom`) para testes; ESLint 10 com as regras de hooks do React.
- Node `^20.19` ou `>=22.12`.
- Publicação no **Cloudflare Pages**: build `npm run build`, saída `dist` (decisão 122).
  - Cada merge na `main` publica; as outras branches geram prévias.
  - `public/_redirects`: `/* /index.html 200`.
  - `public/_headers`: segurança (CSP, HSTS, `X-Frame-Options: DENY`...). O CSP
    libera `connect-src` para `https://*.supabase.co`, `wss://*.supabase.co` e
    o ViaCEP. Copie e ajuste no módulo novo.
- **Modo de demonstração** (banco na memória, `src/servicos/demonstracao/`):
  - só em `npm run dev` sem `.env`;
  - o build de publicação sem configuração mostra erro, nunca a demonstração
    (decisão 125, `src/servicos/modoDoApp.js`).

### 3.2. Idioma e nomes

- Código em **português sem acento**: `camelCase` no JS, `snake_case` no banco.
  Exemplos: `corretorDoCadastro`, `prazo_cancelamento_dias`.
- Comentários, commits, documentação e textos da tela em **português do
  Brasil**.
- Textos da tela em linguagem do dia a dia, **sem siglas**: "Cliente prometeu
  pagar", nunca "PTP".
- Commits pequenos, no imperativo ("Adiciona importação de CSV"). Uma branch por
  tarefa (`feat/...`, `fix/...`, `docs/...`); nunca commit direto na `main`.

### 3.3. Organização das pastas

| Pasta | O que tem |
| --- | --- |
| `src/regras/` | **Funções puras** com as regras de negócio, cada uma com teste em `tests/regras/`. Mudou uma regra? Atualiza `docs/regras-de-negocio.md` |
| `src/textos/` | **Toda frase que aparece na tela**, por assunto (`textos.menu`, `textosCorretores`...). Nada de texto solto no componente |
| `src/servicos/<assunto>/` | Acesso a dados: `index.js` escolhe entre `repositorioSupabase.js` e `repositorioDemonstracao.js` (por `emDemonstracao`), com as mesmas funções |
| `src/paginas/` | Uma tela por arquivo |
| `src/componentes/` | Componentes reaproveitados (lista abaixo) |
| `supabase/migrations/`, `supabase/admin/` | Migrações e SQL de administração |
| `docs/manual-tecnico/`, `docs/guia-do-analista/`, `docs/decisoes.md` | Atualizados na mesma entrega |

Antes de concluir qualquer tarefa: `npm run lint` e `npm test`.

### 3.4. Regras de tela (valem para toda tela)

- **Um botão principal por tela** (`Botao variante="principal"`); os outros, secundários.
- Fonte de pelo menos 16px, alvo de clique de pelo menos 44px (`min-h-11`) e
  contraste AA.
- **"Desfazer" em vez de caixa de confirmação.** A ação grava na hora e mostra um
  aviso verde com "Desfazer". A exceção é o que não tem volta (juntar
  seguradoras), que pede confirmação.
- Nenhum campo obrigatório que o sistema possa preencher sozinho: CEP preenche o
  endereço pelo ViaCEP, a data do contato vem com hoje, "3/10" já traz o total.
- Elementos reais e acessíveis: `<button>`, `<label htmlFor>`, `<a href>`. Erro
  com `role="alert"`, aviso com `role="status"`, campo com erro com
  `aria-invalid` e `aria-describedby`.
- Marca de obrigatório **em vermelho** ao lado do rótulo: "(obrigatório)", com
  `estiloDaMarcaObrigatoria` (decisão 158).
- Formatos na tela:
  - datas `dd/mm/aaaa`;
  - dinheiro `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`,
    trocando o espaço especial ` ` por espaço comum quando vai para mensagem;
  - prazo de cancelamento como data ("Cancela em 20/11"), nunca como contagem;
  - atraso em **dias úteis**, com os feriados nacionais (`src/regras/feriados.js`,
    `src/regras/diasUteis.js`).
- Datas do dia a dia como texto `'AAAA-MM-DD'`, pelo relógio de quem usa
  (`src/servicos/hoje.js`). Nada de `new Date('2026-12-01')`, que vira UTC e
  muda o dia.

### 3.5. Componentes e padrões que já existem

| Componente ou padrão | Arquivo | Uso |
| --- | --- | --- |
| Estilos base | `src/componentes/estilos.js` | `estiloDoBotao.principal/secundario`, `estiloDoCampo`, `estiloDaMarcaObrigatoria` |
| Botão | `Botao.jsx` | `type="button"` por padrão; variante principal só uma vez por tela |
| Aviso | `Aviso.jsx` | `tipo` = `erro`, `atencao`, `sucesso` ou `info` (borda à esquerda) |
| Menu lateral recolhível | `MenuLateral.jsx` | Recolhido por padrão; abre ao encostar o mouse na borda; "Fixar o menu" fica guardado no navegador (decisão 190) |
| Abas do dia no alto | `App.jsx` | Fila do dia, A vencer, Pendências, Parcelas pagas, Canceladas |
| Lista pesquisável | `EscolhaDoRamo.jsx`, `EscolhaDoCorretor.jsx` | Combobox ARIA 1.2: digita para filtrar, setas e Enter, "Cadastrar ... novo" no fim |
| Quadro ou lista | `Visualizacao.jsx`, `useVisualizacao.js` | "Ver em quadro" / "Ver em lista", paginação de 10, 20 ou 30, escolha guardada no navegador |
| Janelas | `<dialog>` nativo com `showModal()` | Esc fecha; título em `aria-labelledby` (ex.: `AvisoAoCorretor.jsx`) |
| Calendário | `calendario.js` | `<input type="date">` do navegador, que também aceita digitar |
| CEP automático | `useCepAutomatico.js`, `src/servicos/cep.js` | ViaCEP preenche rua, bairro, cidade e estado |
| Contexto de listas | `ProvedorDosRamos.jsx`, `ProvedorDosCorretores.jsx` | Lista carregada uma vez, para todas as telas |
| Gráfico | `GraficoDeBarras.jsx` | Barras com "Ver em tabela" |
| WhatsApp e e-mail | `src/regras/linksDeContato.js`, `EnviarEmail.jsx` | `https://wa.me/55<numero>?text=...` em nova aba; e-mail por `mailto:` ou Gmail/Outlook na web, com a escolha guardada (decisões 118 a 121 e 153) |

Preferências no navegador (`localStorage`):

- sempre dentro de `try/catch`, e a tela funciona sem elas;
- chaves com prefixo `painel-cobranca:`. **Use outro prefixo** no módulo novo,
  por exemplo `gestao-apolices:`, se os dois ficarem no mesmo domínio.

### 3.6. Validações já prontas

As funções puras podem ser copiadas ou importadas, com os testes:

| Validação | Onde |
| --- | --- |
| CPF/CNPJ com dígitos verificadores, inclusive CNPJ com letras | `src/regras/importacao/` |
| Telefone com DDD, sem o 55 | idem |
| E-mail | idem |
| Lista de ramos em grupos e o que cada ramo exige | `src/regras/ramos.js`, `camposExigidosPeloRamo` em `src/regras/veiculo.js` |
| Endereço, veículo e equipamento | `endereco.js`, `veiculo.js`, `equipamento.js` |
| Data de cancelamento (dias corridos, próximo dia útil) | `src/regras/cancelamento.js` |

---

## 4. Decisões e problemas resolvidos que valem para o módulo novo

| Assunto | O que vale | Decisão |
| --- | --- | --- |
| Escopo | O escopo da Fase 0 do Painel está fechado até os pilotos. O módulo novo não deve exigir mudança no Painel sem pedido do dono | 114 |
| Publicação | Cloudflare Pages ligado ao repositório; prévias por branch; variáveis no painel do Cloudflare | 122 |
| Login | E-mail e senha; usuário criado pelo dono; `corretora_id` no `app_metadata` | 123 |
| Projetos | `dev` (fictício) e `prod`; nunca dado real no `dev`, em teste ou em exemplo | 124 |
| Produção | Nunca mostrar dados de demonstração na publicação | 125 |
| Acesso explícito | `grant` só para `authenticated`, na migração que cria; nada para `anon` | 126 |
| Sessão | "Sair" só no navegador em uso; rascunhos apagados ao sair | 127 |
| Migração nova | Avisar "Migração nova: sim/não"; registrar na conferência e no roteiro | 130 |
| Senha | Troca pelo suporte, senha provisória com `trocar_senha` | 132 |
| CPF/CNPJ | Só documento válido; vazio não vale nos cadastros novos | 113, 136 |
| Campos obrigatórios | Nome, CPF/CNPJ, apólice, ramo, número e total de parcelas, vencimento, valor, corretor responsável, seguradora, telefone ou e-mail e o que o ramo exige | 129, 136, 149, 154, 160, 167, 182 |
| Ramos | Lista pesquisável em grupos, com o que cada ramo exige; a corretora cadastra outros; ramo antigo foi padronizado por SQL | 182, 185 |
| Corretores | Cadastro com nome, WhatsApp e e-mail; a parcela guarda o **nome**; comparação por chave; padronização por SQL | 191, 193 |
| Prazo de cancelamento | Dias corridos; prazo da parcela, senão data limite, senão vencimento + tolerância; fim de semana ou feriado vai para o próximo dia útil | 95, 111, 183 |
| Dias úteis | Pulam sábado, domingo e feriados nacionais (fixos e móveis) | 72 |
| Endereço do seguro | Na apólice, preenchido pelo CEP (ViaCEP, liberado no CSP) | 149, 167 |
| Relatórios | CSV com `;`, UTF-8 com BOM, datas `dd/mm/aaaa`, valores `1234,56`; cada exportação registrada **antes** do arquivo sair; aviso de dados pessoais | 162 |
| Comprovantes | Storage privado por pasta da corretora, link temporário | 180, 181 |
| Campos obrigatórios em vermelho | Marca "(obrigatório)" em vermelho escuro, AA | 158 |
| Saudação | "Bom dia" até 11h59, "Boa tarde" até 17h59, "Boa noite" depois, pelo relógio de quem usa; pessoa pelo primeiro nome, empresa pelo nome completo | 78, 147 |

Problemas que já aconteceram e como foram resolvidos:

- **Endereço do Supabase com `/rest/v1/` no fim** quebrava as chamadas. Hoje
  `limparEnderecoDoSupabase` limpa o endereço.
- **Banco sem a migração nova.** O app não para: lê sem as colunas novas
  (`colunasNovas.js`) ou trata a tabela que falta como vazia, com aviso. Faça
  igual no módulo novo, porque o dono aplica as migrações à mão e pode haver um
  intervalo.
- **`app_metadata` alterado e o usuário continua sem acesso.** O JWT antigo
  ainda vale; ele precisa sair e entrar de novo.
- **O `mailto:` não abria o programa de e-mail no site publicado.** O CSP
  bloqueava; foi liberado `frame-src 'self' mailto:` (decisão 153).
- **Datas com o dia errado** por fuso. Use sempre `'AAAA-MM-DD'` e as funções
  de `src/servicos/hoje.js`.
- **Data com o ano errado vinda da planilha** (por exemplo, data limite antes do
  vencimento). A tela mostra o ano quando não é o de hoje e avisa para conferir
  (decisões 143 e 172).
- **Nomes repetidos com escrita diferente** ("ROGERIO NOVO" e "Rogério Novo").
  Tudo que é lista (ramos, corretores, seguradoras) compara pela chave sem
  acento e pontuação.
- **Valor em reais com espaço especial** (` `) atrapalhava a mensagem.
  Troque por espaço comum ao montar texto.
- **Regra de RLS lenta.** Use `(select public.corretora_atual())` dentro das
  regras, nunca a função sem o `select`.

---

## 5. O que o módulo novo NÃO pode alterar

Qualquer item abaixo quebra o Painel ou abre dados de uma corretora para outra.
Se precisar de algo disso, peça no repositório do Painel: vira uma migração
`00NN` de lá, com decisão registrada.

### 5.1. Tenant, login e funções

- **Não mudar `public.corretora_atual()`**: nome, assinatura, retorno, a chave
  `app_metadata.corretora_id` e o `search_path`. Todo o RLS e o valor padrão de
  `corretora_id` dependem dela.
- **Não renomear nem mudar o sentido das chaves do `app_metadata`**
  (`corretora_id`, `trocar_senha`). Chave nova pode; as existentes ficam como
  estão.
- **Não mudar `marcar_senha_trocada()`, `juntar_seguradoras()`,
  `mudar_destino_do_campo()` nem `marcar_atualizado_em()`.**
- **Não ligar o cadastro público** ("Allow new users to sign up") nem tirar o
  endereço do Painel de **Site URL / Redirect URLs** no Supabase Auth. Pode só
  acrescentar o endereço do módulo novo.
- **Não usar a chave `service_role`/`secret` no navegador.** Se o módulo novo
  precisar dela (por exemplo, numa função no servidor), ela fica fora do
  frontend e longe do repositório.

### 5.2. Tabelas do Painel (as 16 do `public`)

- **Não apagar, renomear nem mudar o tipo de tabelas ou colunas.**
- **Não pôr `not null` em coluna existente** e não criar coluna `not null` sem
  `default` numa tabela do Painel. Os inserts do Painel passariam a falhar.
- **Não apertar nem ampliar os `check` existentes.** Por exemplo, os valores de:
  - `parcelas.situacao`;
  - `contatos.canal` e `contatos.resultado`;
  - `agenda.tipo`;
  - `modelos_mensagem.sugerir_para`;
  - `ramos.grupo`/`exige`;
  - o formato de `corretores.whatsapp`.

  O Painel trata cada valor nas regras da fila, de Pendências e dos Resultados.
  Valor novo exige mudança no Painel.
- **Não mudar as chaves únicas e estrangeiras**, em especial:
  - `parcelas_identificacao_unica` (corretora, seguradora, apólice, endosso,
    número da parcela), da qual a importação depende;
  - `clientes_cpf_cnpj_unico`;
  - os `unique (corretora_id, nome/chave)`;
  - os `unique (corretora_id, id)`, inclusive `corretores_corretora_id_id_key`
    (migração 0024), dos quais as ligações do módulo dependem;
  - as ligações com `corretora_id` junto.
- **Não gravar nulo em `parcelas.endosso`**: use `''`.
- **Não criar gatilhos (`trigger`) em tabelas do Painel** que mudem dados ou
  que possam falhar e barrar as gravações dele: importação, registro de contato,
  "Desfazer".
- **Não apagar nem mover dados do Painel em massa** (parcelas, contatos, agenda,
  clientes). Os "Desfazer" e os relatórios dependem do histórico.

### 5.3. Acesso e RLS

- **Não apagar nem trocar as regras (policies) existentes.**
- **Não acrescentar regra `permissive` em tabela do Painel.** No Postgres, as
  regras permissivas se somam com "ou": uma regra nova mais aberta **amplia** o
  acesso de todo mundo à tabela, inclusive pelo Painel.
- **Não dar nada ao papel `anon`**, em tabela, função, esquema ou Storage.
- **Não tirar `grant` de `authenticated`** nas tabelas e funções do Painel, e
  não dar mais do que o Painel dá:
  - `corretoras` continua só leitura;
  - `exportacoes` e `ramos`, só leitura e inclusão;
  - `equivalencias_de_ramo`, sem exclusão.
- **Não ligar "Automatically expose new tables"** no `prod`.

### 5.4. Storage, Auth e arquivos do Painel

- **Não mexer no espaço `comprovantes`**: limites, tipos, privacidade, regras e
  o padrão de caminho `<corretora_id>/...`.
- **Não editar migrações já aplicadas** (as `0001` a `0024`) nem os arquivos
  `supabase/admin/` do Painel. O módulo novo tem as próprias.

### 5.5. Se o módulo novo gravar em tabelas do Painel

O ideal é o módulo novo **só ler** as tabelas do Painel e gravar nas próprias.
Se precisar gravar nelas (por exemplo, criar parcelas a partir de uma apólice
nova), siga as mesmas regras do cadastro manual do Painel:

- campos obrigatórios completos, CPF/CNPJ válido, telefone ou e-mail;
- `ramo` com o nome de um ramo da lista (padrão ou da tabela `ramos`);
- `corretor_responsavel` com o **nome exato** de um corretor de `corretores`;
- endereço, veículo ou equipamento conforme o ramo;
- `situacao = 'aberta'`;
- sem `corretora_id` no insert (o banco preenche);
- `endosso = ''` quando não houver;
- cliente achado pelo CPF/CNPJ antes de criar um novo.

Senão, a parcela entra na fila do Painel incompleta ou duplicada.

Para ligar uma tabela nova às parcelas do Painel, não dependa do texto solto.
Use a chave `(corretora_id, seguradora_id, apolice, endosso)` e leve o
`corretora_id` na chave estrangeira, do mesmo jeito que o Painel liga as tabelas.

### 5.6. Conferir antes de publicar

Depois de cada migração do módulo novo, rode no `dev` e depois no `prod`:

1. a consulta 1 de `supabase/admin/conferir-banco.sql` **do Painel**: todas as
   migrações continuam `true`;
2. as consultas 2 e 3 do mesmo arquivo:
   - as 16 tabelas do Painel com RLS e os mesmos acessos;
   - `anon` vazio;
   - funções sem `anon`;
3. a conferência do módulo novo.

Se algo do Painel mudou, não publique: volte a migração.
