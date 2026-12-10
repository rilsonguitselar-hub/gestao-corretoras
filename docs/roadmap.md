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
- [x] **Resolvido (decisão G10) — a `g0002` não aplicava no banco do Painel.** Faltava `unique (corretora_id, id)`
  em `public.corretores`. O Painel ganhou a migração 0024 (decisão 194 do Painel), que só acrescenta a chave;
  a `g0002` confere se ela existe antes de começar. Ver `docs/pedidos-ao-painel.md`.
- [x] **Resolvido (decisão G10) — perfil produtor.** `g0002` e `g0003` separam ver e gravar: o produtor vê só o
  dele (cadastro, segurados, documentos e arquivos) e não grava; operador e admin gravam os cadastros.
  Continua valendo o limite: o produtor vê as tabelas do Painel (clientes, parcelas), o que o módulo não
  fecha sem alterar regras do Painel.
- [x] **Resolvido (decisão G10) — histórico.** Gatilho de histórico também em seguradoras_dados,
  comissoes_padrao, itens_segurados e documentos.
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
- [ ] Pedir ao Painel: incluir as tabelas do módulo em `juntar_seguradoras()` (hoje os dados da seguradora de
  origem são apagados em cascata e ficam só no histórico).
