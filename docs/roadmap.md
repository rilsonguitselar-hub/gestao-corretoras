# Roadmap — módulo de gestão de apólices

Atualizar ao fim de cada etapa: status, data e decisões tomadas (em `decisoes.md`).
Cada etapa só fecha depois que o Rilson testa o "pronto quando" no navegador.

| Etapa | Nome | Migração | Status |
| --- | --- | --- | --- |
| 0 | Fundação | g0001 | em teste (10/12/2026) |
| 1 | Cadastros complementares | g0002 | a fazer |
| 2 | Negócios, apólices e motor de cálculo | g0003 | a fazer |
| 3 | Vencimentos e renovações | (g0003) | a fazer |
| 4 | Comissões e repasses | g0004 | a fazer |
| 5 | Importação da planilha (fecha o MVP) | — | a fazer |
| 6 | Painel e relatórios | — | a fazer |
| 7 | Preparação para vender | — | a fazer |

## Etapa 0 — Fundação
Projeto Vite igual ao Painel, login reaproveitando o fluxo do Painel, menu lateral,
modo de demonstração, Configurações > Impostos, aplicação da g0001.
**Pronto quando:** o mesmo usuário do Painel entra no módulo, vê o nome da corretora,
altera a alíquota e um usuário de outra corretora não vê nada dela.

## Etapa 1 — Cadastros complementares
Telas de segurados (lista do Painel + dados complementares, PF/PJ, endereço pelo CEP),
seguradoras (lista do Painel + CNPJ e ISS retido), produtores e comissão padrão.
**Pronto quando:** tudo das abas Clientes, Produtores e Seguradoras da planilha tem lugar,
e um cliente criado pelo módulo aparece no Painel sem erro.

## Etapa 2 — Negócios, apólices e motor de cálculo
Funil (prospecção → cotação → contratado/desistência), formulário com sugestão de
percentuais, cálculo ao vivo, item segurado por ramo, parcelas geradas, documentos.
**Pronto quando:** os casos A, B, C e D de `regras-de-negocio.md` dão os mesmos valores
nos testes e na tela.

## Etapa 3 — Vencimentos e renovações
Painel com 30/60/90 dias e vencidas, status da renovação, botão Renovar, histórico de
apólices do segurado.
**Pronto quando:** renovar cria a nova apólice ligada e, ao contratá-la, a anterior fica
"renovada" e sai do painel.

## Etapa 4 — Comissões e repasses
Baixa de comissão recebida por parcela, repasses ao produtor, extrato; perfil produtor.
**Pronto quando:** o admin vê previsto × recebido por mês e um usuário com
`perfil_gestao = produtor` vê só o próprio extrato.

## Etapa 5 — Importação da planilha
Upload do .xlsx, pré-visualização, relatório de erros e divergências, gravação.
Reaproveitar ao máximo a importação do Painel (validações, casamento de ramos e nomes).
**Pronto quando:** a planilha da Ekodidé entra sem retrabalho manual. **Fecha o MVP.**

## Etapa 6 — Painel e relatórios
Produção por período, seguradora, ramo e produtor; carteira ativa; taxa de renovação;
CSV no padrão do Painel (decisão 162).

## Etapa 7 — Preparação para vender
Junto com a estratégia comercial do Painel (planos, termos, LGPD, e-mails).

## Decisões em aberto
- [ ] **Antes da Etapa 1 — a `g0002` não aplica no banco do Painel.** `public.corretores` (0023) não tem
  `unique (corretora_id, id)`, exigida pela ligação `gestao.produtores → corretores` ("there is no unique
  constraint matching given keys"). Testado num Postgres 16 com as migrações 0001 a 0023. Opções:
  (a) pedir ao Painel uma migração 0024 que só acrescenta essa chave em `corretores` (recomendado: não muda
  nada para o Painel e mantém a ligação blindada entre corretoras); (b) ligar só por `corretor_id` com
  `on delete set null` e um gatilho em `gestao.produtores` que confere se o corretor é da mesma corretora.
  Outras tabelas do Painel também não têm essa chave: ramos, equivalencias_de_ramo, mapeamentos,
  modelos_mensagem, meios_de_contato, campos_personalizados e filtros_salvos.
- [ ] **Antes da Etapa 1 — perfil produtor na `g0002`.** As regras de produtores, segurados_dados,
  seguradoras_dados e comissoes_padrao são só "da corretora": o produtor lê e grava tudo (PIX e % de outros
  produtores, renda dos segurados, comissões), o que contraria o item 6 de `modelo-de-dados.md`. Na `g0003`,
  o produtor também lê documentos sem negócio e todos os arquivos de `documentos-apolices`. E vê as tabelas
  do Painel (clientes, parcelas), o que o módulo não fecha sem alterar regras do Painel.
- [ ] **Antes da Etapa 1 — histórico.** `juntar_seguradoras()` do Painel apaga em cascata seguradoras_dados e
  comissoes_padrao da seguradora de origem; essas tabelas (e itens_segurados e documentos) não têm o gatilho
  de histórico, então a perda não fica registrada.
- [ ] **Antes da Etapa 2 — renovação com o mesmo número.** O índice único da apólice (seguradora + apólice +
  endosso) impede cadastrar a renovação quando a seguradora mantém o número da apólice.
- [ ] **Antes da Etapa 2 — centavos que não fecham.** Arredondando cada resultado separado, as partes não
  somam o todo: caso C, produtor 78,09 + corretora 52,06 = 130,15, e o "após impostos" é 130,14; caso B,
  bruta 318,24 − ISS 6,36 = 311,88, e a líquida é 311,87. Decidir qual valor absorve a diferença.
- [ ] Regra de ISS retido × imposto da corretora (6%): confirmar com o contador (antes da Etapa 2).
- [ ] Seguradora paga comissão de uma vez ou por parcela? (antes da Etapa 4)
- [ ] Repasse do produtor sobre comissão após impostos (atual) ou sobre a bruta?
- [ ] Endosso e cancelamento: regra de estorno de comissão e repasse.
- [ ] Campos do cliente realmente usados (faixa de renda, ocupação, score).
- [ ] Domínio do módulo (subdomínio próprio?) e endereço em Auth > Redirect URLs.
- [ ] Quando e como ligar as parcelas do módulo à fila do Painel (decisão G6).
- [ ] Pedir ao Painel: incluir as tabelas do módulo em `juntar_seguradoras()`.
