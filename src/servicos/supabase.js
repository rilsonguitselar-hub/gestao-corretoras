import { createClient } from '@supabase/supabase-js'
import { escolherModo, limparEnderecoDoSupabase } from './modoDoApp.js'

const url = limparEnderecoDoSupabase(import.meta.env.VITE_SUPABASE_URL)
const chavePublica = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

/** Falso enquanto o arquivo .env não foi preenchido (ver .env.example). */
export const supabaseConfigurado = Boolean(url && chavePublica)

/** "supabase", "demonstracao" (só em desenvolvimento) ou "sem_configuracao" (publicação sem as variáveis). */
export const modoDoApp = escolherModo({ configurado: supabaseConfigurado, producao: import.meta.env.PROD })

/** Verdadeiro só em desenvolvimento e sem o .env: as telas usam o banco de demonstração. */
export const emDemonstracao = modoDoApp === 'demonstracao'

// Cliente único do Supabase. Todo acesso ao banco passa pelos arquivos desta pasta.
// Fica nulo sem a configuração; nesse caso o app roda em modo de demonstração
// (desenvolvimento) ou mostra o erro de configuração (publicação).
export const supabase = supabaseConfigurado ? createClient(url, chavePublica) : null
