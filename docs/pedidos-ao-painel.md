# Pedidos ao Painel

O módulo não altera nada do Painel (CLAUDE.md, regra 1). O que ele precisa do
banco ou do código do Painel é pedido aqui e feito no repositório
`cobranca-corretoras`, como migração `00NN` de lá, com decisão registrada.

| Nº | Data | Pedido | Por quê | Situação |
| --- | --- | --- | --- | --- |
| P1 | 10/12/2026 | Acrescentar `unique (corretora_id, id)` em `public.corretores` | A ligação `gestao.produtores → corretores` (g0002) leva o `corretora_id` junto, e o Postgres exige essa chave | Feito: migração `0024_chave_dos_corretores_para_gestao.sql` (decisão 194 do Painel). Aplicar antes da `g0002` |
| P2 | — | Incluir `gestao.negocios`, `gestao.seguradoras_dados` e `gestao.comissoes_padrao` em `juntar_seguradoras()` | Hoje a junção apaga em cascata os dados do módulo da seguradora de origem (ficam só no histórico) e deixa os negócios sem seguradora | A pedir, antes da etapa 2 |
