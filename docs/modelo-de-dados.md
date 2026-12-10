# Modelo de dados — módulo de gestão de apólices

O módulo usa o banco do Painel. Cadastros vêm do esquema `public` (do Painel); tudo o
que é do módulo fica no esquema `gestao`. As migrações estão em `supabase/migrations/`
(`g0001` a `g0004`), testadas em PostgreSQL 16 com uma cópia simplificada das tabelas
do Painel.

## Do Painel (só leitura, exceto criar/editar cliente seguindo as regras do Painel)

| Tabela | O módulo usa para |
| --- | --- |
| `public.corretoras` | tenant; `public.corretora_atual()` é a base de todo o RLS |
| `public.clientes` | o segurado (nome, CPF/CNPJ, telefone, e-mail) |
| `public.seguradoras` | a seguradora da apólice |
| `public.corretores` | ligação opcional do produtor com o corretor responsável |
| `public.ramos` + `src/regras/ramos.js` | lista de ramos (o negócio guarda o nome) |

## Do módulo (esquema `gestao`)

| Tabela | O que guarda | Ligação com o Painel | Migração |
| --- | --- | --- | --- |
| `configuracoes` | alíquota de imposto e modo de ISS da corretora | `corretoras` | g0001 |
| `historico` | quem mudou o quê (gatilho nas tabelas do módulo) | — | g0001 |
| `produtores` | quem vende e recebe repasse: tipo, % repasse, PIX | `corretores` (opcional, `set null`; precisa da 0024 do Painel) | g0002 |
| `segurados_dados` | PF/PJ, nascimento, estado civil, ocupação, renda, endereço, score, produtor | `clientes` (`cascade`) | g0002 |
| `seguradoras_dados` | CNPJ e % de ISS retido | `seguradoras` (`cascade`) | g0002 |
| `comissoes_padrao` | % de comissão por seguradora × ramo | `seguradoras` (`cascade`) | g0002 |
| `negocios` | cotação e apólice: tipo, estágio, situação, datas, prêmios, % congelados, valores calculados, `renovacao_de_id` | `clientes` e `seguradoras` (`set null`) | g0003 |
| `itens_segurados` | o bem ou pessoa segurada (`dados` em jsonb) | — | g0003 |
| `parcelas_apolice` | parcelas com comissão prevista × recebida | — | g0003 |
| `documentos` | arquivos no espaço `documentos-apolices` | `clientes` (`set null`) | g0003 |
| `vencimentos` (visão) | apólices vigentes que vencem em até 90 dias | lê `clientes` e `seguradoras` | g0003 |
| `repasses` | valor a pagar ao produtor por parcela | — | g0004 |

Funções: `gestao.perfil_atual()`, `gestao.produtor_atual()`, `gestao.chave_de(texto)`
(mesma regra de chave do Painel), `gestao.registrar_historico()` (nunca barra uma
gravação), `gestao.marcar_atualizado_em()`.

## Decisões de modelagem
1. Cotação e apólice na mesma tabela (`negocios`); o `estagio` diz em que ponto está.
2. A apólice tem a mesma identidade do Painel: seguradora + `apolice` + `endosso`
   (`''` quando não há), com índice único — base para ligar com `public.parcelas` no futuro.
3. Percentuais congelados e valores calculados gravados (decisão G7).
4. Bem segurado em `jsonb`; campos por tipo validados em `src/regras/` (reaproveitar
   `veiculo.js`, `endereco.js`, `equipamento.js` e `camposExigidosPeloRamo` do Painel).
5. Se o Painel apagar um cliente ou seguradora, o negócio fica sem a ligação (não some
   e não impede o Painel). A consulta 5 da conferência lista esses casos.
   Atenção: `juntar_seguradoras()` do Painel apaga a seguradora de origem, então os
   negócios dela ficam sem seguradora. Pedido futuro ao Painel: incluir
   `gestao.negocios` e `gestao.comissoes_padrao` na junção.
6. Perfis (decisões G3 e G10). O banco garante, por regras separadas de ver e gravar:
   - **produtor** vê só os próprios negócios (e as filhas deles: itens, parcelas,
     documentos), os próprios repasses, o próprio cadastro em `produtores`, os
     segurados ligados a ele ou aos negócios dele e os arquivos desses documentos;
     vê também `seguradoras_dados` e `comissoes_padrao` (não são dados pessoais);
     não grava nada;
   - **operador** vê tudo da corretora e grava tudo, menos repasses e configurações;
   - **admin** vê e grava tudo.
   Limite: pelas regras do Painel, todo usuário da corretora (inclusive o
   produtor) continua vendo as tabelas do Painel (`clientes`, `parcelas`...).
