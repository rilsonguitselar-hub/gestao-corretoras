# Login e perfis

## Login (igual ao Painel)

O fluxo foi copiado do Painel, sem mudar o comportamento (decisões 123, 125, 127
e 132 do Painel):

| Arquivo | O que faz |
| --- | --- |
| `src/servicos/modoDoApp.js` | Escolhe o modo: `supabase`, `demonstracao` (só em `npm run dev` sem `.env`) ou `sem_configuracao` (build sem as variáveis) |
| `src/servicos/supabase.js` | Cliente único; limpa o endereço (`/rest/v1` no fim) |
| `src/Inicio.jsx` | Entrar → "Trocar minha senha" se `app_metadata.trocar_senha` → "Seu acesso ainda não foi liberado" sem `corretora_id` → o módulo |
| `src/servicos/sessao.js` | `entrar`, `sair` (só neste navegador), `trocarSenha` (grava, chama `marcar_senha_trocada` do Painel e renova a sessão), `buscarCorretora` |
| `src/paginas/Entrar.jsx`, `TrocarSenha.jsx`, `src/textos/entrar.js`, `src/textos/suporte.js` | Telas e textos de entrada |

- Os usuários são os do Painel (mesmo `auth.users`). O mesmo e-mail e senha
  entram nos dois sistemas; cada site tem a sua sessão no navegador.
- A senha trocada em um vale para o outro (é o mesmo usuário).
- O nome da corretora no alto vem de `public.corretoras` (só leitura; o RLS só
  devolve a do usuário).
- O contato do suporte (`src/textos/suporte.js`) é o mesmo do Painel: mudou lá,
  mude aqui.

## Perfis do módulo (decisão G3)

O Painel não tem perfis. O módulo lê duas chaves do `app_metadata`, gravadas pelo
dono no Supabase:

| Chave | Valores | Sem a chave |
| --- | --- | --- |
| `perfil_gestao` | `admin`, `operador`, `produtor` | `admin` (acesso total, como no Painel) |
| `produtor_gestao_id` | id de `gestao.produtores` | — (só para o perfil `produtor`) |

- **No banco:** `gestao.perfil_atual()` e `gestao.produtor_atual()` (migração
  `g0001`) são usadas nas regras de RLS. É o banco que garante o acesso.
- **Na tela:** `src/servicos/perfil.js` (`perfilDaSessao`) só decide o que
  mostrar. Valor desconhecido (erro de digitação) é tratado como `operador`, para
  a tela não oferecer o que o banco vai recusar.
- **Etapa 0:** só o `admin` vê Configurações.

Para dar um perfil, no SQL Editor (troque o e-mail e o perfil):

```sql
update auth.users
   set raw_app_meta_data = raw_app_meta_data || '{"perfil_gestao": "operador"}'::jsonb
 where email = 'usuario@exemplo.com.br';
```

O usuário precisa **sair e entrar de novo** para o perfil valer (o valor vem
dentro do acesso guardado no navegador).

Atenção: o perfil vale só para as tabelas do módulo. Pelas regras do Painel, todo
usuário da corretora continua vendo as tabelas do Painel (clientes, parcelas...).

## Tabelas do módulo no código

Sempre pelo esquema `gestao`, por `doModulo(supabase)` de `src/servicos/gestao.js`.
Erros de banco sem a migração (`42P01`, `PGRST205`, `PGRST106` e `42501` na
leitura) viram `disponivel: false` e a tela avisa, sem quebrar. Na gravação,
`42501` é recusa do RLS (perfil sem permissão).
