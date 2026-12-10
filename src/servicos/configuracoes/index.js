import { bancoDeDemonstracao } from '../demonstracao/banco.js'
import { emDemonstracao, supabase } from '../supabase.js'
import { criarRepositorioDemonstracao } from './repositorioDemonstracao.js'
import { criarRepositorioSupabase } from './repositorioSupabase.js'

// Configurações fiscais da corretora (decisão G5). Com o Supabase configurado,
// ficam em gestao.configuracoes (migração g0001); sem ele, e só em
// desenvolvimento, no banco de demonstração, na memória do navegador.
export const repositorioDeConfiguracoes = emDemonstracao
  ? criarRepositorioDemonstracao(bancoDeDemonstracao)
  : criarRepositorioSupabase(supabase)