7. Histórico: todas as tabelas do módulo com `id` têm o gatilho
   `gestao.registrar_historico()`; assim, o que o Painel apaga em cascata
   (ao juntar seguradoras ou apagar um cliente) fica registrado para refazer.

## Mapeamento planilha → sistema (importação, Etapa 5)

| Aba / coluna da planilha | Destino |
| --- | --- |
| Clientes: CPF/CNPJ, Segurado, E-mail, Telefone | `public.clientes` (procurar pelo CPF/CNPJ antes de criar; seguir as regras de importação do Painel) |
| Clientes: Contato, Data de Nascimento, Estado Civil, Ocupação, Faixa de Renda, Score, Notes | `gestao.segurados_dados` |
| Clientes: Rua, Bairro, Cidade, Estado, CEP | `gestao.segurados_dados` (endereço do segurado) |
| Clientes: Produtor | `gestao.segurados_dados.produtor_id` (busca pela chave do nome) |
| Clientes: Ficha Cadastral | `gestao.documentos` (tipo `ficha_cadastral`), se houver link |
| Produtores: todas as colunas | `gestao.produtores` (Vendor type → tipo; Comissão → pct_repasse) |
| Seguradoras: Seguradora | `public.seguradoras` (procurar pelo nome/outros nomes antes de criar; "Allianz Seguros" aparece 2x por ramo) |
| Seguradoras: CNPJ, ISS | `gestao.seguradoras_dados` |
| Seguradoras: ID Comissão, Tipo de Seguro | ignorados; viram `gestao.comissoes_padrao` quando houver % |
| Produção: Cliente | `negocios.cliente_id` (pelo CPF/CNPJ) |
| Produção: Produtor / Comissão Produtor | `produtor_id` / `pct_produtor` |
| Produção: Stagio Negociação | `estagio` (Cotação → `cotacao`, Contratado → `contratado`, Desistencia → `desistencia`) |
| Produção: Tipo Negociação | `tipo`; "Cancelado" → `situacao = cancelada`; "Prospecção" → `estagio = prospeccao`; "Renovação Automatica" → `tipo = renovacao` + `renovacao_automatica` |
| Produção: Tipo de Seguro | `ramo` (casado com a lista do Painel pela chave) |
| Produção: Placa, Chassis | `gestao.itens_segurados` (tipo `veiculo`) |
| Produção: Seguradora / Comissão | `seguradora_id` / `pct_comissao` |
| Produção: Proposta / Apolice | `numero_proposta` / `apolice` (texto, como veio) e `endosso = ''` |
| Produção: 4 datas | `data_inicio_negociacao`, `data_contratacao`, `inicio_vigencia`, `fim_vigencia` |
| Produção: Forma de pagamento / Parcelas | `forma_pagamento` / `qtd_parcelas` (+ gerar `parcelas_apolice`) |
| Produção: Premio Bruto / Premio Liquido | `premio_bruto` / `premio_liquido` (`iof` = bruto − líquido) |
| Produção: ISS recolhido na fonte / Imposto Corretora (ISS) | `pct_iss_retido` / `aliquota_corretora` |
| Produção: colunas calculadas | recalculadas pelo motor; diferença maior que R$ 0,01 vai para o relatório |
| Produção: Pago Produtor? | `gestao.repasses.pago_em` (Sim → data da importação; Não → vazio; Não se Aplica → sem repasse) |
| Produção: Notes / Link | `observacoes` / link guardado na observação até o upload do PDF |

Cuidados na importação:
- No .xlsx baixado do Sheets as datas chegam como datas de verdade, só exibidas no
  formato americano (m/d/aaaa e mm-dd-aaaa). Se alguma vier como texto, ler como mês/dia/ano.
- CPF/CNPJ, CEP e telefone chegam como texto formatado: guardar como o Painel guarda.
- Ignorar linhas sem CPF/CNPJ (a aba Clientes tem 54 linhas de restos de dados apagados).
- Corrigir grafias: "Recupareção" → Recuperação, "Responsábilidade" → Responsabilidade.
- Situação inicial de apólice contratada: vigente se `fim_vigencia` ≥ hoje, senão vencida.
