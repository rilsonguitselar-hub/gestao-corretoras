# Kit do módulo de gestão de apólices (versão 2 — banco compartilhado com o Painel)

Substitui o kit anterior (Next.js + TypeScript + banco próprio). Copie esta pasta para
a raiz do repositório novo.

```
CLAUDE.md                                  instruções permanentes para o Claude Code
docs/referencia/handoff-painel.md          passagem do Painel (o que pode e o que não pode)
docs/decisoes.md                           decisões G1 a G8
docs/regras-de-negocio.md                  cálculo de comissão/impostos + casos de teste
docs/modelo-de-dados.md                    esquema gestao, ligações com o Painel, importação
docs/roadmap.md                            8 etapas, migração de cada uma, decisões em aberto
docs/etapas/etapa-0.md                     especificação da primeira etapa
supabase/migrations/g0001 a g0004          migrações do módulo (testadas)
supabase/admin/conferir-banco-gestao.sql   conferência do módulo
src/regras/comissao.js                     motor de cálculo (validado com a planilha)
tests/regras/comissao.test.js              testes com os exemplos da planilha
```

Como abrir a sessão nova do Claude Code, na pasta do repositório de gestão:

    claude --add-dir "C:\Projeto de Cobrança para Corretoras"

Primeiro pedido:

> Leia o CLAUDE.md e todos os arquivos de docs/. A pasta do Painel é só para consulta.
> Confira as migrações g0001 a g0004 contra docs/modelo-de-dados.md e as migrações
> 0001 a 0023 do Painel (nomes de colunas, chaves únicas) e me diga se algo não bate.
> Depois, em modo de planejamento, proponha o plano da docs/etapas/etapa-0.md.

As migrações g0002 a g0004 ainda não foram aplicadas: podem ser ajustadas até a
etapa de cada uma. Depois de aplicadas no prod, não se editam mais.
