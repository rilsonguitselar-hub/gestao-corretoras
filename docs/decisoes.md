# Decisões do módulo de gestão de apólices

Numeração própria (G1, G2...) para não se confundir com as decisões do Painel.
A mais recente fica no topo. Formato: número — data — decisão — motivo.

| Nº | Data | Decisão | Motivo |
| --- | --- | --- | --- |
| G8 | 10/12/2026 | Migrações do módulo com prefixo `g` (`g0001`...), aplicadas à mão no SQL Editor (dev, depois prod), com conferência própria em `supabase/admin/conferir-banco-gestao.sql`. Depois de cada uma, rodar também a conferência do Painel. | Duas sequências no mesmo banco sem confusão; mesmo processo do Painel. |
| G7 | 10/12/2026 | Percentuais (comissão, ISS retido, alíquota, modo de ISS, repasse) copiados para o negócio ao contratar; valores calculados só pelo motor `src/regras/comissao.js` e gravados. | Mudar um cadastro não altera comissões antigas; uma conta só, testada com a planilha. |
| G6 | 10/12/2026 | No MVP, as parcelas do módulo ficam em `gestao.parcelas_apolice` e **não** entram na fila do Painel (`public.parcelas`). A apólice usa a mesma identidade do Painel (seguradora + apólice + endosso, endosso `''`) para uma ligação futura. | Escopo do Painel fechado até os pilotos (decisão 114); integração vira decisão própria depois. |
| G5 | 10/12/2026 | Configuração fiscal por corretora em `gestao.configuracoes`: alíquota padrão 6% e modo de ISS `somar` até o contador confirmar. | `public.corretoras` é do Painel e não pode ser alterada pelo módulo. |
| G4 | 10/12/2026 | Ligações com tabelas do Painel levam `corretora_id` junto e usam `on delete cascade` (tabelas complementares) ou `on delete set null (coluna)` (negócios). Nunca `restrict`. Negócios que perderem cliente ou seguradora aparecem na consulta 5 da conferência. | Apagar ou juntar no Painel nunca pode falhar por causa do módulo. |
| G3 | 10/12/2026 | Perfis do módulo pela chave `app_metadata.perfil_gestao` (`admin`, `operador`, `produtor`) e `produtor_gestao_id`; sem a chave = `admin`. | O Painel não tem perfis; usuários de hoje não mudam (handoff 1.6). |
| G2 | 10/12/2026 | Cadastros únicos: o módulo usa `clientes`, `seguradoras`, `corretores` e a lista de ramos do Painel. O que falta fica em `gestao.segurados_dados`, `gestao.seguradoras_dados` e `gestao.produtores` (produtor pode ou não ser um corretor do Painel). Tabelas do módulo no esquema `gestao`. | Um cadastro só para a futura plataforma única; esquema próprio não interfere na conferência do Painel. |
| G1 | 10/12/2026 | Repositório separado, mesmo banco Supabase do Painel, mesma pilha e convenções (React 19 + Vite + JS + Tailwind 4 + Cloudflare Pages). Desenvolvido em sessão própria do Claude Code, com a pasta do Painel só para consulta. | Facilita juntar os dois depois sem misturar regras agora. |
