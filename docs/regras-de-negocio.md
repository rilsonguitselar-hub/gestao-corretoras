# Regras de negócio

Extraídas da planilha "Produção Ekodidé Seguros" (abas Produção e Cálculo Amanda).
Este arquivo é a fonte da verdade para o motor de cálculo (`src/regras/comissao.js`).
Mudou uma regra? Atualize este arquivo, o motor e os testes na mesma entrega.

## 1. Entradas do cálculo

| Entrada | Origem padrão | Observação |
| --- | --- | --- |
| Prêmio bruto | digitado | valor total pago pelo segurado |
| IOF | digitado | prêmio líquido = prêmio bruto − IOF |
| Prêmio líquido | calculado (pode ser digitado se a apólice já informar) | base de toda a comissão |
| % comissão | `gestao.comissoes_padrao` (seguradora × ramo), editável | ex.: 10% |
| % ISS retido na fonte | `gestao.seguradoras_dados`, editável | 2% na maioria; 0% Ituran |
| Alíquota de imposto da corretora | `gestao.configuracoes`, editável | 6% na Ekodidé |
| % repasse do produtor | `gestao.produtores`, editável | 0% a 60% |

Todos os percentuais são **congelados no negócio** no momento da contratação.

## 2. Cálculo (8 passos)

```
comissao_bruta          = premio_liquido × pct_comissao
iss_retido              = comissao_bruta × pct_iss_retido
comissao_liquida        = comissao_bruta − iss_retido
imposto_corretora       = comissao_bruta × aliquota_corretora   ← sobre a BRUTA (decisão da aba "Cálculo Amanda")
comissao_apos_impostos  = comissao_liquida − imposto_corretora
total_impostos          = iss_retido + imposto_corretora
comissao_produtor       = comissao_apos_impostos × pct_produtor  ← repasse sobre o valor JÁ SEM impostos
comissao_corretora      = comissao_apos_impostos − comissao_produtor
```

Arredondamento: calcular com precisão total e arredondar cada resultado final para
centavos (meio para cima). Não arredondar valores intermediários antes de usá-los.

### Ponto em aberto (validar com o contador antes da Etapa 2)
A planilha soma ISS retido (2%) + imposto da corretora (6%), ambos sobre a comissão
bruta. Se os 6% forem o DAS do Simples Nacional, o ISS retido pode precisar ser
abatido para não haver cobrança dupla. Implementar uma opção por corretora:
`modo_iss`: `'somar'` (padrão atual da planilha) | `'abater_do_imposto'`.
Até a confirmação, usar `'somar'`.

## 3. Parcelas
- Valor da parcela = prêmio bruto ÷ nº de parcelas, para QUALQUER forma de pagamento
  (a planilha só calculava no cartão — corrigir).
- Diferença de centavos da divisão vai na 1ª parcela.
- Comissão prevista por parcela = comissão (bruta e líquida) ÷ nº de parcelas, mesma regra de centavos.
- Se a seguradora paga a comissão de uma vez (decisão em aberto), toda a comissão prevista fica na parcela 1.
- Formas de pagamento: Cartão de Crédito, Débito em Conta, Boleto.

## 4. Datas e vencimento
- Datas do negócio: início da negociação, contratação, início da vigência, fim da vigência (vencimento).
- Vencimento padrão = início da vigência + 12 meses (editável).
- Painel de renovação: apólices vigentes com vencimento em até 30, 60 e 90 dias
  (visão `gestao.vencimentos`). Contagem em dias corridos; datas como `'AAAA-MM-DD'`
  pelo relógio de quem usa (`src/servicos/hoje.js`, igual ao Painel).

## 5. Classificações (substituem as listas da planilha)
A planilha misturava status e tipo na mesma lista. No sistema são campos separados
(valor gravado no banco → texto da tela):

- **Tipo do negócio:** `seguro_novo` Seguro novo · `renovacao` Renovação ·
  `renovacao_outra_corretora` Renovação de outra corretora · `recuperacao` Recuperação ·
  `endosso` Endosso. ("Renovação automática" vira o indicador `renovacao_automatica`.)
- **Estágio da negociação:** `prospeccao` Prospecção · `cotacao` Cotação ·
  `contratado` Contratado · `desistencia` Desistência
- **Situação da apólice** (só quando contratado): `vigente` · `vencida` · `renovada` · `cancelada`
- **Status da renovação** (painel): `a_fazer` A fazer · `cotando` Cotando ·
  `renovada` Renovada · `perdida` Perdida
- **Forma de pagamento:** `cartao_credito` Cartão de crédito · `debito_conta` Débito em
  conta · `boleto` Boleto

**Ramos:** a lista é a do Painel (`src/regras/ramos.js` + tabela `public.ramos`), com a
lista pesquisável `EscolhaDoRamo`. O negócio guarda o NOME do ramo e o banco calcula a
chave (`gestao.chave_de`). Os ramos da planilha (Automóvel, Residencial, Seguro Viagem,
RC Geral, Bicicleta, Funeral, AP Individual, Vida Individual, Empresarial, Celular) são
casados com a lista do Painel na importação.

**Tipos de produtor:** Amigo, Vendedor de Loja, Indicadora, Corretora, Produtora,
Indicação Seguradora. Produtor pode estar ligado a um corretor do Painel, mas não
precisa (ex.: "Indicação Seguradora").

**Estado civil:** Solteiro(a), Casado(a), Separado(a), Divorciado(a), Viúvo(a), Não se aplica.

**Faixa de renda** (opcional — confirmar se é usada; LGPD): R$500 a R$1.000,
R$1.001 a R$2.000, R$2.001 a R$5.000, R$5.001 a R$10.000, Acima de R$10.000.

## 6. Renovação
- "Renovar" cria um novo negócio com tipo = Renovação, `renovacao_de_id` = negócio anterior,
  copiando segurado, produtor, ramo, item segurado; seguradora e valores ficam editáveis.
- Quando o novo negócio vira Contratado, o anterior passa para situação = Renovada.
- Se a renovação for perdida, o anterior fica Vencida após o vencimento.

## 7. Casos de teste (precisam passar sempre)

| Caso | Prêmio líquido | % com. | % ISS ret. | Alíq. corretora | % produtor | Bruta | ISS ret. | Líquida | Imp. corretora | Após impostos | Total impostos | Produtor | Corretora |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A — linha da planilha (Auto, Porto) | 1414.60 | 10% | 0% | 6% | 0% | 141.46 | 0.00 | 141.46 | 8.49 | 132.97 | 8.49 | 0.00 | 132.97 |
| B — exemplo Amanda (bruto 3417.21, IOF 234.86) | 3182.35 | 10% | 2% | 6% | 0% | 318.24 | 6.36 | 311.87 | 19.09 | 292.78 | 25.46 | 0.00 | 292.78 |
| C — com produtor 60% | 1414.60 | 10% | 2% | 6% | 60% | 141.46 | 2.83 | 138.63 | 8.49 | 130.14 | 11.32 | 78.09 | 52.06 |

Caso D — parcelas (dados do caso A): prêmio bruto 1519.00 em 6 parcelas.
1519.00 ÷ 6 = 253.1666… → parcelas de 253.16 (truncado) e a diferença de 0.04 vai na 1ª:
1ª = 253.20, 2ª a 6ª = 253.16. A soma das parcelas tem de dar exatamente 1519.00.
(A planilha mostrava 253.17 em todas, o que somaria 1519.02.)
